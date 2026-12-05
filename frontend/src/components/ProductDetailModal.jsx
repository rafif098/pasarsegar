import React, { useEffect, useState } from 'react';
import {
  X,
  MapPin,
  Star,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingCart,
  Store,
  Truck,
  ShieldCheck,
  ChevronRight,
  Play,
  Share2,
  Sprout,
  Award,
} from 'lucide-react';
import { apiFetch, formatRupiah, formatDate } from '../utils/api';

export default function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  onBuyNow,
  onSelectStore,
}) {
  const [detail, setDetail] = useState(product);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [activeTab, setActiveTab] = useState('deskripsi');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveMediaIndex(0);
    setQty(1);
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
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length).toFixed(1)
      : Number(detail.rating_penjual || 5).toFixed(1);

  const mainPhoto = detail.foto_url || '/images/products/sayur-default.svg';
  const mediaGallery = [
    { type: 'image', url: mainPhoto, label: 'Foto Utama' },
    ...(detail.video_url
      ? [{ type: 'video', url: detail.video_url, thumb: mainPhoto, label: 'Video Panen' }]
      : []),
    ...(Array.isArray(detail.galeri_foto)
      ? detail.galeri_foto.map((url, idx) => ({
          type: 'image',
          url,
          label: `Foto ${idx + 2}`,
        }))
      : []),
  ];

  const currentMedia = mediaGallery[activeMediaIndex] || mediaGallery[0];

  const handleCheckoutNow = () => {
    if (outOfStock) return;
    onAddToCart(detail, qty);
    if (onBuyNow) {
      onBuyNow(detail, qty);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-cream w-full sm:max-w-5xl max-h-[94vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-cream-border shadow-2xl">
        {/* Top Breadcrumb Bar ala Shopee/Tokopedia */}
        <div className="sticky top-0 z-20 bg-cream-card/95 backdrop-blur px-5 py-3 border-b border-cream-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs text-stone-500 truncate">
            <span className="font-semibold text-leaf flex items-center gap-1">
              <Sprout className="w-3.5 h-3.5" /> PasarSegar
            </span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <span className="font-medium text-stone-700">{detail.kategori}</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate text-stone-500">{detail.nama_produk}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-cream text-stone-500 shrink-0"
            aria-label="Tutup detail produk"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* KARTU UTAMA 2 KOLOM (GALERI KIRI + INFO PEMBELIAN KANAN) */}
          <div className="bg-cream-card rounded-2xl border border-cream-border p-4 sm:p-6 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* KOLOM KIRI: Foto / Video Utama & Thumbnail */}
              <div className="lg:col-span-5 space-y-3">
                <div className="relative aspect-square rounded-2xl overflow-hidden bg-cream border border-cream-border group">
                  {currentMedia.type === 'video' ? (
                    <video
                      src={currentMedia.url}
                      controls
                      autoPlay
                      muted
                      className="w-full h-full object-cover bg-black"
                    />
                  ) : (
                    <img
                      src={currentMedia.url}
                      alt={detail.nama_produk}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-leaf text-white text-[11px] font-bold shadow">
                    Panen Segar Hari Ini
                  </span>
                </div>

                {/* Strip Thumbnail Foto & Video */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {mediaGallery.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveMediaIndex(idx)}
                      className={`relative w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                        activeMediaIndex === idx
                          ? 'border-harvest ring-2 ring-harvest/30'
                          : 'border-cream-border opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={item.type === 'video' ? item.thumb : item.url}
                        alt={item.label}
                        className="w-full h-full object-cover"
                      />
                      {item.type === 'video' && (
                        <span className="absolute inset-0 bg-black/40 flex items-center justify-center text-white">
                          <Play className="w-5 h-5 fill-white" />
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1 text-xs text-stone-500">
                  <span className="inline-flex items-center gap-1 text-leaf font-semibold">
                    <ShieldCheck className="w-4 h-4" /> 100% Hasil Kebun Lokal
                  </span>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(window.location.href)}
                    className="inline-flex items-center gap-1 hover:text-stone-800"
                  >
                    <Share2 className="w-3.5 h-3.5" /> Bagikan
                  </button>
                </div>
              </div>

              {/* KOLOM KANAN: Judul, Rating, Harga, Pengiriman, Qty & Tombol Beli */}
              <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  {/* Badge + Nama Produk */}
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-harvest text-white text-[11px] font-extrabold tracking-wide uppercase">
                        Mitra Pilihan
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-leaf-light text-leaf text-xs font-bold">
                        {detail.kategori}
                      </span>
                    </div>
                    <h1 className="mt-2 font-display text-xl sm:text-2xl font-bold text-stone-800 leading-snug">
                      {detail.nama_produk}
                    </h1>
                  </div>

                  {/* Bar Rating | Jumlah Penilaian | Terjual */}
                  <div className="flex items-center flex-wrap gap-3 text-xs sm:text-sm text-stone-600">
                    <div className="flex items-center gap-1 font-bold text-amber-600">
                      <span className="underline">{avgRating}</span>
                      <div className="flex items-center">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`w-3.5 h-3.5 ${
                              n <= Math.round(Number(avgRating))
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-stone-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <span className="text-stone-300">|</span>
                    <div>
                      <strong className="text-stone-800 underline">{reviews.length}</strong> Penilaian
                    </div>
                    <span className="text-stone-300">|</span>
                    <div>
                      <strong className="text-stone-800">{detail.terjual || 24}+</strong> Terjual
                    </div>
                  </div>

                  {/* Kotak Harga Utama ala Shopee */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-leaf-light/90 to-cream border border-leaf/20">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-2xl sm:text-3xl font-extrabold text-harvest-dark">
                        {formatRupiah(detail.harga)}
                      </span>
                      <span className="text-sm font-semibold text-stone-600">
                        / {detail.satuan}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-leaf font-semibold">
                      Harga langsung dari petani tanpa perantara tengkulak
                    </p>
                  </div>

                  {/* Info Pengiriman & Jaminan */}
                  <div className="space-y-2.5 pt-1 text-xs sm:text-sm">
                    <div className="grid grid-cols-12 gap-2 items-start">
                      <span className="col-span-4 sm:col-span-3 text-stone-500 font-medium">
                        Pengiriman
                      </span>
                      <div className="col-span-8 sm:col-span-9 space-y-1">
                        <p className="font-semibold text-stone-800 flex items-center gap-1.5">
                          <Truck className="w-4 h-4 text-leaf shrink-0" />
                          Dikirim dari {detail.lokasi_lahan}
                        </p>
                        <p className="text-xs text-stone-500">
                          Kurir Segar (Same Day / Instan) · Estimasi tiba hari ini jika pesan sebelum 15.00
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-2 items-start">
                      <span className="col-span-4 sm:col-span-3 text-stone-500 font-medium">
                        Jaminan Segar
                      </span>
                      <div className="col-span-8 sm:col-span-9 text-xs text-stone-600 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-leaf shrink-0" />
                        Garansi uang kembali / tukar baru jika sayur atau buah layu saat diterima
                      </div>
                    </div>

                    {/* Kuantitas */}
                    <div className="grid grid-cols-12 gap-2 items-center pt-1">
                      <span className="col-span-4 sm:col-span-3 text-stone-500 font-medium">
                        Kuantitas
                      </span>
                      <div className="col-span-8 sm:col-span-9 flex items-center gap-3 flex-wrap">
                        <div className="inline-flex items-center bg-white rounded-xl border border-cream-border">
                          <button
                            type="button"
                            onClick={() => setQty((q) => Math.max(1, q - 1))}
                            className="p-2 text-stone-600 hover:text-leaf"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="px-4 text-sm font-bold text-stone-800">{qty}</span>
                          <button
                            type="button"
                            onClick={() => setQty((q) => Math.min(detail.stok || 1, q + 1))}
                            className="p-2 text-stone-600 hover:text-leaf"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                        <span className="text-xs text-stone-500">
                          Tersisa <strong className="text-stone-700">{detail.stok} {detail.satuan}</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dua Tombol Aksi Utama (Masukkan Keranjang + Beli Sekarang) */}
                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => {
                      onAddToCart(detail, qty);
                      onClose();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border-2 border-leaf bg-leaf-light/60 hover:bg-leaf-light disabled:opacity-50 text-leaf font-bold text-sm transition-colors"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Masukkan Keranjang
                  </button>

                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={handleCheckoutNow}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-harvest hover:bg-harvest-dark disabled:bg-stone-300 text-white font-bold text-sm shadow-sm transition-colors"
                  >
                    {outOfStock
                      ? 'Stok Habis'
                      : `Beli Sekarang · ${formatRupiah(detail.harga * qty)}`}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* KARTU PROFIL TOKO / MITRA PETANI (ALA SHOPEE/TOKOPEDIA) */}
          <div className="bg-cream-card rounded-2xl border border-cream-border p-4 sm:p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative w-14 h-14 rounded-2xl bg-leaf text-white flex items-center justify-center font-display text-xl font-bold shrink-0 shadow-sm">
                {(detail.nama_toko_mitra || 'T').charAt(0).toUpperCase()}
                {detail.status_verifikasi === 'Terverifikasi' && (
                  <span className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5">
                    <CheckCircle2 className="w-4 h-4 text-leaf" />
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display text-base sm:text-lg font-bold text-stone-800">
                    {detail.nama_toko_mitra}
                  </h3>
                  {detail.status_verifikasi === 'Terverifikasi' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-leaf-light text-leaf text-[11px] font-bold">
                      <Award className="w-3 h-3" /> Mitra Terverifikasi
                    </span>
                  )}
                </div>
                <p className="text-xs text-stone-600">
                  Pengelola Lahan: <strong>{detail.nama_petani}</strong>
                </p>
                <p className="text-xs text-stone-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-leaf shrink-0" />
                  {detail.lokasi_lahan}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 md:border-l md:border-cream-border md:pl-5">
              <div className="grid grid-cols-3 gap-4 text-center text-xs">
                <div>
                  <p className="text-stone-400">Penilaian</p>
                  <p className="font-extrabold text-amber-600 flex items-center justify-center gap-0.5 mt-0.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {Number(detail.rating_penjual || 5).toFixed(1)}
                  </p>
                </div>
                <div>
                  <p className="text-stone-400">Status</p>
                  <p className="font-bold text-leaf mt-0.5">Aktif</p>
                </div>
                <div>
                  <p className="text-stone-400">Satuan</p>
                  <p className="font-bold text-stone-700 uppercase mt-0.5">{detail.satuan}</p>
                </div>
              </div>

              {onSelectStore && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectStore(detail.id_penjual, detail.nama_toko_mitra);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-leaf text-leaf hover:bg-leaf-light text-xs font-bold transition-colors"
                >
                  <Store className="w-4 h-4" /> Kunjungi Toko
                </button>
              )}
            </div>
          </div>

          {/* TAB DESKRIPSI PRODUK & ULASAN PEMBELI */}
          <div className="bg-cream-card rounded-2xl border border-cream-border overflow-hidden shadow-sm">
            <div className="flex border-b border-cream-border bg-cream/60">
              <button
                type="button"
                onClick={() => setActiveTab('deskripsi')}
                className={`px-5 py-3 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
                  activeTab === 'deskripsi'
                    ? 'border-leaf text-leaf bg-cream-card'
                    : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                Spesifikasi &amp; Deskripsi Produk
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ulasan')}
                className={`px-5 py-3 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
                  activeTab === 'ulasan'
                    ? 'border-leaf text-leaf bg-cream-card'
                    : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                Penilaian Pembeli ({reviews.length})
              </button>
            </div>

            <div className="p-5">
              {activeTab === 'deskripsi' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 rounded-xl bg-cream border border-cream-border text-xs">
                    <div className="flex justify-between">
                      <span className="text-stone-500">Kategori</span>
                      <span className="font-bold text-stone-800">{detail.kategori}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Stok Tersedia</span>
                      <span className="font-bold text-stone-800">
                        {detail.stok} {detail.satuan}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Asal Kebun</span>
                      <span className="font-bold text-stone-800">{detail.lokasi_lahan}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Mitra Tani</span>
                      <span className="font-bold text-stone-800">{detail.nama_toko_mitra}</span>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-stone-800 mb-1.5">Deskripsi Hasil Panen</h4>
                    <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-line">
                      {detail.deskripsi_produk || 'Hasil panen segar langsung dari kebun mitra PasarSegar.'}
                    </p>
                  </div>
                </div>
              ) : loading ? (
                <p className="text-xs text-stone-400">Memuat ulasan pembeli...</p>
              ) : reviews.length === 0 ? (
                <p className="text-xs text-stone-500 italic">
                  Belum ada penilaian untuk produk ini. Jadilah pembeli pertama yang memberi ulasan!
                </p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id_ulasan}
                      className="p-3.5 rounded-xl bg-cream border border-cream-border space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-stone-800">{rev.nama_pembeli}</span>
                        <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {rev.rating}/5
                        </span>
                      </div>
                      <p className="text-sm text-stone-600">{rev.komentar}</p>
                      <span className="block text-[11px] text-stone-400">
                        {formatDate(rev.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
