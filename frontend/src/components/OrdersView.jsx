import React, { useEffect, useState, useCallback } from 'react';
import { Package, Truck, CheckCircle2, Clock, Star, Send, Store } from 'lucide-react';
import { apiFetch, formatRupiah, formatDate } from '../utils/api';

const ORDER_BADGES = {
  Menunggu: 'bg-amber-100 text-amber-800 border-amber-200',
  Diproses: 'bg-blue-100 text-blue-800 border-blue-200',
  Dikirim: 'bg-harvest-light text-harvest-dark border-harvest/30',
  Selesai: 'bg-leaf-light text-leaf border-leaf/30',
  Dibatalkan: 'bg-red-100 text-red-700 border-red-200',
};

const DELIVERY_STEPS = ['Sedang Dikemas', 'Di Jalan', 'Diterima'];

export default function OrdersView({ onOpenStore }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewDrafts, setReviewDrafts] = useState({});
  const [feedback, setFeedback] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/orders/my');
      setOrders(res.data || []);
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleConfirmReceived = async (orderId) => {
    try {
      await apiFetch(`/orders/${orderId}/confirm`, { method: 'PUT' });
      setFeedback('Pesanan dikonfirmasi diterima!');
      await loadOrders();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleCheckPayment = async (orderId) => {
    try {
      await apiFetch(`/orders/${orderId}/check-payment`, { method: 'POST' });
      await loadOrders();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const setDraft = (key, field, value) => {
    setReviewDrafts((prev) => ({
      ...prev,
      [key]: { rating: 5, komentar: '', ...(prev[key] || {}), [field]: value },
    }));
  };

  const submitReview = async (orderId, productId) => {
    const key = `${orderId}_${productId}`;
    const draft = reviewDrafts[key] || { rating: 5, komentar: '' };
    try {
      await apiFetch(`/orders/${orderId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          id_produk: productId,
          rating: Number(draft.rating),
          komentar: draft.komentar,
        }),
      });
      setFeedback('Ulasan berhasil dikirim. Terima kasih!');
      await loadOrders();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5 pb-24 md:pb-10 overflow-x-hidden min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-stone-800 break-words">Pesanan &amp; Lacak Pengiriman</h1>
          <p className="text-xs sm:text-sm text-stone-500 break-words">Pantau status panen dari kebun hingga tiba di dapur Anda</p>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          className="px-3.5 py-2 rounded-xl border border-cream-border bg-cream-card text-xs font-bold text-stone-700 hover:border-leaf"
        >
          Muat Ulang
        </button>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-leaf-light border border-leaf/25 text-xs font-semibold text-leaf">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="space-y-4 min-w-0">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 rounded-2xl bg-cream-card border border-cream-border animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="w-full max-w-full bg-cream-card rounded-2xl sm:rounded-3xl border border-cream-border p-4 sm:p-5 shadow-sm space-y-4 overflow-hidden min-w-0">
          <Package className="w-10 h-10 text-leaf mx-auto" />
          <h3 className="font-bold text-stone-800">Belum ada pesanan</h3>
          <p className="text-sm text-stone-500">Produk segar yang Anda pesan akan muncul di halaman ini.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const shipIdx = DELIVERY_STEPS.indexOf(order.status_pengiriman || 'Sedang Dikemas');
            return (
              <div
                key={order.id_pesanan}
                className="bg-cream-card rounded-3xl border border-cream-border p-4 sm:p-5 shadow-sm space-y-4 max-w-full min-w-0 overflow-hidden"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 pb-3 border-b border-cream-border min-w-0">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="font-bold text-stone-800">Pesanan #{order.id_pesanan}</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          ORDER_BADGES[order.status_pesanan] || 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        {order.status_pesanan}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {formatDate(order.tanggal_pesanan)} · Pembayaran: <strong>{order.status_pembayaran}</strong>
                    </p>
                  </div>
                  <div className="text-left sm:text-right min-w-0">
                    <span className="text-xs text-stone-500 block">Total Bayar</span>
                    <span className="text-lg font-extrabold text-leaf">{formatRupiah(order.total_bayar)}</span>
                  </div>
                </div>

                {/* Delivery Tracking Stepper */}
                <div className="p-3.5 rounded-2xl bg-cream border border-cream-border space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs min-w-0">
                    <span className="font-bold text-stone-700 inline-flex items-center gap-1.5 break-words min-w-0">
                      <Truck className="w-4 h-4 text-leaf" />
                      Kurir: {order.nama_kurir || 'Menunggu'}
                    </span>
                    <span className="font-mono text-stone-600">
                      Resi: <strong>{order.no_resi || 'Belum tersedia'}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2 pt-1 w-full min-w-0">
                    {DELIVERY_STEPS.map((step, idx) => {
                      const active = idx <= shipIdx;
                      return (
                        <div key={step} className="flex flex-col gap-1 min-w-0">
                          <div className={`h-2 rounded-full ${active ? 'bg-leaf' : 'bg-stone-200'}`} />
                          <span className={`text-xs font-semibold ${active ? 'text-leaf' : 'text-stone-400'}`}>
                            {step}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-xs text-stone-500 break-words">Tujuan: {order.alamat_pengiriman}</p>
                </div>

                {/* Items + Reviews */}
                <div className="space-y-3">
                  {order.items.map((item) => {
                    const key = `${order.id_pesanan}_${item.id_produk}`;
                    const draft = reviewDrafts[key] || { rating: 5, komentar: '' };

                    return (
                      <div key={item.id_detail} className="p-3 rounded-2xl bg-white border border-cream-border/80 space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 min-w-0">
                          <img
                            src={item.foto_url || '/images/products/sayur-default.svg'}
                            alt={item.nama_produk}
                            className="w-14 h-14 rounded-xl object-cover bg-cream shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-sm text-stone-800 break-words leading-snug">{item.nama_produk}</h4>
                            <p className="text-xs text-stone-500 flex items-center gap-1 flex-wrap min-w-0">
                              <button
                                type="button"
                                onClick={() => onOpenStore?.(item)}
                                className="inline-flex items-center gap-1 font-semibold text-leaf hover:underline min-w-0"
                                title="Lihat detail toko mitra"
                              >
                                <Store className="w-3 h-3" /> {item.nama_toko_mitra}
                              </button>
                              <span>· {item.jumlah_beli} {item.satuan}</span>
                            </p>
                          </div>
                          <span className="font-bold text-sm text-stone-800 self-start sm:self-center shrink-0">
                            {formatRupiah(item.subtotal)}
                          </span>
                        </div>

                        {item.id_ulasan ? (
                          <div className="p-2.5 rounded-xl bg-leaf-light/60 text-xs flex items-start justify-between gap-2 min-w-0 break-words">
                            <div>
                              <span className="font-bold text-leaf block">Ulasan Anda ({item.user_rating}/5)</span>
                              <p className="text-stone-700 mt-0.5">{item.user_komentar}</p>
                            </div>
                            <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold shrink-0 min-w-0">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {item.user_rating}
                            </span>
                          </div>
                        ) : order.status_pesanan === 'Selesai' ? (
                          <div className="pt-2 border-t border-cream-border space-y-2">
                            <div className="flex items-center justify-between min-w-0">
                              <span className="text-xs font-bold text-stone-700">Beri Ulasan Produk</span>
                              <div className="flex items-center gap-1 min-w-0">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={() => setDraft(key, 'rating', star)}
                                    className="p-0.5"
                                  >
                                    <Star
                                      className={`w-4 h-4 ${
                                        star <= draft.rating
                                          ? 'fill-amber-400 text-amber-400'
                                          : 'text-stone-300'
                                      }`}
                                    />
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div className="flex gap-2 min-w-0">
                              <input
                                type="text"
                                placeholder="Ceritakan kesegaran hasil panen..."
                                value={draft.komentar}
                                onChange={(e) => setDraft(key, 'komentar', e.target.value)}
                                className="flex-1 rounded-xl border border-cream-border bg-cream px-3 py-1.5 text-xs min-w-0"
                              />
                              <button
                                type="button"
                                onClick={() => submitReview(order.id_pesanan, item.id_produk)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-harvest text-white text-xs font-bold hover:bg-harvest-dark min-w-0"
                              >
                                <Send className="w-3.5 h-3.5" /> Kirim
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {order.status_pembayaran === 'Menunggu' && order.status_pesanan === 'Menunggu' && (
                  <div className="flex flex-wrap justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handleCheckPayment(order.id_pesanan)}
                      className="px-4 py-2 rounded-xl border border-cream-border text-xs font-bold text-stone-700"
                    >
                      Cek Status Bayar
                    </button>
                    {order.payment_url && (
                      <a href={order.payment_url} className="px-4 py-2 rounded-xl bg-harvest text-white text-xs font-bold">
                        Bayar Sekarang
                      </a>
                    )}
                  </div>
                )}

                {order.status_pesanan === 'Dikirim' && order.status_pembayaran === 'Lunas' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 min-w-0">
                    <span className="text-xs text-stone-500 inline-flex items-center gap-1 min-w-0">
                      <Clock className="w-3.5 h-3.5" /> Sudah menerima paket dalam kondisi segar?
                    </span>
                    <button
                      type="button"
                      onClick={() => handleConfirmReceived(order.id_pesanan)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-leaf hover:bg-leaf-dark text-white text-xs font-bold min-w-0"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Pesanan Diterima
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
