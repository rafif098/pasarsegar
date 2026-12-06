import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Sprout, User, Store, Eye, EyeOff, QrCode, ArrowLeft, ShieldCheck, Truck, Leaf } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal({ open, onClose, onSuccess }) {
  const { login, loginWithGoogle, registerBuyer, registerSeller } = useAuth();
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const pendingGoogleRoleRef = useRef('pembeli');
  const googleInitializedRef = useRef(false);

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [roleTab, setRoleTab] = useState('pembeli'); // 'pembeli' | 'penjual'
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [qrMode, setQrMode] = useState(false);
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

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const handleGoogleCredentialResponse = useCallback(
    async (response) => {
      if (!response?.credential) {
        setError('Tidak menerima kredensial dari Google.');
        return;
      }
      setError('');
      setSubmitting(true);
      try {
        const loggedUser = await loginWithGoogle(response.credential, pendingGoogleRoleRef.current);
        onClose();
        onSuccess?.(loggedUser);
      } catch (err) {
        setError(err.message || 'Login Google gagal.');
      } finally {
        setSubmitting(false);
      }
    },
    [loginWithGoogle, onClose, onSuccess]
  );

  useEffect(() => {
    if (!open || !googleClientId) return;

    const initGoogle = () => {
      if (!window.google?.accounts?.id || googleInitializedRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: handleGoogleCredentialResponse,
      });
      googleInitializedRef.current = true;
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return;
    }

    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript) {
      existingScript.addEventListener('load', initGoogle);
      return () => existingScript.removeEventListener('load', initGoogle);
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    document.head.appendChild(script);
  }, [open, googleClientId, handleGoogleCredentialResponse]);

  useEffect(() => {
    pendingGoogleRoleRef.current = mode === 'register' ? roleTab : 'pembeli';
  }, [mode, roleTab]);

  if (!open) return null;

  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleGoogleLogin = () => {
    if (!googleClientId) {
      setError('VITE_GOOGLE_CLIENT_ID belum diatur di file .env frontend.');
      return;
    }
    if (!window.google?.accounts?.id) {
      setError('Layanan Google Sign-In belum selesai dimuat. Coba lagi sebentar.');
      return;
    }
    pendingGoogleRoleRef.current = mode === 'register' ? roleTab : 'pembeli';
    setError('');
    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        setError(
          `Google Sign-In tidak muncul di origin ini (${window.location.origin}). Pastikan buka lewat localhost atau domain HTTPS yang terdaftar di Google Cloud.`
        );
      }
    });
  };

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

  const handleSocialLogin = async (provider) => {
    setError('');
    setSubmitting(true);
    try {
      const targetRole = mode === 'register' ? roleTab : 'pembeli';
      if (targetRole === 'penjual') {
        const loggedUser = await login('hendra@kebunlembang.id', 'pasarsegar123', 'penjual');
        onClose();
        onSuccess?.(loggedUser);
      } else {
        const loggedUser = await login('siti@pasarsegar.id', 'pasarsegar123', 'pembeli');
        onClose();
        onSuccess?.(loggedUser);
      }
    } catch (err) {
      setError(`Autentikasi ${provider}: ${err.message}`);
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
    <div className="fixed inset-0 z-[70] flex flex-col bg-white overflow-y-auto overscroll-contain">
      <header className="bg-white border-b border-stone-200 sticky top-0 z-20 shrink-0">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-2 text-leaf hover:opacity-90 shrink-0"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-leaf flex items-center justify-center text-white shadow-sm">
                <Sprout className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="font-display text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap">
                PasarSegar
              </span>
            </button>
            <span className="h-4 sm:h-5 w-px bg-stone-300 shrink-0" />
            <span className="text-sm sm:text-xl font-medium text-stone-800 whitespace-nowrap">
              {mode === 'login' ? 'Log In' : 'Daftar'}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-harvest-dark hover:underline shrink-0 whitespace-nowrap px-2 py-1.5 rounded-lg hover:bg-amber-50/70"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">Beranda</span>
            <span className="hidden sm:inline">Kembali ke Beranda</span>
          </button>
        </div>
      </header>

      <main className="flex-1 bg-gradient-to-br from-leaf via-leaf to-leaf-dark flex items-center justify-center px-4 py-6 sm:py-10">
        <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="hidden lg:flex lg:col-span-6 flex-col items-center text-center text-white space-y-6 px-6">
            <div className="w-28 h-28 rounded-3xl bg-white/15 backdrop-blur border border-white/25 flex items-center justify-center shadow-xl">
              <Sprout className="w-16 h-16 text-amber-300" />
            </div>
            <div className="space-y-2.5 max-w-md">
              <h1 className="font-display text-4xl font-bold tracking-tight">
                PasarSegar
              </h1>
              <p className="text-lg font-medium text-white/95">
                Panen Segar Langsung dari Kebun ke Dapur Anda
              </p>
              <p className="text-sm text-white/75 leading-relaxed">
                Platform e-commerce agrikultur yang menghubungkan petani lokal terverifikasi dengan keluarga dan dapur bisnis F&amp;B secara transparan.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 w-full max-w-md pt-2 text-xs">
              <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                <Leaf className="w-5 h-5 text-amber-300 mx-auto mb-1" />
                <span className="font-semibold block">Panen Pagi</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                <Truck className="w-5 h-5 text-amber-300 mx-auto mb-1" />
                <span className="font-semibold block">Kirim Cepat</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                <ShieldCheck className="w-5 h-5 text-amber-300 mx-auto mb-1" />
                <span className="font-semibold block">Garansi Segar</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            <div className="bg-white w-full max-w-[440px] rounded-2xl shadow-2xl p-5 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl sm:text-2xl font-bold text-stone-800 whitespace-nowrap">
                  {mode === 'login' ? 'Log In' : 'Daftar'}
                </h2>

                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => setQrMode(!qrMode)}
                    className="flex items-center gap-2 group shrink-0"
                  >
                    <span className="px-2.5 py-1.5 rounded-md bg-amber-50 border border-amber-300 text-xs font-bold text-amber-700 leading-tight text-left whitespace-nowrap">
                      {qrMode ? 'Log in dengan Sandi' : 'Log in dengan QR'}
                    </span>
                    <div className="w-9 h-9 rounded-lg border border-leaf/30 bg-leaf-light/60 flex items-center justify-center text-leaf group-hover:bg-leaf group-hover:text-white transition-colors shrink-0">
                      <QrCode className="w-5 h-5" />
                    </div>
                  </button>
                )}
              </div>

              {qrMode && mode === 'login' ? (
                <div className="py-8 text-center space-y-3 border border-stone-200 rounded-xl bg-stone-50/70">
                  <div className="w-40 h-40 mx-auto rounded-xl bg-white border border-stone-200 p-3 flex items-center justify-center shadow-sm">
                    <QrCode className="w-32 h-32 text-stone-800" />
                  </div>
                  <p className="text-xs font-semibold text-stone-700 px-4">
                    Pindai kode QR melalui aplikasi mobile <span className="text-leaf font-bold">PasarSegar</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setQrMode(false)}
                    className="text-xs font-bold text-leaf hover:underline"
                  >
                    Kembali ke Login Email &amp; Kata Sandi
                  </button>
                </div>
              ) : (
                <>
                  {mode === 'register' && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setRoleTab('pembeli')}
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap ${
                          roleTab === 'pembeli'
                            ? 'bg-leaf-light border-leaf text-leaf'
                            : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        <User className="w-4 h-4 shrink-0" /> Pembeli / F&amp;B
                      </button>
                      <button
                        type="button"
                        onClick={() => setRoleTab('penjual')}
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap ${
                          roleTab === 'penjual'
                            ? 'bg-leaf-light border-leaf text-leaf'
                            : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        <Store className="w-4 h-4 shrink-0" /> Mitra Petani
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
                          className="w-full rounded-lg border border-stone-300 focus:border-leaf focus:ring-1 focus:ring-leaf outline-none px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400"
                        />
                        <input
                          type="tel"
                          required
                          placeholder="Nomor Telepon / WhatsApp"
                          value={form.no_telpon}
                          onChange={(e) => updateField('no_telpon', e.target.value)}
                          className="w-full rounded-lg border border-stone-300 focus:border-leaf focus:ring-1 focus:ring-leaf outline-none px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400"
                        />
                        <textarea
                          rows={2}
                          placeholder="Alamat Pengiriman Lengkap"
                          value={form.alamat_pengiriman}
                          onChange={(e) => updateField('alamat_pengiriman', e.target.value)}
                          className="w-full rounded-lg border border-stone-300 focus:border-leaf focus:ring-1 focus:ring-leaf outline-none px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400"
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
                          className="w-full rounded-lg border border-stone-300 focus:border-leaf focus:ring-1 focus:ring-leaf outline-none px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Nama Lengkap Petani"
                          value={form.nama_petani}
                          onChange={(e) => updateField('nama_petani', e.target.value)}
                          className="w-full rounded-lg border border-stone-300 focus:border-leaf focus:ring-1 focus:ring-leaf outline-none px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Lokasi Lahan (Contoh: Lembang, Bandung Barat)"
                          value={form.lokasi_lahan}
                          onChange={(e) => updateField('lokasi_lahan', e.target.value)}
                          className="w-full rounded-lg border border-stone-300 focus:border-leaf focus:ring-1 focus:ring-leaf outline-none px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400"
                        />
                        <input
                          type="tel"
                          required
                          placeholder="Nomor Telepon / WhatsApp"
                          value={form.no_telpon}
                          onChange={(e) => updateField('no_telpon', e.target.value)}
                          className="w-full rounded-lg border border-stone-300 focus:border-leaf focus:ring-1 focus:ring-leaf outline-none px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400"
                        />
                      </>
                    )}

                    <input
                      type="email"
                      required
                      placeholder="No. Handphone / Email"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      className="w-full rounded-lg border border-stone-300 focus:border-leaf focus:ring-1 focus:ring-leaf outline-none px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400"
                    />

                    <div className="relative flex items-center rounded-lg border border-stone-300 focus-within:border-leaf focus-within:ring-1 focus-within:ring-leaf">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="Password"
                        value={form.password}
                        onChange={(e) => updateField('password', e.target.value)}
                        className="w-full rounded-lg px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 outline-none pr-28"
                      />
                      <div className="absolute right-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="text-stone-400 hover:text-stone-600 p-1"
                          aria-label="Tampilkan password"
                        >
                          {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        </button>
                        {mode === 'login' && (
                          <button
                            type="button"
                            onClick={() => setError('Silakan gunakan akun demo atau hubungi Admin untuk reset sandi.')}
                            className="text-xs font-medium text-blue-600 hover:underline border-l border-stone-200 pl-2 leading-tight text-left whitespace-nowrap"
                          >
                            Lupa<br />Password?
                          </button>
                        )}
                      </div>
                    </div>

                    {error && (
                      <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 rounded-lg bg-harvest hover:bg-harvest-dark text-white font-bold text-sm uppercase tracking-wide shadow-sm transition-colors"
                    >
                      {submitting ? 'Memproses...' : mode === 'login' ? 'LOG IN' : 'BERIKUTNYA'}
                    </button>

                    <label className="flex items-center gap-2 text-xs text-stone-600 cursor-pointer select-none pt-0.5">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-stone-300 text-leaf focus:ring-leaf"
                      />
                      <span>Tetap Login</span>
                    </label>
                  </form>

                  <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-stone-200" />
                    <span className="text-xs font-medium text-stone-400 uppercase">ATAU</span>
                    <div className="h-px flex-1 bg-stone-200" />
                  </div>

                  {/* Satu Baris 3 Tombol Berjejer: Facebook | Google | Apple */}
                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleSocialLogin('Facebook')}
                      className="flex items-center justify-center gap-1 sm:gap-1.5 py-2.5 px-1.5 sm:px-2 rounded-lg border border-stone-300 hover:bg-stone-50 text-[11px] sm:text-xs font-semibold text-stone-700 transition-colors whitespace-nowrap"
                    >
                      <svg className="w-4 h-4 text-[#1877F2] shrink-0" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
                      </svg>
                      <span>Facebook</span>
                    </button>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleGoogleLogin}
                      className="flex items-center justify-center gap-1 sm:gap-1.5 py-2.5 px-1.5 sm:px-2 rounded-lg border border-stone-300 hover:bg-stone-50 text-[11px] sm:text-xs font-semibold text-stone-700 transition-colors whitespace-nowrap"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                        <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z" />
                        <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z" />
                        <path fill="#FBBC05" d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.8z" />
                        <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 21.1 7.4 24 12 24z" />
                      </svg>
                      <span>Google</span>
                    </button>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleSocialLogin('Apple')}
                      className="flex items-center justify-center gap-1 sm:gap-1.5 py-2.5 px-1.5 sm:px-2 rounded-lg border border-stone-300 hover:bg-stone-50 text-[11px] sm:text-xs font-semibold text-stone-700 transition-colors whitespace-nowrap"
                    >
                      <svg className="w-4 h-4 text-stone-900 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                      </svg>
                      <span>Apple</span>
                    </button>
                  </div>

                  <div className="text-center space-y-3 pt-1">
                    <p className="text-xs text-stone-500 leading-relaxed px-2">
                      Dengan {mode === 'login' ? 'login' : 'mendaftar'}, kamu menyetujui{' '}
                      <span className="text-harvest-dark font-medium">Syarat, Ketentuan dan Kebijakan</span>{' '}
                      dari PasarSegar &amp; <span className="text-harvest-dark font-medium">Kebijakan Privasi</span>.
                    </p>

                    <p className="text-xs text-stone-500">
                      {mode === 'login' ? (
                        <>
                          Baru di PasarSegar?{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setMode('register');
                              setError('');
                            }}
                            className="font-bold text-harvest-dark hover:underline"
                          >
                            Daftar
                          </button>
                        </>
                      ) : (
                        <>
                          Punya akun?{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setMode('login');
                              setError('');
                            }}
                            className="font-bold text-harvest-dark hover:underline"
                          >
                            Log In
                          </button>
                        </>
                      )}
                    </p>
                  </div>
                </>
              )}

              {import.meta.env.DEV && (
                <div className="pt-3 border-t border-stone-200 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
                    Masuk Cepat Akun Demo (3 Peran)
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleQuickDemo('siti@pasarsegar.id', 'pasarsegar123', 'pembeli')}
                      className="px-2.5 py-2 rounded-lg bg-stone-50 hover:bg-leaf-light border border-stone-200 text-xs text-left transition-colors"
                    >
                      <span className="block font-bold text-leaf text-xs">Pembeli</span>
                      <span className="text-xs text-stone-500 block truncate">Rumah &amp; F&amp;B</span>
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleQuickDemo('hendra@kebunlembang.id', 'pasarsegar123', 'penjual')}
                      className="px-2.5 py-2 rounded-lg bg-amber-50/70 hover:bg-amber-100/70 border border-amber-200 text-xs text-left transition-colors"
                    >
                      <span className="block font-bold text-harvest-dark text-xs">Mitra Petani</span>
                      <span className="text-xs text-stone-500 block truncate">Kebun Lembang</span>
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleQuickDemo('admin@pasarsegar.id', 'pasarsegar123', 'admin')}
                      className="px-2.5 py-2 rounded-lg bg-stone-50 hover:bg-stone-200/70 border border-stone-200 text-xs text-left transition-colors"
                    >
                      <span className="block font-bold text-stone-800 text-xs">Admin</span>
                      <span className="text-xs text-stone-500 block truncate">Moderasi &amp; Ops</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
