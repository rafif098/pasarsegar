import React, { useEffect, useState, useCallback } from 'react';
import { Sprout, Leaf, Apple, PackageOpen, MapPin, Star, Sparkles } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider, useCart } from './context/CartContext';
import { apiFetch } from './utils/api';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import ProductDetailModal from './components/ProductDetailModal';
import CartDrawer from './components/CartDrawer';
import AuthModal from './components/AuthModal';
import OrdersView from './components/OrdersView';
import AccountView from './components/AccountView';
import SellerDashboard from './components/SellerDashboard';
import AdminDashboard from './components/AdminDashboard';

const CATEGORIES = [
  { id: 'Semua', label: 'Semua Panen', icon: Sprout, desc: 'Sayur, buah & paket hemat segar' },
  { id: 'Sayur', label: 'Sayur Segar', icon: Leaf, desc: 'Hidroponik & kebun dataran tinggi' },
  { id: 'Buah', label: 'Buah Lokal', icon: Apple, desc: 'Matang pohon manis alami' },
  { id: 'Paket Hemat', label: 'Paket Hemat', icon: PackageOpen, desc: 'Untuk keluarga & dapur F&B' },
];

function MarketplaceApp() {
  const { user } = useAuth();
  const { addItem } = useCart();

  const [activeTab, setActiveTab] = useState('beranda');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedSellerId, setSelectedSellerId] = useState('');

  const [products, setProducts] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [toast, setToast] = useState('');

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [openStoreDirectly, setOpenStoreDirectly] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  // Arahkan penjual ke dasbor hanya saat sesi awal dimuat atau baru login
  const [initialRedirectDone, setInitialRedirectDone] = useState(false);
  useEffect(() => {
    if (!user) {
      setInitialRedirectDone(false);
      return;
    }
    if (!initialRedirectDone && user.role === 'penjual') {
      setActiveTab('seller');
      setInitialRedirectDone(true);
    }
  }, [user, initialRedirectDone]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const params = new URLSearchParams();
      if (selectedCategory !== 'Semua') params.set('kategori', selectedCategory);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (sortBy) params.set('sort', sortBy);
      if (selectedSellerId) params.set('sellerId', selectedSellerId);

      const res = await apiFetch(`/products?${params.toString()}`);
      setProducts(res.data || []);
    } catch (err) {
      setFetchError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchQuery, sortBy, selectedSellerId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCatalog();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadCatalog]);

  useEffect(() => {
    apiFetch('/seller/stores')
      .then((res) => setStores(res.data || []))
      .catch(() => {});
  }, []);

  const handleAddToCart = (product, qty = 1) => {
    addItem(product, qty);
    showToast(`${product.nama_produk} ditambahkan ke keranjang.`);
  };

  const handleAuthSuccess = (loggedUser) => {
    if (loggedUser?.role === 'penjual') setActiveTab('seller');
    else if (loggedUser?.role === 'admin') setActiveTab('admin');
    else setActiveTab('beranda');
    showToast(`Selamat datang, ${loggedUser?.nama_toko_mitra || loggedUser?.nama_lengkap}!`);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-cream text-stone-800 flex flex-col">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        onOpenCart={() => setCartOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
      />

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 px-4 py-2.5 rounded-2xl bg-leaf text-white text-xs font-bold shadow-lg">
          {toast}
        </div>
      )}

      {user?.role === 'admin' && activeTab === 'beranda' && (
        <div className="bg-amber-100 border-b border-amber-300 text-amber-950 px-4 py-2 text-xs font-semibold text-center">
          Mode Pratinjau Admin Aktif — Fitur transaksi dan keranjang belanja dinonaktifkan.
        </div>
      )}

      {/* Seller View */}
      {user?.role === 'penjual' && activeTab === 'seller' ? (
        <SellerDashboard onLoggedOut={() => setActiveTab('beranda')} />
      ) : user?.role === 'admin' && activeTab === 'admin' ? (
        <AdminDashboard />
      ) : activeTab === 'pesanan' && user ? (
        <OrdersView
          onOpenStore={(item) => {
            setOpenStoreDirectly(true);
            setSelectedProduct(item);
          }}
        />
      ) : activeTab === 'akun' && user ? (
        <AccountView onLoggedOut={() => setActiveTab('beranda')} />
      ) : activeTab === 'kategori' ? (
        <main className="max-w-4xl mx-auto w-full px-4 py-6 pb-24 space-y-5">
          <h1 className="font-display text-2xl font-bold text-stone-800">Pilih Kategori Panen</h1>
          <div className="grid grid-cols-2 gap-3">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setActiveTab('beranda');
                  }}
                  className="p-4 rounded-2xl bg-cream-card border border-cream-border text-left space-y-2 hover:border-leaf"
                >
                  <div className="w-10 h-10 rounded-xl bg-leaf-light text-leaf flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-sm text-stone-800">{cat.label}</h3>
                  <p className="text-xs text-stone-500">{cat.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5 pt-2">
            <h2 className="font-bold text-base text-stone-800">Mitra Kebun Petani Lokal</h2>
            <div className="space-y-2">
              {stores.map((s) => (
                <button
                  key={s.id_penjual}
                  type="button"
                  onClick={() => {
                    setSelectedSellerId(String(s.id_penjual));
                    setSelectedCategory('Semua');
                    setActiveTab('beranda');
                  }}
                  className="w-full p-3.5 rounded-2xl bg-cream-card border border-cream-border flex items-center justify-between text-left"
                >
                  <div>
                    <h4 className="font-bold text-sm text-stone-800">{s.nama_toko_mitra}</h4>
                    <p className="text-xs text-stone-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-leaf" /> {s.lokasi_lahan}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {Number(s.rating_penjual).toFixed(1)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </main>
      ) : (
        <>
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-5 sm:py-7 pb-24 md:pb-12 space-y-6">
          {/* Organic Hero Banner */}
          <section className="relative overflow-hidden rounded-3xl bg-leaf text-cream p-6 sm:p-8 lg:p-10 shadow-sm">
            <div className="relative z-10 max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Panen Pagi Langsung dari Kebun
              </span>
              <h1 className="font-display text-2xl sm:text-4xl font-bold leading-tight">
                Sayur &amp; Buah Segar untuk Keluarga dan Dapur Bisnis F&amp;B
              </h1>
              <p className="text-sm sm:text-base text-cream/85 max-w-xl">
                Terhubung langsung dengan petani lokal terverifikasi di Lembang, Malang, Bogor, dan Ciwidey. Harga adil, kesegaran terjaga.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('Paket Hemat')}
                  className="px-4 py-2.5 rounded-xl bg-harvest hover:bg-harvest-dark text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
                >
                  Lihat Paket Hemat F&amp;B
                </button>
                {!user && (
                  <button
                    type="button"
                    onClick={() => setAuthOpen(true)}
                    className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-bold transition-colors"
                  >
                    Gabung Mitra Petani / Pembeli
                  </button>
                )}
              </div>
            </div>
            <div className="hidden md:block absolute -right-10 -bottom-10 w-64 h-64 rounded-full bg-white/10" />
            <div className="hidden md:block absolute right-14 top-6 w-28 h-28 rounded-full bg-harvest/30" />
          </section>

          {/* Category Filter Chips & Sort Bar */}
          <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-bold border transition-colors ${
                      active
                        ? 'bg-leaf text-white border-leaf shadow-sm'
                        : 'bg-cream-card text-stone-700 border-cream-border hover:border-leaf'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}

              {selectedSellerId && (
                <button
                  type="button"
                  onClick={() => setSelectedSellerId('')}
                  className="shrink-0 px-3 py-2 rounded-full text-xs font-bold bg-harvest-light text-harvest-dark border border-harvest/30"
                >
                  Reset Filter Toko ×
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                aria-label="Filter Mitra Petani"
                value={selectedSellerId}
                onChange={(e) => setSelectedSellerId(e.target.value)}
                className="rounded-xl border border-cream-border bg-cream-card px-3 py-2 text-xs font-semibold text-stone-700"
              >
                <option value="">Semua Mitra Petani</option>
                {stores.map((s) => (
                  <option key={s.id_penjual} value={s.id_penjual}>
                    {s.nama_toko_mitra}
                  </option>
                ))}
              </select>

              <select
                aria-label="Urutkan Produk"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-xl border border-cream-border bg-cream-card px-3 py-2 text-xs font-semibold text-stone-700"
              >
                <option value="newest">Terbaru</option>
                <option value="price_asc">Harga Terendah</option>
                <option value="price_desc">Harga Tertinggi</option>
                <option value="rating">Rating Tertinggi</option>
              </select>
            </div>
          </section>

          {/* Product Grid: 2 cols Mobile (<768px), 3 cols Tablet, 4-5 cols Desktop (>=1024px) */}
          {fetchError ? (
            <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-center space-y-2">
              <p className="text-sm font-bold text-red-700">{fetchError}</p>
              <button
                type="button"
                onClick={loadCatalog}
                className="px-4 py-2 rounded-xl bg-leaf text-white text-xs font-bold"
              >
                Coba Lagi
              </button>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {Array.from({ length: 10 }).map((_, i) => (
                <div
                  key={i}
                  className="h-72 rounded-2xl bg-cream-card border border-cream-border animate-pulse"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="p-10 rounded-3xl bg-cream-card border border-cream-border text-center space-y-2">
              <p className="font-bold text-stone-800">Produk tidak ditemukan</p>
              <p className="text-xs text-stone-500">
                Coba ubah kata kunci pencarian atau pilih kategori lain.
              </p>
            </div>
          ) : (
            <section
              aria-label="Katalog Produk Segar"
              className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4"
            >
              {products.map((product) => (
                <ProductCard
                  key={product.id_produk}
                  product={product}
                  userRole={user?.role}
                  onSelect={(p) => {
                    setOpenStoreDirectly(false);
                    setSelectedProduct(p);
                  }}
                  onAddToCart={(p) => handleAddToCart(p, 1)}
                  onManageProduct={() => setActiveTab('admin')}
                />
              ))}
            </section>
          )}
                  {/* Bagian Cara Belanja */}
          <section
            aria-labelledby="cara-belanja-heading"
            className="rounded-3xl bg-cream-card border border-cream-border p-6 sm:p-8 space-y-4 shadow-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-leaf">
                  Panduan Pembeli
                </span>
                <h2
                  id="cara-belanja-heading"
                  className="font-display text-xl sm:text-2xl font-bold text-stone-800"
                >
                  Cara Belanja di PasarSegar
                </h2>
              </div>
              <p className="text-xs text-stone-500">
                Panen segar langsung dari kebun mitra petani ke rumah Anda.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-2xl bg-cream border border-cream-border space-y-1.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-leaf-light text-leaf text-xs font-extrabold">
                  1
                </span>
                <h3 className="font-bold text-sm text-stone-800">Pilih Hasil Panen</h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Cari sayur, buah, atau paket hemat berdasarkan kategori, kata kunci, atau mitra kebun.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-cream border border-cream-border space-y-1.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-leaf-light text-leaf text-xs font-extrabold">
                  2
                </span>
                <h3 className="font-bold text-sm text-stone-800">Masukkan ke Keranjang</h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Atur jumlah pesanan lalu tinjau ringkasan belanja dan alamat pengiriman Anda.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-cream border border-cream-border space-y-1.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-leaf-light text-leaf text-xs font-extrabold">
                  3
                </span>
                <h3 className="font-bold text-sm text-stone-800">Selesaikan Pembayaran</h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Masuk ke akun Anda dan konfirmasi pesanan menggunakan saldo E-Wallet PasarSegar.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-cream border border-cream-border space-y-1.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-leaf-light text-leaf text-xs font-extrabold">
                  4
                </span>
                <h3 className="font-bold text-sm text-stone-800">Terima &amp; Beri Ulasan</h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Pantau status pengiriman di tab Pesanan, lalu berikan ulasan setelah panen tiba.
                </p>
              </div>
            </div>
          </section>
        </main>

                {/* Footer Beranda */}
        <footer className="bg-stone-900 text-stone-300 border-t border-stone-800 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
            <div className="space-y-1">
              <p className="font-display text-base font-bold text-white">PasarSegar</p>
              <p className="text-stone-400">
                Marketplace hasil panen segar langsung dari petani lokal tepercaya.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-stone-400">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Semua');
                  setSearchQuery('');
                  setSelectedSellerId('');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-white transition-colors"
              >
                Beranda
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('kategori')}
                className="hover:text-white transition-colors"
              >
                Kategori &amp; Kebun
              </button>
              <span>© {new Date().getFullYear()} PasarSegar</span>
            </div>
          </div>
        </footer>
        </>
      )}

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          initialStoreMode={openStoreDirectly}
          userRole={user?.role}
          onManageProduct={() => setActiveTab('admin')}
          onClose={() => {
            setSelectedProduct(null);
            setOpenStoreDirectly(false);
          }}
          onAddToCart={handleAddToCart}
          onBuyNow={() => setCartOpen(true)}
          onSelectStore={(sellerId) => {
            setSelectedSellerId(String(sellerId));
            setSelectedCategory('Semua');
            setActiveTab('beranda');
          }}
        />
      )}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onRequireAuth={() => setAuthOpen(true)}
        onOrderCreated={() => {
          setActiveTab('pesanan');
          loadCatalog();
          showToast('Pesanan berhasil dibuat! Pantau pengiriman Anda.');
        }}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <MarketplaceApp />
      </CartProvider>
    </AuthProvider>
  );
}
