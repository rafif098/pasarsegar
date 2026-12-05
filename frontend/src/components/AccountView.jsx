import React, { useState } from 'react';
import { User, MapPin, Phone, Mail, Save, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AccountView({ onLoggedOut }) {
  const { user, updateProfile, logout } = useAuth();
  const [form, setForm] = useState({
    nama_lengkap: user?.nama_lengkap || '',
    no_telpon: user?.no_telpon || '',
    alamat_pengiriman: user?.alamat_pengiriman || '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  if (!user) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await updateProfile(form);
      setMessage('Profil & alamat pengiriman berhasil disimpan.');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="bg-cream-card rounded-3xl border border-cream-border p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-leaf-light flex items-center justify-center text-leaf">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-stone-800">{user.nama_lengkap}</h2>
              <p className="text-xs text-stone-500 flex items-center gap-1">
                <Mail className="w-3.5 h-3.5" /> {user.email} · Peran: <strong className="uppercase">{user.role}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              logout();
              onLoggedOut?.();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50"
          >
            <LogOut className="w-4 h-4" /> Keluar
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 pt-2 border-t border-cream-border">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Nama Lengkap / Bisnis</label>
            <input
              type="text"
              required
              value={form.nama_lengkap}
              onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })}
              className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-stone-700 mb-1">
              <Phone className="w-3.5 h-3.5 text-leaf" /> Nomor Telepon
            </label>
            <input
              type="tel"
              required
              value={form.no_telpon}
              onChange={(e) => setForm({ ...form, no_telpon: e.target.value })}
              className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-stone-700 mb-1">
              <MapPin className="w-3.5 h-3.5 text-leaf" /> Alamat Pengiriman Utama
            </label>
            <textarea
              rows={3}
              required
              value={form.alamat_pengiriman}
              onChange={(e) => setForm({ ...form, alamat_pengiriman: e.target.value })}
              className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
            />
          </div>

          {message && (
            <div className="p-3 rounded-xl bg-leaf-light border border-leaf/20 text-xs font-semibold text-leaf">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-leaf hover:bg-leaf-dark text-white text-sm font-bold"
          >
            <Save className="w-4 h-4" /> {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </form>
      </div>
    </div>
  );
}
