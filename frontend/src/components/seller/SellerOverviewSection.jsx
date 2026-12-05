import React from 'react';
import { TrendingUp, ClipboardList, Star, AlertTriangle } from 'lucide-react';
import { formatRupiah } from '../../utils/api';

export default function SellerOverviewSection({ store, metrics, reviewsCount }) {
  return (
    <div className="space-y-6 min-w-0">
      <div className="min-w-0">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-stone-800 break-words">
          Ringkasan Kebun &amp; Penjualan
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 break-words">
          {store?.lokasi_lahan} · Status: {store?.status_verifikasi}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 min-w-0">
        <div className="p-4 rounded-2xl bg-cream-card border border-cream-border shadow-sm min-w-0">
          <span className="text-xs font-semibold text-stone-500 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-leaf shrink-0" /> Penjualan Hari Ini
          </span>
          <p className="mt-2 text-lg sm:text-xl font-extrabold text-leaf break-words">
            {formatRupiah(metrics.penjualan_hari_ini || 0)}
          </p>
          <span className="text-xs text-stone-500">{metrics.pesanan_hari_ini || 0} pesanan hari ini</span>
        </div>

        <div className="p-4 rounded-2xl bg-cream-card border border-cream-border shadow-sm min-w-0">
          <span className="text-xs font-semibold text-stone-500 flex items-center gap-1">
            <ClipboardList className="w-3.5 h-3.5 text-harvest shrink-0" /> Total Pesanan
          </span>
          <p className="mt-2 text-lg sm:text-xl font-extrabold text-stone-800">
            {metrics.total_pesanan || 0}
          </p>
          <span className="text-xs text-harvest-dark font-semibold">
            {metrics.pesanan_menunggu || 0} menunggu diproses
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-cream-card border border-cream-border shadow-sm min-w-0">
          <span className="text-xs font-semibold text-stone-500 flex items-center gap-1">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" /> Rating Toko
          </span>
          <p className="mt-2 text-lg sm:text-xl font-extrabold text-stone-800">
            {Number(store?.rating_penjual || 5).toFixed(2)} / 5.0
          </p>
          <span className="text-xs text-stone-500">{reviewsCount} ulasan pembeli</span>
        </div>

        <div className="p-4 rounded-2xl bg-cream-card border border-cream-border shadow-sm min-w-0">
          <span className="text-xs font-semibold text-stone-500 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" /> Produk Aktif
          </span>
          <p className="mt-2 text-lg sm:text-xl font-extrabold text-stone-800">
            {metrics.total_produk || 0}
          </p>
          <span className="text-xs text-amber-700 font-semibold">
            {metrics.stok_menipis || 0} stok menipis (&le;10)
          </span>
        </div>
      </div>
    </div>
  );
}
