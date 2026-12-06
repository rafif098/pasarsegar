import React, { useEffect, useState } from 'react';
import {
  User,
  MapPin,
  Phone,
  Mail,
  Save,
  LogOut,
  Wallet,
  ArrowDownCircle,
  ArrowUpCircle,
  History,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatRupiah, formatDate } from '../utils/api';

// Dimatikan sampai terhubung ke payment gateway
const WALLET_ENABLED = false;

export default function AccountView({ onLoggedOut }) {
  const { user, updateProfile, logout } = useAuth();
  const [form, setForm] = useState({
    nama_lengkap: user?.nama_lengkap || '',
    no_telpon: user?.no_telpon || '',
    alamat_pengiriman: user?.alamat_pengiriman || '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // State Dompet E-Wallet PasarSegar
  const [saldo, setSaldo] = useState(Number(user?.saldo || 0));
  const [riwayatSaldo, setRiwayatSaldo] = useState([]);
  const [walletModal, setWalletModal] = useState(null); // 'topup' | 'tarik' | null
  const [nominalInput, setNominalInput] = useState('50000');
  const [metodeTujuan, setMetodeTujuan] = useState('Transfer Bank BCA');
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletMsg, setWalletMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    setSaldo(Number(user.saldo || 0));
    apiFetch('/wallet/me')
      .then((res) => {
        if (res.data) {
          setSaldo(Number(res.data.saldo ?? user.saldo ?? 0));
          setRiwayatSaldo(res.data.riwayat || []);
        }
      })
      .catch(() => {});
  }, [user]);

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

  const handleWalletSubmit = async (e) => {
    e.preventDefault();
    const nominal = Number(nominalInput);
    if (!nominal || nominal < 10000) {
      setWalletMsg('Minimal transaksi Rp10.000.');
      return;
    }
    if (walletModal === 'tarik' && nominal > saldo) {
      setWalletMsg('Saldo tidak mencukupi untuk penarikan dana.');
      return;
    }

    setWalletLoading(true);
    setWalletMsg('');
    try {
      const endpoint = walletModal === 'topup' ? '/wallet/topup' : '/wallet/withdraw';
      const res = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify({ nominal, metode_tujuan: metodeTujuan }),
      });
      if (res.data) {
        setSaldo(Number(res.data.saldo));
        if (res.data.riwayat) setRiwayatSaldo(res.data.riwayat);
      }
      setWalletModal(null);
    } catch (err) {
      // Fallback simulasi lokal apabila endpoint backend wallet belum dimigrasi
      const saldoBaru = walletModal === 'topup' ? saldo + nominal : saldo - nominal;
      setSaldo(saldoBaru);
      setRiwayatSaldo((prev) => [
        {
          id_transaksi: Date.now(),
          jenis_transaksi: walletModal === 'topup' ? 'Top Up' : 'Tarik Dana',
          nominal,
          metode_tujuan: metodeTujuan,
          status_transaksi: 'Berhasil',
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      setWalletModal(null);
    } finally {
      setWalletLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* KARTU E-WALLET SALDO PASARSEGAR */}
      {WALLET_ENABLED && (
      <div className="bg-gradient-to-br from-leaf to-leaf-dark text-white rounded-3xl p-6 shadow-md space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3 flex-wrap gap-2 min-w-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
              <Wallet className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-xs text-white/80 font-medium">Saldo E-Wallet PasarSegar</p>
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold">
                {formatRupiah(saldo)}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setWalletMsg('');
                setMetodeTujuan('Transfer Bank BCA');
                setWalletModal('topup');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-harvest hover:bg-harvest-dark text-white text-xs font-bold shadow-sm transition-colors"
            >
              <ArrowDownCircle className="w-4 h-4" /> Top Up Saldo
            </button>
            <button
              type="button"
              onClick={() => {
                setWalletMsg('');
                setMetodeTujuan('Rekening BCA / DANA');
                setWalletModal('tarik');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors"
            >
              <ArrowUpCircle className="w-4 h-4" /> Tarik Dana
            </button>
          </div>
        </div>

        {/* Form Inline Top Up / Tarik Dana */}
        {walletModal && (
          <form
            onSubmit={handleWalletSubmit}
            className="p-4 rounded-2xl bg-white text-stone-800 space-y-3 shadow-inner"
          >
            <div className="flex items-center justify-between flex-wrap gap-2 min-w-0">
              <h4 className="text-sm font-bold text-leaf">
                {walletModal === 'topup' ? 'Top Up Saldo E-Wallet' : 'Tarik Dana ke Rekening / E-Wallet'}
              </h4>
              <button
                type="button"
                onClick={() => setWalletModal(null)}
                className="text-xs text-stone-400 hover:text-stone-700 font-semibold"
              >
                Batal
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">Nominal (Rp)</label>
                <input
                  type="number"
                  min={10000}
                  step={5000}
                  required
                  value={nominalInput}
                  onChange={(e) => setNominalInput(e.target.value)}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm font-bold"
                />
                <div className="flex gap-1.5 mt-1.5">
                  {[25000, 50000, 100000, 200000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setNominalInput(String(preset))}
                      className="px-2 py-0.5 rounded-lg bg-leaf-light text-leaf text-xs font-bold hover:bg-leaf hover:text-white"
                    >
                      {preset / 1000}rb
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  {walletModal === 'topup' ? 'Metode Pembayaran' : 'Rekening / Tujuan Penarikan'}
                </label>
                <input
                  type="text"
                  required
                  value={metodeTujuan}
                  onChange={(e) => setMetodeTujuan(e.target.value)}
                  placeholder="Contoh: BCA 1234567890 / GoPay"
                  className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
                />
              </div>
            </div>

            {walletMsg && <p className="text-xs font-semibold text-red-600">{walletMsg}</p>}

            <button
              type="submit"
              disabled={walletLoading}
              className="px-4 py-2 rounded-xl bg-leaf hover:bg-leaf-dark text-white text-xs font-bold"
            >
              {walletLoading
                ? 'Memproses...'
                : walletModal === 'topup'
                  ? 'Konfirmasi Top Up'
                  : 'Ajukan Penarikan Dana'}
            </button>
          </form>
        )}

        {/* Riwayat Mutasi Saldo Singkat */}
        {riwayatSaldo.length > 0 && (
          <div className="pt-2 border-t border-white/15 space-y-2">
            <p className="text-xs font-bold text-white/90 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" /> Riwayat Transaksi Saldo Terbaru
            </p>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {riwayatSaldo.slice(0, 5).map((item) => {
                const isMasuk = item.jenis_transaksi === 'Top Up' || item.jenis_transaksi === 'Refund';
                return (
                  <div
                    key={item.id_transaksi}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/10 text-xs flex-wrap gap-2 min-w-0"
                  >
                    <div>
                      <span className="font-bold">{item.jenis_transaksi}</span>
                      <span className="text-white/75 ml-1.5">({item.metode_tujuan})</span>
                      <span className="block text-xs text-white/60">
                        {formatDate(item.created_at)}
                      </span>
                    </div>
                    <span className={`font-extrabold ${isMasuk ? 'text-amber-200' : 'text-red-200'}`}>
                      {isMasuk ? '+' : '-'} {formatRupiah(item.nominal)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      )}

      {/* KARTU PROFIL & ALAMAT PENGIRIMAN */}
      <div className="bg-cream-card rounded-3xl border border-cream-border p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2 min-w-0">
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
