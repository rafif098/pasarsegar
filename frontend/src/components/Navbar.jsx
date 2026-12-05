import React from 'react';
import {
  Search,
  ShoppingCart,
  Home,
  LayoutGrid,
  ClipboardList,
  User,
  Sprout,
  Store,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const CATEGORIES = ['Semua', 'Sayur', 'Buah', 'Paket Hemat'];

export default function Navbar({
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  onOpenCart,
  onOpenAuth,
}) {
  const { user, logout } = useAuth();
  const { totalItems } = useCart();

  const handleCategoryClick = (cat) => {
    setSelectedCategory(cat);
    setActiveTab('beranda');
  };

  return (
    <>
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-cream-card/95 backdrop-blur border-b border-cream-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 lg:h-[72px] flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActiveTab('beranda')}
            className="flex items-center gap-2.5 shrink-0 text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-leaf flex items-center justify-center shadow-sm">
              <Sprout className="w-6 h-6 text-cream" />
            </div>
            <div>
              <span className="font-display font-bold text-xl text-leaf tracking-tight block leading-none">
                PasarSegar
              </span>
              <span className="text-xs text-stone-500 font-medium hidden sm:block">
                Panen Lokal Langsung ke Dapur
              </span>
            </div>
          </button>

          {/* Search Bar (Visible on all, min-w so it never collapses on Desktop or 360px) */}
          <div className="flex-1 min-w-[160px] max-w-sm">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab !== 'beranda') setActiveTab('beranda');
                }}
                placeholder="Cari sayur, buah, kebun..."
                className="w-full pl-9 pr-3 py-2 lg:py-2.5 rounded-xl bg-cream border border-cream-border text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-leaf/30 focus:border-leaf transition-all"
              />
            </div>
          </div>

          {/* Desktop Category Pills (>= 1024px) */}
          {/* Desktop Right Actions */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('kategori')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'kategori'
                  ? 'bg-leaf text-white'
                  : 'text-stone-700 hover:bg-leaf-light hover:text-leaf border border-cream-border'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Kategori &amp; Mitra</span>
            </button>
            {(!user || user.role === 'pembeli') && (
              <button
                type="button"
                onClick={onOpenCart}
                className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-harvest-light hover:bg-harvest/20 text-harvest-dark font-bold text-sm border border-harvest/30 transition-colors"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Keranjang</span>
                {totalItems > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-harvest text-white text-xs font-extrabold">
                    {totalItems}
                  </span>
                )}
              </button>
            )}

            {user?.role === 'pembeli' && (
              <button
                type="button"
                onClick={() => setActiveTab('pesanan')}
                className={`px-3 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === 'pesanan'
                    ? 'bg-leaf text-white'
                    : 'text-stone-700 hover:bg-cream border border-cream-border'
                }`}
              >
                Pesanan Saya
              </button>
            )}

            {user?.role === 'penjual' && (
              <button
                type="button"
                onClick={() => setActiveTab('seller')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold transition-colors ${
                  activeTab === 'seller'
                    ? 'bg-leaf text-white'
                    : 'bg-leaf-light text-leaf hover:bg-leaf hover:text-white'
                }`}
              >
                <Store className="w-4 h-4" />
                <span>Dasbor Petani</span>
              </button>
            )}

            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold transition-colors ${
                  activeTab === 'admin'
                    ? 'bg-leaf text-white'
                    : 'bg-leaf-light text-leaf hover:bg-leaf hover:text-white'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Panel Admin</span>
              </button>
            )}

            {user ? (
              <div className="flex items-center gap-2">{/* Keluar (Mobile) */} 
                <button
                  type="button"
                  onClick={() => setActiveTab(user.role === 'penjual' ? 'seller' : 'akun')}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-cream border border-cream-border text-sm font-semibold text-stone-700 hover:border-leaf"
                >
                  <User className="w-4 h-4 text-leaf" />
                  <span className="max-w-[110px] truncate">
                    {user.nama_toko_mitra || user.nama_lengkap}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setActiveTab('beranda');
                  }}
                  title="Keluar"
                  className="p-2 rounded-xl border border-cream-border text-stone-500 hover:text-red-600 hover:border-red-200 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-4 py-2 rounded-xl bg-leaf hover:bg-leaf-dark text-white text-sm font-bold shadow-sm transition-colors"
              >
                Masuk / Daftar
              </button>
            )}
          </div>
        </div>
      </header>

      {user?.role === 'penjual' && activeTab !== 'seller' && (
    <button
      type="button"
      onClick={() => setActiveTab('seller')}
      className="md:hidden fixed bottom-4 right-4 z-40 min-h-[44px] inline-flex items-center gap-2 px-4 rounded-full bg-leaf text-white text-sm font-bold shadow-lg"
    >
      <Store className="w-4 h-4" /> Dasbor Petani
    </button>
  )}

  {/* Mobile Fixed Bottom Navigation Bar (< 768px) */}
      {(!user || user.role !== 'penjual') && (
        <nav
          aria-label="Navigasi Bawah Mobile"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-cream-card/95 backdrop-blur border-t border-cream-border shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
        >
          <div className={`grid ${user?.role === 'admin' ? 'grid-cols-3' : 'grid-cols-5'} h-16`}>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Semua');
                setActiveTab('beranda');
              }}
              className={`flex flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
                activeTab === 'beranda' ? 'text-leaf' : 'text-stone-500'
              }`}
            >
              <Home className="w-5 h-5" />
              <span>Beranda</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('kategori')}
              className={`flex flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
                activeTab === 'kategori' ? 'text-leaf' : 'text-stone-500'
              }`}
            >
              <LayoutGrid className="w-5 h-5" />
              <span>Kategori</span>
            </button>

            {(!user || user.role === 'pembeli') && (
              <>
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="relative flex flex-col items-center justify-center gap-0.5 text-xs font-semibold text-harvest-dark"
                >
                  <div className="relative">
                    <ShoppingCart className="w-5 h-5" />
                    {totalItems > 0 && (
                      <span className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-harvest text-white text-xs font-extrabold flex items-center justify-center">
                        {totalItems}
                      </span>
                    )}
                  </div>
                  <span>Keranjang</span>
                </button>

                <button
                  type="button"
                  onClick={() => (user ? setActiveTab('pesanan') : onOpenAuth())}
                  className={`flex flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
                    activeTab === 'pesanan' ? 'text-leaf' : 'text-stone-500'
                  }`}
                >
                  <ClipboardList className="w-5 h-5" />
                  <span>Pesanan</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => (user ? setActiveTab(user.role === 'admin' ? 'admin' : 'akun') : onOpenAuth())}
              className={`flex flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
                activeTab === 'akun' || activeTab === 'admin' ? 'text-leaf' : 'text-stone-500'
              }`}
            >
              {user?.role === 'admin' ? <ShieldCheck className="w-5 h-5" /> : <User className="w-5 h-5" />}
              <span>{user?.role === 'admin' ? 'Admin' : user ? 'Akun' : 'Masuk'}</span>
            </button>
          </div>
        </nav>
      )}
    </>
  );
}
