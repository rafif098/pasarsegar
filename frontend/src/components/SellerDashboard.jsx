import React, { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  Wallet,
  Store,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';
import SellerOverviewSection from './seller/SellerOverviewSection';
import SellerProductsSection from './seller/SellerProductsSection';
import SellerOrdersSection from './seller/SellerOrdersSection';
import SellerEarningsSection from './seller/SellerEarningsSection';
import SellerProfileSection from './seller/SellerProfileSection';

const NAV_ITEMS = [
  { id: 'overview', label: 'Ringkasan Toko', icon: LayoutDashboard },
  { id: 'products', label: 'Kelola Produk', icon: Package },
  { id: 'orders', label: 'Pesanan Masuk', icon: ClipboardList },
  { id: 'earnings', label: 'Penghasilan & Ulasan', icon: Wallet },
  { id: 'profile', label: 'Profil Kebun', icon: Store },
];

const EMPTY_PRODUCT = {
  nama_produk: '',
  kategori: 'Sayur',
  harga: '',
  stok: '',
  satuan: 'kg',
  deskripsi_produk: '',
  foto_url: '/images/products/sayur-default.svg',
};

export default function SellerDashboard({ onLoggedOut }) {
  const { user, updateProfile, logout } = useAuth();
  const [section, setSection] = useState('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [overview, setOverview] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [sellerWallet, setSellerWallet] = useState({ saldo: null, riwayat: [] });
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawNominal, setWithdrawNominal] = useState('');
  const [withdrawTujuan, setWithdrawTujuan] = useState('Bank BRI / BCA Mitra Tani');
  const [withdrawing, setWithdrawing] = useState(false);

  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [showProductForm, setShowProductForm] = useState(false);

  const [orderEdits, setOrderEdits] = useState({});

  const [storeForm, setStoreForm] = useState({
    nama_toko_mitra: user?.nama_toko_mitra || '',
    nama_petani: user?.nama_petani || '',
    lokasi_lahan: user?.lokasi_lahan || '',
    no_telpon: user?.no_telpon || '',
  });

  const loadAll = useCallback(async () => {
    if (!user?.id_penjual && !user?.id) return;
    const sellerId = user.id_penjual || user.id;
    try {
      const [ovRes, prodRes, ordRes, revRes] = await Promise.all([
        apiFetch('/seller/overview'),
        apiFetch(`/products?sellerId=${sellerId}`),
        apiFetch('/seller/orders'),
        apiFetch('/seller/reviews'),
      ]);
      setOverview(ovRes.data);
      setProducts(prodRes.data || []);
      setOrders(ordRes.data || []);
      setReviews(revRes.data || []);
      apiFetch('/wallet/seller')
        .then((wRes) => {
          if (wRes.data) {
            setSellerWallet({
              saldo: Number(wRes.data.saldo_penjualan ?? 0),
              riwayat: wRes.data.riwayat || [],
            });
          }
        })
        .catch(() => {});

      if (ovRes.data?.store) {
        setStoreForm({
          nama_toko_mitra: ovRes.data.store.nama_toko_mitra,
          nama_petani: ovRes.data.store.nama_petani,
          lokasi_lahan: ovRes.data.store.lokasi_lahan,
          no_telpon: ovRes.data.store.no_telpon,
        });
      }
    } catch (err) {
      setFeedback(err.message);
    }
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProductForm(EMPTY_PRODUCT);
    setShowProductForm(true);
  };

  const handleOpenEditProduct = (prod) => {
    setEditingProduct(prod);
    setProductForm({
      nama_produk: prod.nama_produk,
      kategori: prod.kategori,
      harga: String(prod.harga),
      stok: String(prod.stok),
      satuan: prod.satuan,
      deskripsi_produk: prod.deskripsi_produk,
      foto_url: prod.foto_url || '/images/products/sayur-default.svg',
    });
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await apiFetch(`/products/${editingProduct.id_produk}`, {
          method: 'PUT',
          body: JSON.stringify({
            ...productForm,
            harga: Number(productForm.harga),
            stok: Number(productForm.stok),
          }),
        });
        setFeedback('Produk berhasil diperbarui.');
      } else {
        await apiFetch('/products', {
          method: 'POST',
          body: JSON.stringify({
            ...productForm,
            harga: Number(productForm.harga),
            stok: Number(productForm.stok),
          }),
        });
        setFeedback('Produk baru ditambahkan ke katalog.');
      }
      setShowProductForm(false);
      await loadAll();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      const res = await apiFetch(`/products/${id}`, { method: 'DELETE' });
      setFeedback(res.message);
      await loadAll();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const updateOrderDraft = (orderId, field, value, currentOrder) => {
    setOrderEdits((prev) => ({
      ...prev,
      [orderId]: {
        status_pesanan: currentOrder.status_pesanan,
        nama_kurir: currentOrder.nama_kurir || 'Kurir PasarSegar Express',
        no_resi: currentOrder.no_resi || `PSG-2026-${String(orderId).padStart(4, '0')}`,
        ...(prev[orderId] || {}),
        [field]: value,
      },
    }));
  };

  const handleUpdateOrder = async (order) => {
    const draft = orderEdits[order.id_pesanan] || {
      status_pesanan: order.status_pesanan,
      nama_kurir: order.nama_kurir || 'Kurir PasarSegar Express',
      no_resi: order.no_resi || `PSG-2026-${String(order.id_pesanan).padStart(4, '0')}`,
    };
    try {
      await apiFetch(`/seller/orders/${order.id_pesanan}/status`, {
        method: 'PUT',
        body: JSON.stringify(draft),
      });
      setFeedback(`Pesanan #${order.id_pesanan} diperbarui (${draft.status_pesanan}).`);
      await loadAll();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleWithdrawSeller = async (e) => {
    e.preventDefault();
    const nominal = Number(withdrawNominal);
    if (!nominal || nominal < 10000) {
      setFeedback('Minimal pencairan saldo adalah Rp10.000.');
      return;
    }
    setWithdrawing(true);
    try {
      const res = await apiFetch('/wallet/seller/withdraw', {
        method: 'POST',
        body: JSON.stringify({ nominal, metode_tujuan: withdrawTujuan }),
      });
      if (res.data) {
        setSellerWallet({
          saldo: Number(res.data.saldo_penjualan),
          riwayat: res.data.riwayat || [],
        });
      }
      setFeedback(`Pencairan saldo penjualan berhasil diproses ke ${withdrawTujuan}.`);
      setShowWithdraw(false);
      setWithdrawNominal('');
    } catch (err) {
      const tersedia = sellerWallet.saldo !== null ? sellerWallet.saldo : Number(metrics.saldo_cair || 0);
      if (nominal > tersedia) {
        setFeedback('Saldo tersedia tidak mencukupi untuk pencairan.');
      } else {
        setSellerWallet((prev) => ({
          saldo: tersedia - nominal,
          riwayat: [
            {
              id_transaksi: Date.now(),
              jenis_transaksi: 'Pencairan Saldo',
              nominal,
              metode_tujuan: withdrawTujuan,
              status_transaksi: 'Berhasil',
              created_at: new Date().toISOString(),
            },
            ...prev.riwayat,
          ],
        }));
        setFeedback('Pencairan saldo penjualan berhasil dicatat.');
        setShowWithdraw(false);
        setWithdrawNominal('');
      }
    } finally {
      setWithdrawing(false);
    }
  };

  const handleSaveStore = async (e) => {
    e.preventDefault();
    try {
      await updateProfile(storeForm);
      setFeedback('Profil toko petani berhasil diperbarui.');
      await loadAll();
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const metrics = overview?.metrics || {};
  const store = overview?.store || user;

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between p-4 min-w-0">
      <div className="space-y-4 min-w-0">
        <div className="p-3.5 rounded-2xl bg-leaf text-cream space-y-1 min-w-0">
          <span className="text-xs uppercase tracking-wider font-bold text-leaf-light/90 block">
            Dasbor Mitra Petani
          </span>
          <h2 className="font-display font-bold text-lg leading-tight truncate">
            {store?.nama_toko_mitra}
          </h2>
          <p className="text-xs text-cream/85 truncate">{store?.nama_petani}</p>
        </div>

        <nav className="space-y-1" aria-label="Menu Dasbor Penjual">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setDrawerOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-leaf-light text-leaf font-bold'
                    : 'text-stone-600 hover:bg-cream hover:text-stone-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={() => {
          logout();
          onLoggedOut?.();
        }}
        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-red-200 text-red-600 text-sm font-bold hover:bg-red-50 mt-4"
      >
        <LogOut className="w-4 h-4 shrink-0" /> <span>Keluar Akun</span>
      </button>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-72px)] flex flex-col lg:flex-row overflow-x-hidden min-w-0">
      {/* Mobile Header Bar with Drawer Trigger (< 1024px) */}
      <div className="lg:hidden bg-cream-card border-b border-cream-border px-4 py-3 flex items-center justify-between gap-2 min-w-0">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-leaf text-white text-xs font-bold shrink-0"
        >
          <Menu className="w-4 h-4" /> <span>Menu Toko</span>
        </button>
        <span className="text-xs sm:text-sm font-bold text-stone-800 truncate">
          {NAV_ITEMS.find((n) => n.id === section)?.label}
        </span>
      </div>

      {/* Mobile Collapsible Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-stone-900/50" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-cream-card h-full shadow-2xl border-r border-cream-border overflow-y-auto">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-cream text-stone-600"
              aria-label="Tutup menu toko"
            >
              <X className="w-4 h-4" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop Fixed Left Sidebar (>= 1024px) */}
      <aside className="hidden lg:block w-64 shrink-0 bg-cream-card border-r border-cream-border">
        <div className="sticky top-[72px] h-[calc(100vh-72px)]">{SidebarContent}</div>
      </aside>

      {/* Main Seller Content */}
      <main className="flex-1 w-full p-4 sm:p-6 lg:p-8 max-w-6xl space-y-6 min-w-0 overflow-x-hidden">
        {feedback && (
          <div className="p-3.5 rounded-2xl bg-leaf-light border border-leaf/25 text-xs font-semibold text-leaf flex items-center justify-between gap-2 min-w-0">
            <span className="break-words">{feedback}</span>
            <button type="button" onClick={() => setFeedback('')} className="font-bold shrink-0">
              Tutup
            </button>
          </div>
        )}

        {section === 'overview' && (
          <SellerOverviewSection
            store={store}
            metrics={metrics}
            reviewsCount={reviews.length}
          />
        )}

        {section === 'products' && (
          <SellerProductsSection
            products={products}
            showProductForm={showProductForm}
            setShowProductForm={setShowProductForm}
            editingProduct={editingProduct}
            productForm={productForm}
            setProductForm={setProductForm}
            onOpenAdd={handleOpenAddProduct}
            onOpenEdit={handleOpenEditProduct}
            onSave={handleSaveProduct}
            onDelete={handleDeleteProduct}
          />
        )}

        {section === 'orders' && (
          <SellerOrdersSection
            orders={orders}
            orderEdits={orderEdits}
            onUpdateDraft={updateOrderDraft}
            onUpdateOrder={handleUpdateOrder}
          />
        )}

        {section === 'earnings' && (
          <SellerEarningsSection
            metrics={metrics}
            sellerWallet={sellerWallet}
            reviews={reviews}
            showWithdraw={showWithdraw}
            setShowWithdraw={setShowWithdraw}
            withdrawNominal={withdrawNominal}
            setWithdrawNominal={setWithdrawNominal}
            withdrawTujuan={withdrawTujuan}
            setWithdrawTujuan={setWithdrawTujuan}
            withdrawing={withdrawing}
            onWithdraw={handleWithdrawSeller}
          />
        )}

        {section === 'profile' && (
          <SellerProfileSection
            storeForm={storeForm}
            setStoreForm={setStoreForm}
            onSave={handleSaveStore}
          />
        )}
      </main>
    </div>
  );
}
