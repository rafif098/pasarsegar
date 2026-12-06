const crypto = require('crypto');
const db = require('../config/db');
const { catalogCache } = require('../utils/cache');

const EXPIRY_MINUTES = 60;

const isProduction = () => process.env.MIDTRANS_IS_PRODUCTION === 'true';
const serverKey = () => process.env.MIDTRANS_SERVER_KEY || '';
const isConfigured = () => serverKey().length > 0;

async function midtransFetch(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(15000),
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Basic ${Buffer.from(`${serverKey()}:`).toString('base64')}`,
    },
  });
  return { ok: res.ok, status: res.status, body: await res.json().catch(() => ({})) };
}

async function createTransaction({ orderId, amount }) {
  const host = isProduction() ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com';
  const payload = {
    transaction_details: { order_id: orderId, gross_amount: amount },
    expiry: { unit: 'minutes', duration: EXPIRY_MINUTES },
    page_expiry: { unit: 'minutes', duration: EXPIRY_MINUTES },
  };
  if (process.env.APP_URL) payload.callbacks = { finish: process.env.APP_URL };
  const { ok, status, body } = await midtransFetch(`${host}/snap/v1/transactions`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!ok || !body.redirect_url) {
    throw new Error(`Midtrans ${status}: ${JSON.stringify(body.error_messages || body)}`);
  }
  return body.redirect_url;
}

async function fetchStatus(orderId) {
  const host = isProduction() ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';
  const { body } = await midtransFetch(`${host}/v2/${encodeURIComponent(orderId)}/status`);
  return body;
}

function verifySignature({ order_id, status_code, gross_amount, signature_key } = {}) {
  if (!isConfigured() || typeof signature_key !== 'string') return false;
  const expected = crypto
    .createHash('sha512')
    .update(`${order_id}${status_code}${gross_amount}${serverKey()}`)
    .digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature_key);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Menentukan arti status transaksi Midtrans untuk pesanan
function classify({ transaction_status: status, fraud_status: fraud }) {
  if (status === 'settlement' || (status === 'capture' && (!fraud || fraud === 'accept'))) return 'paid';
  if (['cancel', 'expire', 'failure'].includes(status)) return 'failed';
  if (['refund', 'partial_refund', 'chargeback', 'partial_chargeback'].includes(status)) return 'refund';
  return 'ignore'; // pending, deny (pembeli masih bisa coba lagi), challenge
}

async function cancelAndRestock(client, idPesanan, statusPembayaran) {
  await client.query(
    `UPDATE pesanan SET status_pesanan = 'Dibatalkan', status_pembayaran = $2, payment_url = NULL WHERE id_pesanan = $1`,
    [idPesanan, statusPembayaran]
  );
  await client.query(
    `UPDATE produk p SET stok = p.stok + d.jumlah, updated_at = NOW()
     FROM (SELECT id_produk, SUM(jumlah_beli) AS jumlah FROM detail_pesanan WHERE id_pesanan = $1 GROUP BY id_produk) d
     WHERE p.id_produk = d.id_produk`,
    [idPesanan]
  );
}

async function inTransaction(work) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function clearCatalog(idPesanan) {
  await catalogCache.invalidatePrefix('catalog:');
  const res = await db.query('SELECT id_produk FROM detail_pesanan WHERE id_pesanan = $1', [idPesanan]);
  for (const row of res.rows) await catalogCache.del(`product:${row.id_produk}`);
}

// Aman dipanggil berulang (Midtrans bisa mengirim notifikasi yang sama lebih dari sekali)
async function applyStatus(data) {
  const outcome = await inTransaction(async (client) => {
    const res = await client.query(
      `SELECT id_pesanan, total_bayar::float8 AS total_bayar, status_pesanan, status_pembayaran
       FROM pesanan WHERE midtrans_order_id = $1 FOR UPDATE`,
      [data.order_id]
    );
    const order = res.rows[0];
    if (!order) return { result: 'not_found' };
    const kind = classify(data);

    if (kind === 'paid') {
      if (Number(data.gross_amount) !== Math.round(order.total_bayar)) return { result: 'amount_mismatch' };
      if (order.status_pembayaran === 'Menunggu') {
        await client.query(
          `UPDATE pesanan SET status_pembayaran = 'Lunas', dibayar_at = NOW(), payment_url = NULL WHERE id_pesanan = $1`,
          [order.id_pesanan]
        );
        return { result: 'paid' };
      }
      if (order.status_pembayaran === 'Gagal') {
        // Uang masuk setelah pesanan dibatalkan: harus direfund manual
        await client.query(`UPDATE pesanan SET status_pembayaran = 'Perlu Refund' WHERE id_pesanan = $1`, [order.id_pesanan]);
        console.warn(`Pesanan #${order.id_pesanan} dibayar setelah dibatalkan, perlu refund.`);
        return { result: 'needs_refund' };
      }
    }
    if (kind === 'failed' && order.status_pembayaran === 'Menunggu') {
      await cancelAndRestock(client, order.id_pesanan, 'Gagal');
      return { result: 'cancelled', restocked: order.id_pesanan };
    }
    if (kind === 'refund' || (kind === 'failed' && order.status_pembayaran === 'Lunas')) {
      await client.query(`UPDATE pesanan SET status_pembayaran = 'Perlu Refund' WHERE id_pesanan = $1`, [order.id_pesanan]);
      console.warn(`Pesanan #${order.id_pesanan}: status ${data.transaction_status}, cek manual.`);
      return { result: 'needs_review' };
    }
    return { result: 'unchanged' };
  });
  if (outcome.restocked) await clearCatalog(outcome.restocked);
  return outcome.result;
}

// Batalkan pesanan yang belum dibayar dan transaksinya tidak pernah dibuat di Midtrans
async function cancelUnpaid(idPesanan) {
  const cancelled = await inTransaction(async (client) => {
    const res = await client.query(
      `SELECT 1 FROM pesanan WHERE id_pesanan = $1 AND status_pembayaran = 'Menunggu' AND status_pesanan = 'Menunggu' FOR UPDATE`,
      [idPesanan]
    );
    if (res.rowCount === 0) return false;
    await cancelAndRestock(client, idPesanan, 'Gagal');
    return true;
  });
  if (cancelled) await clearCatalog(idPesanan);
}

async function syncOrder({ id_pesanan, midtrans_order_id, expired }) {
  const data = await fetchStatus(midtrans_order_id);
  if (String(data.status_code) === '404') {
    if (expired) await cancelUnpaid(id_pesanan);
    return;
  }
  if (data.transaction_status && data.order_id === midtrans_order_id) await applyStatus(data);
}

// Cadangan jika notifikasi tidak sampai, atau pembeli tidak pernah memilih metode bayar
async function sweepUnpaid() {
  const res = await db.query(
    `SELECT id_pesanan, midtrans_order_id, TRUE AS expired FROM pesanan
     WHERE status_pembayaran = 'Menunggu' AND status_pesanan = 'Menunggu' AND midtrans_order_id IS NOT NULL
       AND tanggal_pesanan < NOW() - make_interval(mins => $1)
     ORDER BY tanggal_pesanan LIMIT 50`,
    [EXPIRY_MINUTES + 30]
  );
  for (const order of res.rows) {
    try {
      await syncOrder(order);
    } catch (err) {
      console.error(`Gagal sinkron pesanan #${order.id_pesanan}:`, err.message);
    }
  }
}

module.exports = {
  EXPIRY_MINUTES, isConfigured, createTransaction, verifySignature, classify,
  applyStatus, cancelUnpaid, syncOrder, sweepUnpaid,
};
