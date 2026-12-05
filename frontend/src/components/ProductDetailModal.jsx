import React, { useEffect, useState } from 'react';
import { X, MapPin, Star, CheckCircle2, Minus, Plus, ShoppingCart, Sprout } from 'lucide-react';
import { apiFetch, formatRupiah, formatDate } from '../utils/api';

export default function ProductDetailModal({ product, onClose, onAddToCart }) {
  const [detail, setDetail] = useState(product);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch(`/products/${product.id_produk}`)
      .then((res) => {
        if (active && res.data) setDetail(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [product.id_produk]);

  const reviews = detail.ulasan || [];
  const outOfStock = detail.stok <= 0;

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-cream-card w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-cream-border shadow-2xl">
        <div className="sticky top-0 z-10 bg-cream-card/95 backdrop-blur px-5 py-3.5 border-b border-cream-border flex items-center justify-between">
          <span className="text-sm font-bold text-leaf flex items-center gap-1.5">
            <Sprout className="w-4 h-4" /> Detail Produk &amp; Asal Kebun
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-cream text-stone-500"
            aria-label="Tutup detail produk"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-cream border border-cream-border">
              <img
                src={detail.foto_url || '/images/products/sayur-default.svg'}
                alt={detail.nama_produk}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-col justify-between space-y-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-leaf-light text-leaf text-xs font-bold">
                  {detail.kategori}
                </span>
                <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-stone-800">
                  {detail.nama_produk}
                </h2>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold text-leaf">
                    {formatRupiah(detail.harga)}
                  </span>
                  <span className="text-sm text-stone-500">/ {detail.satuan}</span>
                </div>
                <p className="mt-1 text-xs font-medium text-stone-500">
                  Stok tersedia: <strong className="text-stone-700">{detail.stok} {detail.satuan}</strong>
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-cream border border-cream-border space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-stone-800 flex items-center gap-1.5">
                    {detail.nama_toko_mitra}
                    {detail.status_verifikasi === 'Terverifikasi' && (
                      <CheckCircle2 className="w-4 h-4 text-leaf" />
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {Number(detail.rating_penjual || 5).toFixed(1)}
                  </span>
                </div>
                <p className="text-xs text-stone-600">Petani: {detail.nama_petani}</p>
                <p className="text-xs text-stone-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-leaf shrink-0" />
                  {detail.lokasi_lahan}
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-stone-800 mb-1.5">Deskripsi Hasil Panen</h3>
            <p className="text-sm text-stone-600 leading-relaxed">{detail.deskripsi_produk}</p>
          </div>

          {/* Quantity & Add to Cart */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-leaf-light/60 border border-leaf/20">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-stone-700">Jumlah:</span>
              <div className="inline-flex items-center bg-white rounded-xl border border-cream-border">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-2 text-stone-600 hover:text-leaf"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-3 text-sm font-bold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(detail.stok || 1, q + 1))}
                  className="p-2 text-stone-600 hover:text-leaf"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                onAddToCart(detail, qty);
                onClose();
              }}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-harvest hover:bg-harvest-dark disabled:bg-stone-300 text-white font-bold text-sm shadow-sm transition-colors"
            >
              <ShoppingCart className="w-4 h-4" />
              {outOfStock ? 'Stok Habis' : `Tambah (${formatRupiah(detail.harga * qty)})`}
            </button>
          </div>

          {/* Reviews */}
          <div>
            <h3 className="text-sm font-bold text-stone-800 mb-2">
              Ulasan Pembeli ({reviews.length})
            </h3>
            {loading ? (
              <p className="text-xs text-stone-400">Memuat ulasan...</p>
            ) : reviews.length === 0 ? (
              <p className="text-xs text-stone-500 italic">Belum ada ulasan untuk produk ini.</p>
            ) : (
              <div className="space-y-2.5">
                {reviews.map((rev) => (
                  <div key={rev.id_ulasan} className="p-3 rounded-xl bg-cream border border-cream-border">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-800">{rev.nama_pembeli}</span>
                      <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {rev.rating}/5
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-stone-600">{rev.komentar}</p>
                    <span className="text-[11px] text-stone-400">{formatDate(rev.created_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
