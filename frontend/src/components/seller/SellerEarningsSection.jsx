import React from 'react';
import { Star } from 'lucide-react';
import { formatRupiah, formatDate } from '../../utils/api';

export default function SellerEarningsSection({
  metrics,
  sellerWallet,
  reviews,
  showWithdraw,
  setShowWithdraw,
  withdrawNominal,
  setWithdrawNominal,
  withdrawTujuan,
  setWithdrawTujuan,
  withdrawing,
  onWithdraw,
}) {
  const availableSaldo = sellerWallet.saldo !== null ? sellerWallet.saldo : Number(metrics.saldo_cair || 0);

  return (
    <div className="space-y-6 min-w-0">
      <div className="min-w-0">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-stone-800 break-words">
          Saldo Penghasilan &amp; Ulasan Pembeli
        </h1>
        <p className="text-xs sm:text-sm text-stone-500">
          Transparansi hasil penjualan panen langsung tanpa perantara tengkulak
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 min-w-0">
        <div className="p-5 rounded-2xl sm:rounded-3xl bg-leaf text-cream shadow-sm flex flex-col justify-between gap-3 min-w-0">
          <div className="min-w-0">
            <span className="text-xs font-semibold text-leaf-light">Saldo Tersedia (Siap Cair)</span>
            <p className="mt-2 text-xl sm:text-2xl font-extrabold break-words">
              {formatRupiah(availableSaldo)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setWithdrawNominal(availableSaldo > 0 ? String(availableSaldo) : '50000');
              setShowWithdraw((v) => !v);
            }}
            className="self-start px-3.5 py-2 rounded-xl bg-harvest hover:bg-harvest-dark text-white text-xs font-bold shadow-sm transition-colors"
          >
            {showWithdraw ? 'Tutup Form' : 'Cairkan Saldo Penjualan'}
          </button>
        </div>

        <div className="p-5 rounded-2xl sm:rounded-3xl bg-cream-card border border-cream-border shadow-sm min-w-0">
          <span className="text-xs font-semibold text-stone-500">Dalam Proses Pengiriman</span>
          <p className="mt-2 text-xl sm:text-2xl font-extrabold text-harvest-dark break-words">
            {formatRupiah(metrics.saldo_tertahan || 0)}
          </p>
        </div>

        <div className="p-5 rounded-2xl sm:rounded-3xl bg-cream-card border border-cream-border shadow-sm min-w-0">
          <span className="text-xs font-semibold text-stone-500">Total Akumulasi Penjualan</span>
          <p className="mt-2 text-xl sm:text-2xl font-extrabold text-stone-800 break-words">
            {formatRupiah(metrics.total_pendapatan || 0)}
          </p>
        </div>
      </div>

      {showWithdraw && (
        <form
          onSubmit={onWithdraw}
          className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-cream-card border border-leaf/30 shadow-sm space-y-3 min-w-0"
        >
          <h3 className="font-bold text-stone-800 text-sm">Formulir Pencairan Saldo Penjualan</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="block text-xs font-bold text-stone-600 mb-1">Nominal Pencairan (Rp)</label>
              <input
                type="number"
                min={10000}
                required
                value={withdrawNominal}
                onChange={(e) => setWithdrawNominal(e.target.value)}
                className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm font-bold"
              />
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-bold text-stone-600 mb-1">Rekening Bank / E-Wallet Petani</label>
              <input
                type="text"
                required
                value={withdrawTujuan}
                onChange={(e) => setWithdrawTujuan(e.target.value)}
                placeholder="Contoh: BRI 0123-01-004567 a.n. Pak Budi"
                className="w-full min-w-0 rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={withdrawing}
            className="px-4 py-2 rounded-xl bg-leaf hover:bg-leaf-dark text-white text-xs font-bold"
          >
            {withdrawing ? 'Memproses...' : 'Konfirmasi Pencairan Dana'}
          </button>
        </form>
      )}

      {sellerWallet.riwayat.length > 0 && (
        <div className="p-4 rounded-2xl sm:rounded-3xl bg-cream-card border border-cream-border space-y-2 min-w-0">
          <h3 className="text-xs font-bold text-stone-700">Riwayat Pencairan Saldo Penjualan</h3>
          <div className="space-y-1.5">
            {sellerWallet.riwayat.map((rw) => (
              <div
                key={rw.id_transaksi}
                className="flex flex-wrap items-center justify-between gap-2 text-xs p-2.5 rounded-xl bg-cream min-w-0"
              >
                <div className="min-w-0">
                  <span className="font-bold text-stone-800">{rw.jenis_transaksi}</span>
                  <span className="text-stone-500 ml-1.5 break-words">({rw.metode_tujuan})</span>
                  <span className="block text-xs text-stone-400">{formatDate(rw.created_at)}</span>
                </div>
                <span className="font-extrabold text-harvest-dark shrink-0">- {formatRupiah(rw.nominal)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3 min-w-0">
        <h2 className="font-bold text-stone-800 text-sm sm:text-base">
          Ulasan Terbaru dari Pembeli ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-stone-500">Belum ada ulasan pembeli.</p>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev.id_ulasan}
              className="p-4 rounded-2xl bg-cream-card border border-cream-border min-w-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs min-w-0">
                <span className="font-bold text-stone-800 break-words">
                  {rev.nama_pembeli} · <span className="text-leaf">{rev.nama_produk}</span>
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-amber-700 shrink-0">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {rev.rating}/5
                </span>
              </div>
              <p className="mt-1.5 text-sm text-stone-600 break-words">{rev.komentar}</p>
              <span className="text-xs text-stone-400">{formatDate(rev.created_at)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
