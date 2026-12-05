import React, { useEffect, useState } from 'react';
import {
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
  ArrowLeft,
  Phone,
  Package,
} from 'lucide-react';
import { apiFetch, formatRupiah, formatDate } from '../utils/api';

export default function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  onBuyNow,
  onSelectStore,
  initialStoreMode = false,
  userRole,
  onManageProduct,
}) {
  const [activeProductId, setActiveProductId] = useState(product.id_produk);
  const [detail, setDetail] = useState(product);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [activeTab, setActiveTab] = useState('deskripsi');

  // State Tampilan Detail Toko Mitra
  const [showStoreDetail, setShowStoreDetail] = useState(initialStoreMode);
  const [storeProducts, setStoreProducts] = useState([]);
  const [loadingStore, setLoadingStore] = useState(false);

  useEffect(() => {
    setActiveProductId(product.id_produk);
    setDetail(product);
    setShowStoreDetail(initialStoreMode);
    if (initialStoreMode && product.id_penjual) {
      setLoadingStore(true);
      apiFetch(`/products?sellerId=${product.id_penjual}`)
        .then((res) => setStoreProducts(res.data || []))
        .catch(() => setStoreProducts([]))
        .finally(() => setLoadingStore(false));
    }
  }, [product, initialStoreMode]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveMediaIndex(0);
    setQty(1);
    apiFetch(`/products/${activeProductId}`)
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
  }, [activeProductId]);

  const handleOpenStoreDetail = () => {
    setShowStoreDetail(true);
    if (!detail.id_penjual) return;
    setLoadingStore(true);
    apiFetch(`/products?sellerId=${detail.id_penjual}`)
      .then((res) => {
        setStoreProducts(res.data || []);
      })
      .catch(() => {
        setStoreProducts([]);
      })
      .finally(() => {
        setLoadingStore(false);
      });
  };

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
    <div className="fixed inset-0 z-40 bg-cream overflow-y-auto flex flex-col">
      {/* Full-Screen Top Header & Breadcrumb Bar */}
      <header className="sticky top-0 z-30 bg-leaf text-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={showStoreDetail ? () => setShowStoreDetail(false) : onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{showStoreDetail ? 'Detail Produk' : 'Kembali'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="hidden sm:flex items-center gap-2 font-display font-bold text-base tracking-tight shrink-0"
            >
              <Sprout className="w-5 h-5 text-amber-300" />
              <span>PasarSegar</span>
            </button>

            <div className="hidden md:flex items-center gap-1.5 text-xs text-white/80 truncate border-l border-white/20 pl-3">
              <span>{detail.kategori}</span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate font-semibold text-white">
                {showStoreDetail ? detail.nama_toko_mitra : detail.nama_produk}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onBuyNow?.(detail, 0);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold shrink-0"
          >
            <ShoppingCart className="w-4 h-4" />
            <span className="hidden sm:inline">Lihat Keranjang</span>
          </button>
        </div>
      </header>

      {/* Main Content Full Frame */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-3 sm:px-6 py-4 sm:py-6 pb-28 sm:pb-12">
        {/* TAMPILAN DETAIL TOKO MITRA PETANI */}
        {showStoreDetail ? (
          <div className="space-y-6">
            {/* Banner Header Profil Toko */}
            <div className="bg-gradient-to-br from-leaf to-leaf-dark text-white rounded-3xl p-5 sm:p-8 shadow-md space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white text-leaf flex items-center justify-center font-display text-2xl sm:text-3xl font-extrabold shrink-0 shadow">
                    {(detail.nama_toko_mitra || 'T').charAt(0).toUpperCase()}
                    {detail.status_verifikasi === 'Terverifikasi' && (
                      <span className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5">
                        <CheckCircle2 className="w-5 h-5 text-leaf" />
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="font-display text-xl sm:text-3xl font-bold">
                        {detail.nama_toko_mitra}
                      </h1>
                      {detail.status_verifikasi === 'Terverifikasi' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-xs font-bold">
                          <Award className="w-3.5 h-3.5" /> Mitra Terverifikasi
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-white/90">
                      Petani Pengelola: <strong>{detail.nama_petani}</strong>
                    </p>
                    <p className="text-xs sm:text-sm text-white/80 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 shrink-0" />
                      {detail.lokasi_lahan}
                    </p>
                  </div>
                </div>

                {onSelectStore && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectStore(detail.id_penjual, detail.nama_toko_mitra);
                      onClose();
                    }}
                    className="self-start sm:self-center inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-harvest hover:bg-harvest-dark text-white text-xs sm:text-sm font-bold shadow"
                  >
                    <Store className="w-4 h-4" /> Filter Produk Toko di Beranda
                  </button>
                )}
              </div>

              {/* Statistik Toko */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-white/15 text-xs">
                <div className="p-3.5 rounded-2xl bg-white/10">
                  <span className="text-white/75 flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" /> Rating Toko
                  </span>
                  <p className="mt-1 text-lg font-extrabold">
                    {Number(detail.rating_penjual || 5).toFixed(2)} / 5.0
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/10">
                  <span className="text-white/75 flex items-center gap-1">
                    <Package className="w-3.5 h-3.5" /> Etalase Panen
                  </span>
                  <p className="mt-1 text-lg font-extrabold">
                    {storeProducts.length || 1} Produk
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/10">
                  <span className="text-white/75 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" /> Kontak Mitra
                  </span>
                  <p className="mt-1 text-base font-bold truncate">
                    {detail.no_telpon || 'Terhubung via Sistem'}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/10">
                  <span className="text-white/75 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Jaminan Mutu
                  </span>
                  <p className="mt-1 text-base font-bold">Panen Segar Langsung</p>
                </div>
              </div>
            </div>

            {/* Daftar Produk Milik Toko Ini */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg sm:text-xl font-bold text-stone-800">
                  Etalase Produk {detail.nama_toko_mitra}
                </h2>
                <span className="text-xs text-stone-500">
                  Klik produk untuk melihat detail &amp; membeli
                </span>
              </div>

              {loadingStore ? (
                <p className="text-xs text-stone-500">Memuat etalase produk toko...</p>
              ) : storeProducts.length === 0 ? (
                <p className="text-xs text-stone-500 italic">Tidak ada produk lain yang ditemukan.</p>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                  {storeProducts.map((item) => {
                    const isCurrent = item.id_produk === detail.id_produk;
                    return (
                      <div
                        key={item.id_produk}
                        onClick={() => {
                          setActiveProductId(item.id_produk);
                          setShowStoreDetail(false);
                        }}
                        className={`cursor-pointer rounded-2xl bg-cream-card border p-3.5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-2.5 ${
                          isCurrent ? 'border-leaf ring-2 ring-leaf/20' : 'border-cream-border hover:border-leaf'
                        }`}
                      >
                        <div>
                          <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-cream mb-2.5">
                            <img
                              src={item.foto_url || '/images/products/sayur-default.svg'}
                              alt={item.nama_produk}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-leaf-light text-leaf text-xs font-bold">
                              {item.kategori}
                            </span>
                            {isCurrent && (
                              <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-stone-900/75 text-white text-xs font-semibold">
                                Sedang Dilihat
                              </span>
                            )}
                          </div>
                          <h4 className="font-bold text-sm text-stone-800 line-clamp-1">
                            {item.nama_produk}
                          </h4>
                          <p className="text-sm font-extrabold text-harvest-dark mt-0.5">
                            {formatRupiah(item.harga)}{' '}
                            <span className="text-xs font-normal text-stone-500">/ {item.satuan}</span>
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-cream-border text-xs">
                          <span className="text-stone-500">Stok: {item.stok}</span>
                          <button
                            type="button"
                            disabled={item.stok <= 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              onAddToCart(item, 1);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-leaf hover:bg-leaf-dark disabled:bg-stone-300 text-white font-bold"
                          >
                            <ShoppingCart className="w-3 h-3" /> + Keranjang
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* TAMPILAN DETAIL PRODUK FULL FRAME */
          <div className="space-y-5">
            {/* Breadcrumb Mobile */}
            <div className="flex md:hidden items-center gap-1.5 text-xs text-stone-500 overflow-x-auto no-scrollbar">
              <span className="font-semibold text-leaf">PasarSegar</span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <span>{detail.kategori}</span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate text-stone-700 font-medium">{detail.nama_produk}</span>
            </div>

            {/* KARTU UTAMA 2 KOLOM (GALERI KIRI + INFO PEMBELIAN KANAN) */}
            <div className="bg-cream-card rounded-2xl border border-cream-border p-4 sm:p-7 shadow-sm">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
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
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-leaf text-white text-xs font-bold shadow">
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
                <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-harvest text-white text-xs font-extrabold tracking-wide uppercase">
                          Mitra Pilihan
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-leaf-light text-leaf text-xs font-bold">
                          {detail.kategori}
                        </span>
                      </div>
                      <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-stone-800 leading-snug">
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
                              className={`w-4 h-4 ${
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

                    {/* Kotak Harga Utama */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-leaf-light/90 to-cream border border-leaf/20">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-3xl sm:text-4xl font-extrabold text-harvest-dark">
                          {formatRupiah(detail.harga)}
                        </span>
                        <span className="text-sm sm:text-base font-semibold text-stone-600">
                          / {detail.satuan}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-leaf font-semibold">
                        Harga langsung dari petani tanpa perantara tengkulak
                      </p>
                    </div>

                    {/* Info Pengiriman & Jaminan */}
                    <div className="space-y-3 pt-1 text-xs sm:text-sm">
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
                              className="p-2.5 text-stone-600 hover:text-leaf"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="px-4 text-sm font-bold text-stone-800">{qty}</span>
                            <button
                              type="button"
                              onClick={() => setQty((q) => Math.min(detail.stok || 1, q + 1))}
                              className="p-2.5 text-stone-600 hover:text-leaf"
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

                  {/* Tombol Aksi Utama (Desktop) */}
                  <div className="hidden sm:flex pt-2 gap-3">
                    {userRole === 'admin' ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onManageProduct?.(detail);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-stone-800 hover:bg-stone-900 text-white font-bold text-sm shadow-sm transition-colors"
                      >
                        Kelola Produk
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => {
                            onAddToCart(detail, qty);
                            onClose();
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border-2 border-leaf bg-leaf-light/60 hover:bg-leaf-light disabled:opacity-50 text-leaf font-bold text-sm transition-colors"
                        >
                          <ShoppingCart className="w-4 h-4" />
                          Masukkan Keranjang
                        </button>

                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={handleCheckoutNow}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-harvest hover:bg-harvest-dark disabled:bg-stone-300 text-white font-bold text-sm shadow-sm transition-colors"
                        >
                          {outOfStock
                            ? 'Stok Habis'
                            : `Beli Sekarang · ${formatRupiah(detail.harga * qty)}`}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* KARTU PROFIL TOKO / MITRA PETANI (KLIK UNTUK DETAIL TOKO) */}
            <div
              role="button"
              tabIndex={0}
              onClick={handleOpenStoreDetail}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleOpenStoreDetail();
              }}
              className="cursor-pointer group bg-cream-card rounded-2xl border border-cream-border hover:border-leaf p-4 sm:p-6 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-leaf text-white flex items-center justify-center font-display text-xl sm:text-2xl font-bold shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                  {(detail.nama_toko_mitra || 'T').charAt(0).toUpperCase()}
                  {detail.status_verifikasi === 'Terverifikasi' && (
                    <span className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5">
                      <CheckCircle2 className="w-4 h-4 text-leaf" />
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display text-base sm:text-xl font-bold text-stone-800 group-hover:text-leaf transition-colors">
                      {detail.nama_toko_mitra}
                    </h3>
                    {detail.status_verifikasi === 'Terverifikasi' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-leaf-light text-leaf text-xs font-bold">
                        <Award className="w-3 h-3" /> Mitra Terverifikasi
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-stone-600">
                    Pengelola Lahan: <strong>{detail.nama_petani}</strong>
                  </p>
                  <p className="text-xs text-stone-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-leaf shrink-0" />
                    {detail.lokasi_lahan}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 md:border-l md:border-cream-border md:pl-6">
                <div className="grid grid-cols-3 gap-5 text-center text-xs">
                  <div>
                    <p className="text-stone-400">Penilaian</p>
                    <p className="font-extrabold text-amber-600 flex items-center justify-center gap-0.5 mt-0.5 text-sm">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {Number(detail.rating_penjual || 5).toFixed(1)}
                    </p>
                  </div>
                  <div>
                    <p className="text-stone-400">Status</p>
                    <p className="font-bold text-leaf mt-0.5 text-sm">Aktif</p>
                  </div>
                  <div>
                    <p className="text-stone-400">Satuan</p>
                    <p className="font-bold text-stone-700 uppercase mt-0.5 text-sm">{detail.satuan}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenStoreDetail();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-leaf text-leaf group-hover:bg-leaf group-hover:text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  <Store className="w-4 h-4" /> Kunjungi Toko
                </button>
              </div>
            </div>

            {/* TAB DESKRIPSI PRODUK & ULASAN PEMBELI */}
            <div className="bg-cream-card rounded-2xl border border-cream-border overflow-hidden shadow-sm">
              <div className="flex border-b border-cream-border bg-cream/60">
                <button
                  type="button"
                  onClick={() => setActiveTab('deskripsi')}
                  className={`px-5 py-3.5 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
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
                  className={`px-5 py-3.5 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
                    activeTab === 'ulasan'
                      ? 'border-leaf text-leaf bg-cream-card'
                      : 'border-transparent text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Penilaian Pembeli ({reviews.length})
                </button>
              </div>

              <div className="p-5 sm:p-6">
                {activeTab === 'deskripsi' ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-cream border border-cream-border text-xs sm:text-sm">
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
                        <span className="block text-xs text-stone-400">
                          {formatDate(rev.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Sticky Bottom Action Bar khusus layar HP (Mobile < 640px) saat di Detail Produk */}
      {!showStoreDetail && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-cream-border px-3 py-2.5 flex gap-2 shadow-lg">
          {userRole === 'admin' ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onManageProduct?.(detail);
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 rounded-xl bg-stone-800 text-white font-bold text-xs shadow-sm"
            >
              Kelola Produk
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  onAddToCart(detail, qty);
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 border-leaf bg-leaf-light/60 text-leaf font-bold text-xs"
              >
                <ShoppingCart className="w-4 h-4" /> + Keranjang
              </button>
              <button
                type="button"
                disabled={outOfStock}
                onClick={handleCheckoutNow}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-harvest text-white font-bold text-xs shadow-sm"
              >
                {outOfStock ? 'Habis' : `Beli · ${formatRupiah(detail.harga * qty)}`}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
