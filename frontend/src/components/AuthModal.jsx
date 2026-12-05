import React, { useState } from 'react';
import { X, Sprout, User, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal({ open, onClose, onSuccess }) {
  const { login, registerBuyer, registerSeller } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [roleTab, setRoleTab] = useState('pembeli'); // 'pembeli' | 'penjual'
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    email: '',
    password: '',
    nama_lengkap: '',
    no_telpon: '',
    alamat_pengiriman: '',
    nama_toko_mitra: '',
    nama_petani: '',
    lokasi_lahan: '',
  });

  if (!open) return null;

  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleQuickDemo = async (email, password, loginAs) => {
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login(email, password, loginAs);
      onClose();
      onSuccess?.(loggedUser);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let loggedUser;
      if (mode === 'login') {
        loggedUser = await login(form.email, form.password);
      } else if (roleTab === 'pembeli') {
        loggedUser = await registerBuyer({
          nama_lengkap: form.nama_lengkap,
          email: form.email,
          password: form.password,
          no_telpon: form.no_telpon,
          alamat_pengiriman: form.alamat_pengiriman,
        });
      } else {
        loggedUser = await registerSeller({
          nama_toko_mitra: form.nama_toko_mitra,
          nama_petani: form.nama_petani,
          email: form.email,
          password: form.password,
          lokasi_lahan: form.lokasi_lahan,
          no_telpon: form.no_telpon,
        });
      }
      onClose();
      onSuccess?.(loggedUser);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-cream-card w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl border border-cream-border shadow-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-leaf flex items-center justify-center text-cream">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-stone-800">
                {mode === 'login' ? 'Masuk ke PasarSegar' : 'Daftar Akun Baru'}
              </h2>
              <p className="text-xs text-stone-500">Pembeli, Bisnis F&amp;B &amp; Mitra Petani</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-cream text-stone-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-cream border border-cream-border">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 rounded-lg text-xs font-bold transition-colors ${
              mode === 'login' ? 'bg-leaf text-white shadow-sm' : 'text-stone-600'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2 rounded-lg text-xs font-bold transition-colors ${
              mode === 'register' ? 'bg-leaf text-white shadow-sm' : 'text-stone-600'
            }`}
          >
            Daftar Baru
          </button>
        </div>

        {mode === 'register' && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRoleTab('pembeli')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-bold ${
                roleTab === 'pembeli'
                  ? 'bg-leaf-light border-leaf text-leaf'
                  : 'bg-cream border-cream-border text-stone-600'
              }`}
            >
              <User className="w-4 h-4" /> Pembeli / F&amp;B
            </button>
            <button
              type="button"
              onClick={() => setRoleTab('penjual')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-bold ${
                roleTab === 'penjual'
                  ? 'bg-leaf-light border-leaf text-leaf'
                  : 'bg-cream border-cream-border text-stone-600'
              }`}
            >
              <Store className="w-4 h-4" /> Mitra Petani
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && roleTab === 'pembeli' && (
            <>
              <input
                type="text"
                required
                placeholder="Nama Lengkap / Nama Usaha F&B"
                value={form.nama_lengkap}
                onChange={(e) => updateField('nama_lengkap', e.target.value)}
                className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
              />
              <input
                type="tel"
                required
                placeholder="Nomor Telepon / WhatsApp"
                value={form.no_telpon}
                onChange={(e) => updateField('no_telpon', e.target.value)}
                className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Alamat Pengiriman Lengkap"
                value={form.alamat_pengiriman}
                onChange={(e) => updateField('alamat_pengiriman', e.target.value)}
                className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
              />
            </>
          )}

          {mode === 'register' && roleTab === 'penjual' && (
            <>
              <input
                type="text"
                required
                placeholder="Nama Toko Mitra / Kelompok Tani"
                value={form.nama_toko_mitra}
                onChange={(e) => updateField('nama_toko_mitra', e.target.value)}
                className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Nama Lengkap Petani"
                value={form.nama_petani}
                onChange={(e) => updateField('nama_petani', e.target.value)}
                className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Lokasi Lahan (Contoh: Lembang, Bandung Barat)"
                value={form.lokasi_lahan}
                onChange={(e) => updateField('lokasi_lahan', e.target.value)}
                className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
              />
              <input
                type="tel"
                required
                placeholder="Nomor Telepon / WhatsApp"
                value={form.no_telpon}
                onChange={(e) => updateField('no_telpon', e.target.value)}
                className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
              />
            </>
          )}

          <input
            type="email"
            required
            placeholder="Alamat Email"
            value={form.email}
            onChange={(e) => updateField('email', e.target.value)}
            className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            placeholder="Kata Sandi"
            value={form.password}
            onChange={(e) => updateField('password', e.target.value)}
            className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
          />

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-leaf hover:bg-leaf-dark text-white font-bold text-sm shadow-sm transition-colors"
          >
            {submitting ? 'Memproses...' : mode === 'login' ? 'Masuk Sekarang' : 'Buat Akun'}
          </button>
        </form>

        {/* Quick Demo Logins */}
        {mode === 'login' && (
          <div className="pt-3 border-t border-cream-border space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
              Masuk Cepat Akun Demo (Seed Data)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo('siti@pasarsegar.id', 'pasarsegar123', 'pembeli')}
                className="px-3 py-2 rounded-xl bg-cream hover:bg-leaf-light border border-cream-border text-xs font-semibold text-stone-700 text-left"
              >
                <span className="block font-bold text-leaf">Pembeli (Siti)</span>
                <span className="text-[10px] text-stone-500">Rumah Tangga</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo('bistro@pasarsegar.id', 'pasarsegar123', 'pembeli')}
                className="px-3 py-2 rounded-xl bg-cream hover:bg-leaf-light border border-cream-border text-xs font-semibold text-stone-700 text-left"
              >
                <span className="block font-bold text-leaf">Bisnis F&amp;B</span>
                <span className="text-[10px] text-stone-500">Bistro Nusantara</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo('hendra@kebunlembang.id', 'pasarsegar123', 'penjual')}
                className="px-3 py-2 rounded-xl bg-harvest-light hover:bg-harvest/20 border border-harvest/30 text-xs font-semibold text-stone-700 text-left"
              >
                <span className="block font-bold text-harvest-dark">Mitra Petani</span>
                <span className="text-[10px] text-stone-500">Kebun Lembang</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo('admin@pasarsegar.id', 'pasarsegar123', 'admin')}
                className="px-3 py-2 rounded-xl bg-cream hover:bg-stone-200/70 border border-cream-border text-xs font-semibold text-stone-700 text-left"
              >
                <span className="block font-bold text-stone-800">Admin</span>
                <span className="text-[10px] text-stone-500">Moderasi &amp; Ops</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
