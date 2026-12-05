import { useAuth } from '../context/AuthContext';
import React, { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, Check, X, Activity } from 'lucide-react';
import { apiFetch, formatRupiah } from '../utils/api';

export default function AdminDashboard() {
  const { logout } = useAuth();
  const [overview, setOverview] = useState(null);
  const [sellers, setSellers] = useState([]);
  const [feedback, setFeedback] = useState('');

  const loadAdminData = useCallback(async () => {
    try {
      const [ov, sel] = await Promise.all([apiFetch('/admin/overview'), apiFetch('/admin/sellers')]);
      setOverview(ov.data);
      setSellers(sel.data || []);
    } catch (err) {
      setFeedback(err.message);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleVerify = async (sellerId, status) => {
    try {
      await apiFetch(`/admin/sellers/${sellerId}/verify`, {
        method: 'PUT',
        body: JSON.stringify({ status_verifikasi: status }),
      });
      setFeedback(`Status verifikasi petani diperbarui ke ${status}.`);
      await loadAdminData();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-24 md:pb-10">
      <div className="flex items-center gap-2.5">
        <button type="button" onClick={() => logout()} className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold shrink-0">Keluar</button>
        <ShieldCheck className="w-7 h-7 text-leaf" />
        <div>
          <h1 className="font-display text-2xl font-bold text-stone-800">Panel Admin PasarSegar</h1>
          <p className="text-sm text-stone-500">Verifikasi mitra petani, metrik platform, dan statistik cache</p>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-leaf-light border border-leaf/25 text-xs font-semibold text-leaf">
          {feedback}
        </div>
      )}

      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-cream-card border border-cream-border">
            <span className="text-xs text-stone-500">Total Pembeli</span>
            <p className="text-2xl font-extrabold text-stone-800 mt-1">{overview.total_pembeli}</p>
          </div>
          <div className="p-4 rounded-2xl bg-cream-card border border-cream-border">
            <span className="text-xs text-stone-500">Mitra Petani</span>
            <p className="text-2xl font-extrabold text-leaf mt-1">{overview.total_penjual}</p>
          </div>
          <div className="p-4 rounded-2xl bg-cream-card border border-cream-border">
            <span className="text-xs text-stone-500">Total GMV Transaksi</span>
            <p className="text-xl font-extrabold text-harvest-dark mt-1">{formatRupiah(overview.total_gmv)}</p>
          </div>
          <div className="p-4 rounded-2xl bg-cream-card border border-cream-border">
            <span className="text-xs text-stone-500 flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-leaf" /> Cache Hit Rate
            </span>
            <p className="text-2xl font-extrabold text-stone-800 mt-1">{overview.cache?.hitRate ?? 0}%</p>
          </div>
        </div>
      )}

      <div className="bg-cream-card rounded-3xl border border-cream-border p-5 space-y-3">
        <h2 className="font-bold text-stone-800">Daftar Mitra Petani</h2>
        <div className="space-y-2.5">
          {sellers.map((s) => (
            <div
              key={s.id_penjual}
              className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-cream border border-cream-border"
            >
              <div>
                <h4 className="font-bold text-sm text-stone-800">
                  {s.nama_toko_mitra} <span className="text-xs font-normal text-stone-500">({s.nama_petani})</span>
                </h4>
                <p className="text-xs text-stone-500">{s.lokasi_lahan} · Status: <strong>{s.status_verifikasi}</strong></p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleVerify(s.id_penjual, 'Terverifikasi')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-leaf text-white text-xs font-bold"
                >
                  <Check className="w-3.5 h-3.5" /> Verifikasi
                </button>
                <button
                  type="button"
                  onClick={() => handleVerify(s.id_penjual, 'Ditolak')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-red-200 text-red-600 text-xs font-bold"
                >
                  <X className="w-3.5 h-3.5" /> Tolak
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
