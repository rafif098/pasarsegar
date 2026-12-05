import React from 'react';
import { MapPin, Star, Plus, CheckCircle2 } from 'lucide-react';
import { formatRupiah } from '../utils/api';

export default function ProductCard({ product, onSelect, onAddToCart, userRole, onManageProduct }) {
  const outOfStock = product.stok <= 0;
  const badgeColor =
    product.kategori === 'Paket Hemat'
      ? 'bg-harvest text-white'
      : product.kategori === 'Buah'
      ? 'bg-amber-100 text-amber-800 border border-amber-200'
      : 'bg-leaf-light text-leaf border border-leaf/20';

  return (
    <article className="group flex flex-col bg-cream-card rounded-2xl border border-cream-border overflow-hidden shadow-sm hover:shadow-md hover:border-leaf/40 transition-all duration-200">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-cream text-left focus:outline-none"
      >
        <img
          src={product.foto_url || '/images/products/sayur-default.svg'}
          alt={product.nama_produk}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
        <span className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-xs font-bold tracking-wide ${badgeColor}`}>
          {product.kategori}
        </span>
        {outOfStock && (
          <div className="absolute inset-0 bg-stone-900/50 flex items-center justify-center">
            <span className="px-3 py-1 rounded-full bg-white text-stone-800 text-xs font-bold">
              Stok Habis
            </span>
          </div>
        )}
      </button>

      <div className="p-3 sm:p-3.5 flex flex-col flex-1 justify-between gap-2.5">
        <div>
          <button
            type="button"
            onClick={() => onSelect(product)}
            className="text-left font-bold text-stone-800 text-sm sm:text-[15px] leading-snug line-clamp-2 hover:text-leaf transition-colors"
          >
            {product.nama_produk}
          </button>

          <div className="mt-1.5 flex items-center gap-1 text-xs text-stone-500">
            <MapPin className="w-3.5 h-3.5 text-leaf shrink-0" />
            <span className="truncate">{product.nama_toko_mitra}</span>
            {product.status_verifikasi === 'Terverifikasi' && (
              <CheckCircle2 className="w-3.5 h-3.5 text-leaf shrink-0" title="Petani Terverifikasi" />
            )}
          </div>

          <div className="mt-1 flex items-center justify-between text-xs text-stone-500">
            <span className="inline-flex items-center gap-1 font-medium text-amber-700">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {Number(product.rating_produk || product.rating_penjual || 5).toFixed(1)}
            </span>
            <span>Stok: {product.stok} {product.satuan}</span>
          </div>
        </div>

        <div className="pt-2 border-t border-cream-border/70 flex items-center justify-between gap-2">
          <div>
            <div className="text-sm sm:text-base font-extrabold text-leaf">
              {formatRupiah(product.harga)}
            </div>
            <div className="text-xs text-stone-500">per {product.satuan}</div>
          </div>

          {userRole === 'admin' ? (
            <button
              type="button"
              onClick={() => (onManageProduct ? onManageProduct(product) : onSelect(product))}
              aria-label={`Kelola produk ${product.nama_produk}`}
              className="min-w-[44px] min-h-[44px] px-3 inline-flex items-center justify-center gap-1 rounded-xl bg-stone-800 hover:bg-stone-900 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              <span>Kelola Produk</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onAddToCart(product)}
              aria-label={`Tambah ${product.nama_produk} ke keranjang`}
              className="min-w-[44px] min-h-[44px] px-2.5 inline-flex items-center justify-center gap-1 rounded-xl bg-leaf hover:bg-leaf-dark disabled:bg-stone-300 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Keranjang</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
