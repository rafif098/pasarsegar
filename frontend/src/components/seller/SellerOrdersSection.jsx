import React from 'react';
import { Truck } from 'lucide-react';
import { formatRupiah, formatDate } from '../../utils/api';

export default function SellerOrdersSection({
  orders,
  orderEdits,
  onUpdateDraft,
  onUpdateOrder,
}) {
  return (
    <div className="space-y-4 min-w-0">
      <div className="min-w-0">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-stone-800 break-words">
          Pesanan Masuk &amp; Pengiriman
        </h1>
        <p className="text-xs sm:text-sm text-stone-500">
          Proses pesanan dan tetapkan kurir serta nomor resi
        </p>
      </div>

      {orders.length === 0 ? (
        <p className="text-sm text-stone-500">Belum ada pesanan masuk.</p>
      ) : (
        <div className="space-y-4 min-w-0">
          {orders.map((order) => {
            const edit = orderEdits[order.id_pesanan] || {
              status_pesanan: order.status_pesanan,
              nama_kurir: order.nama_kurir || 'Kurir PasarSegar Express',
              no_resi: order.no_resi || `PSG-2026-${String(order.id_pesanan).padStart(4, '0')}`,
            };

            return (
              <div
                key={order.id_pesanan}
                className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-cream-card border border-cream-border shadow-sm space-y-3 min-w-0 overflow-hidden"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0">
                    <span className="font-bold text-stone-800 text-sm break-words block">
                      Pesanan #{order.id_pesanan} · {order.nama_pembeli}
                    </span>
                    <p className="text-xs text-stone-500 break-words">
                      {formatDate(order.tanggal_pesanan)} · {order.metode_pembayaran} · {order.telpon_pembeli}
                    </p>
                  </div>
                  <span className="font-extrabold text-leaf text-sm sm:text-base shrink-0">
                    {formatRupiah(order.subtotal_toko)}
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-cream border border-cream-border text-xs space-y-1.5 min-w-0">
                  {order.items.map((item) => (
                    <div key={item.id_detail} className="flex items-start justify-between gap-2 min-w-0">
                      <span className="break-words min-w-0">
                        {item.nama_produk} ({item.jumlah_beli} {item.satuan})
                      </span>
                      <strong className="shrink-0">{formatRupiah(item.subtotal)}</strong>
                    </div>
                  ))}
                  <p className="pt-1.5 border-t border-cream-border text-stone-500 break-words">
                    Alamat: {order.alamat_pengiriman}
                  </p>
                </div>

                {(order.status_pembayaran !== 'Lunas' || ['Selesai', 'Dibatalkan'].includes(order.status_pesanan)) ? (
                  <p className="text-xs font-semibold text-stone-500">
                    Status: {order.status_pesanan} · Pembayaran: {order.status_pembayaran}
                  </p>
                ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1 min-w-0">
                  <select
                    value={edit.status_pesanan === 'Menunggu' ? 'Diproses' : edit.status_pesanan}
                    onChange={(e) => onUpdateDraft(order.id_pesanan, 'status_pesanan', e.target.value, order)}
                    className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-bold"
                  >
                    <option value="Diproses">Diproses</option>
                    <option value="Dikirim">Dikirim</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Nama Kurir"
                    value={edit.nama_kurir}
                    onChange={(e) => onUpdateDraft(order.id_pesanan, 'nama_kurir', e.target.value, order)}
                    className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Nomor Resi"
                    value={edit.no_resi}
                    onChange={(e) => onUpdateDraft(order.id_pesanan, 'no_resi', e.target.value, order)}
                    className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdateOrder(order)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-harvest hover:bg-harvest-dark text-white text-xs font-bold"
                  >
                    <Truck className="w-3.5 h-3.5 shrink-0" /> Simpan Status
                  </button>
                </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
