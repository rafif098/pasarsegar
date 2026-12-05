import React from 'react';

export default function SellerProfileSection({ storeForm, setStoreForm, onSave }) {
  return (
    <div className="max-w-xl bg-cream-card rounded-2xl sm:rounded-3xl border border-cream-border p-4 sm:p-6 shadow-sm space-y-4 min-w-0">
      <h1 className="font-display text-xl sm:text-2xl font-bold text-stone-800">
        Profil Toko Mitra Petani
      </h1>
      <form onSubmit={onSave} className="space-y-3.5">
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">Nama Toko Mitra</label>
          <input
            type="text"
            required
            value={storeForm.nama_toko_mitra}
            onChange={(e) => setStoreForm({ ...storeForm, nama_toko_mitra: e.target.value })}
            className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">Nama Petani</label>
          <input
            type="text"
            required
            value={storeForm.nama_petani}
            onChange={(e) => setStoreForm({ ...storeForm, nama_petani: e.target.value })}
            className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">Lokasi Lahan</label>
          <input
            type="text"
            required
            value={storeForm.lokasi_lahan}
            onChange={(e) => setStoreForm({ ...storeForm, lokasi_lahan: e.target.value })}
            className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">Nomor Telepon</label>
          <input
            type="tel"
            required
            value={storeForm.no_telpon}
            onChange={(e) => setStoreForm({ ...storeForm, no_telpon: e.target.value })}
            className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-leaf hover:bg-leaf-dark text-white text-sm font-bold"
        >
          Simpan Profil Toko
        </button>
      </form>
    </div>
  );
}
