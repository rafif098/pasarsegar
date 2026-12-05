import React from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { formatRupiah } from '../../utils/api';

export default function SellerProductsSection({
  products,
  showProductForm,
  setShowProductForm,
  editingProduct,
  productForm,
  setProductForm,
  onOpenAdd,
  onOpenEdit,
  onSave,
  onDelete,
}) {
  return (
    <div className="space-y-4 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-stone-800 break-words">
            Katalog Hasil Panen
          </h1>
          <p className="text-xs sm:text-sm text-stone-500">Tambah, ubah harga, dan perbarui stok harian</p>
        </div>
        <button
          type="button"
          onClick={onOpenAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-leaf hover:bg-leaf-dark text-white text-xs font-bold shrink-0"
        >
          <Plus className="w-4 h-4" /> Tambah Produk
        </button>
      </div>

      {showProductForm && (
        <form
          onSubmit={onSave}
          className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-cream-card border border-leaf/30 shadow-sm space-y-3 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-stone-800 text-sm">
              {editingProduct ? 'Edit Produk Panen' : 'Tambah Produk Panen Baru'}
            </h3>
            <button
              type="button"
              onClick={() => setShowProductForm(false)}
              className="text-xs font-semibold text-stone-500 hover:text-stone-800"
            >
              Batal
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Nama Produk (misal: Cabai Rawit Merah)"
              value={productForm.nama_produk}
              onChange={(e) => setProductForm({ ...productForm, nama_produk: e.target.value })}
              className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
            />
            <select
              value={productForm.kategori}
              onChange={(e) => setProductForm({ ...productForm, kategori: e.target.value })}
              className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
            >
              <option value="Sayur">Sayur</option>
              <option value="Buah">Buah</option>
              <option value="Paket Hemat">Paket Hemat</option>
            </select>
            <input
              type="number"
              min="0"
              required
              placeholder="Harga (Rp)"
              value={productForm.harga}
              onChange={(e) => setProductForm({ ...productForm, harga: e.target.value })}
              className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2 min-w-0">
              <input
                type="number"
                min="0"
                required
                placeholder="Stok"
                value={productForm.stok}
                onChange={(e) => setProductForm({ ...productForm, stok: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
              />
              <select
                value={productForm.satuan}
                onChange={(e) => setProductForm({ ...productForm, satuan: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
              >
                <option value="kg">kg</option>
                <option value="ikat">ikat</option>
                <option value="paket">paket</option>
              </select>
            </div>
          </div>

          <textarea
            rows={2}
            placeholder="Deskripsi produk, metode tanam, dan kesegaran..."
            value={productForm.deskripsi_produk}
            onChange={(e) => setProductForm({ ...productForm, deskripsi_produk: e.target.value })}
            className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
          />

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-harvest hover:bg-harvest-dark text-white text-xs font-bold"
          >
            {editingProduct ? 'Simpan Perubahan' : 'Terbitkan Produk'}
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 min-w-0">
        {products.map((prod) => (
          <div
            key={prod.id_produk}
            className="flex items-start gap-3 p-3.5 rounded-2xl bg-cream-card border border-cream-border shadow-sm min-w-0"
          >
            <img
              src={prod.foto_url || '/images/products/sayur-default.svg'}
              alt={prod.nama_produk}
              className="w-20 h-20 rounded-xl object-cover bg-cream shrink-0"
            />
            <div className="flex-1 min-w-0">
              <span className="text-xs font-bold text-leaf">{prod.kategori}</span>
              <h4 className="font-bold text-sm text-stone-800 break-words">{prod.nama_produk}</h4>
              <p className="text-sm font-extrabold text-leaf mt-0.5">
                {formatRupiah(prod.harga)} / {prod.satuan}
              </p>
              <p className="text-xs text-stone-500">
                Stok: {prod.stok} {prod.satuan}
              </p>
            </div>
            <div className="flex flex-col gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenEdit(prod)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-cream hover:bg-leaf-light text-stone-600 hover:text-leaf"
                title="Edit produk"
                aria-label={`Edit ${prod.nama_produk}`}
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(prod.id_produk, prod.nama_produk)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-cream hover:bg-red-50 text-stone-500 hover:text-red-600"
                title="Hapus produk"
                aria-label={`Hapus ${prod.nama_produk}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
