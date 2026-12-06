import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Trash2, Minus, Plus, ShoppingBag, CreditCard, Truck, Wallet } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatRupiah } from '../utils/api';

const PAYMENT_OPTIONS = [
  { id: 'E-Wallet', label: 'E-Wallet (GoPay / OVO / QRIS)', icon: Wallet },
  { id: 'Transfer', label: 'Transfer Bank (BCA / Mandiri / BRI)', icon: CreditCard },
  { id: 'COD', label: 'Bayar di Tempat (COD)', icon: Truck },
];

export default function CartDrawer({ open, onClose, onRequireAuth, onOrderCreated }) {
  const { items, updateQty, removeItem, clearCart, totalPrice } = useCart();
  const { user } = useAuth();
  const [paymentMethod, setPaymentMethod] = useState('E-Wallet');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.alamat_pengiriman) {
      setAddress(user.alamat_pengiriman);
    }
  }, [user]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');

    if (!user) {
      onClose();
      onRequireAuth();
      return;
    }
    if (user.role !== 'pembeli') {
      setError('Silakan masuk menggunakan akun Pembeli untuk melakukan checkout.');
      return;
    }
    if (!address.trim()) {
      setError('Alamat pengiriman wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({ id_produk: i.id_produk, jumlah_beli: i.jumlah_beli })),
          metode_pembayaran: paymentMethod,
          alamat_pengiriman: address,
          catatan: notes,
        }),
      });
      clearCart();
      setNotes('');
      onClose();
      onOrderCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[65] h-[100dvh] w-screen bg-stone-900/55 backdrop-blur-sm flex justify-end overscroll-contain"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-cream-card h-[100dvh] max-h-[100dvh] flex flex-col shadow-2xl border-l border-cream-border">
        <div className="px-5 py-4 border-b border-cream-border flex items-center justify-between shrink-0 bg-cream-card">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-leaf" />
            <h2 className="font-display text-lg font-bold text-stone-800">Keranjang Belanja</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-cream text-stone-500"
            aria-label="Tutup keranjang"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-14 space-y-3">
              <div className="w-16 h-16 mx-auto rounded-full bg-leaf-light flex items-center justify-center text-leaf">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <p className="font-bold text-stone-700">Keranjang masih kosong</p>
              <p className="text-xs text-stone-500">
                Yuk pilih sayur dan buah segar langsung dari petani lokal!
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.id_produk}
                    className="flex gap-3 p-3 rounded-2xl bg-cream border border-cream-border"
                  >
                    <img
                      src={item.foto_url || '/images/products/sayur-default.svg'}
                      alt={item.nama_produk}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 bg-white"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm text-stone-800 truncate">{item.nama_produk}</h4>
                      <p className="text-xs text-stone-500 truncate">{item.nama_toko_mitra}</p>
                      <p className="mt-1 text-sm font-extrabold text-leaf">
                        {formatRupiah(item.harga * item.jumlah_beli)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end justify-between">
                      <button
                        type="button"
                        onClick={() => removeItem(item.id_produk)}
                        className="text-stone-400 hover:text-red-500"
                        aria-label="Hapus item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <div className="inline-flex items-center bg-white rounded-lg border border-cream-border">
                        <button
                          type="button"
                          onClick={() => updateQty(item.id_produk, item.jumlah_beli - 1)}
                          className="p-1 text-stone-600"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2 text-xs font-bold">{item.jumlah_beli}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.id_produk, item.jumlah_beli + 1)}
                          className="p-1 text-stone-600"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <form id="checkout-form" onSubmit={handleCheckout} className="space-y-4 pt-2 border-t border-cream-border">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    Alamat Pengiriman (Rumah / Dapur F&amp;B)
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Contoh: Jl. Kemang Raya No. 24, Jakarta Selatan"
                    className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-leaf/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    Metode Pembayaran
                  </label>
                  <div className="space-y-2">
                    {PAYMENT_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      return (
                        <label
                          key={opt.id}
                          className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                            paymentMethod === opt.id
                              ? 'bg-leaf-light border-leaf text-leaf-dark'
                              : 'bg-cream border-cream-border text-stone-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            value={opt.id}
                            checked={paymentMethod === opt.id}
                            onChange={() => setPaymentMethod(opt.id)}
                            className="accent-leaf"
                          />
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="text-xs font-semibold">{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    Catatan untuk Petani (Opsional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Misal: Kirim pagi jam 8, pilih buah matang..."
                    className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-leaf/30"
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                    {error}
                  </div>
                )}
              </form>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 border-t border-cream-border bg-cream-card space-y-3 shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-sm text-stone-600 font-medium">Total Pembayaran</span>
              <span className="text-xl font-extrabold text-leaf">{formatRupiah(totalPrice)}</span>
            </div>
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-harvest hover:bg-harvest-dark disabled:opacity-60 text-white font-bold text-sm shadow-sm transition-colors"
            >
              {submitting ? 'Memproses Pesanan...' : user ? 'Checkout Sekarang' : 'Masuk untuk Checkout'}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
