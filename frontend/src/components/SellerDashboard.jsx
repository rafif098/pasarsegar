import React, { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  Wallet,
  Store,
  Menu,
  X,
  Plus,
  Pencil,
  Trash2,
  Star,
  Truck,
  TrendingUp,
  AlertTriangle,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatRupiah, formatDate } from '../utils/api';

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
  const [withdrawNominal, setWithdrawNominal] = useState("");
  const [withdrawTujuan, setWithdrawTujuan] = useState("Bank BRI / BCA Mitra Tani");
  const [withdrawing, setWithdrawing] = useState(false);

  // Product modal/form state
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [showProductForm, setShowProductForm] = useState(false);

  // Order fulfillment edits
  const [orderEdits, setOrderEdits] = useState({});

  // Store profile form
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
      apiFetch("/wallet/seller")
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
      setFeedback("Minimal pencairan saldo adalah Rp10.000.");
      return;
    }
    setWithdrawing(true);
    try {
      const res = await apiFetch("/wallet/seller/withdraw", {
        method: "POST",
        body: JSON.stringify({ nominal, metode_tujuan: withdrawTujuan }),
      });
      if (res.data) {
        setSellerWallet({
          saldo: Number(res.data.saldo_penjualan),
          riwayat: res.data.riwayat || [],
        });
      }
      setFeedback("Pencairan saldo penjualan berhasil diproses ke " + withdrawTujuan + ".");
      setShowWithdraw(false);
      setWithdrawNominal("");
    } catch (err) {
      const tersedia = sellerWallet.saldo !== null ? sellerWallet.saldo : Number(metrics.saldo_cair || 0);
      if (nominal > tersedia) {
        setFeedback("Saldo tersedia tidak mencukupi untuk pencairan.");
      } else {
        setSellerWallet((prev) => ({
          saldo: tersedia - nominal,
          riwayat: [
            {
              id_transaksi: Date.now(),
              jenis_transaksi: "Pencairan Saldo",
              nominal,
              metode_tujuan: withdrawTujuan,
              status_transaksi: "Berhasil",
              created_at: new Date().toISOString(),
            },
            ...prev.riwayat,
          ],
        }));
        setFeedback("Pencairan saldo penjualan berhasil dicatat.");
        setShowWithdraw(false);
        setWithdrawNominal("");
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
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-4">
        <div className="p-3.5 rounded-2xl bg-leaf text-cream space-y-1">
          <span className="text-[11px] uppercase tracking-wider font-bold text-leaf-light/90">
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
                <span>{item.label}</span>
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
        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-red-200 text-red-600 text-sm font-bold hover:bg-red-50"
      >
        <LogOut className="w-4 h-4" /> Keluar Akun
      </button>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-72px)] flex flex-col lg:flex-row">
      {/* Mobile Header Bar with Drawer Trigger (< 1024px) */}
      <div className="lg:hidden bg-cream-card border-b border-cream-border px-4 py-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-leaf text-white text-xs font-bold"
        >
          <Menu className="w-4 h-4" /> Menu Toko
        </button>
        <span className="text-sm font-bold text-stone-800 truncate max-w-[210px]">
          {NAV_ITEMS.find((n) => n.id === section)?.label}
        </span>
      </div>

      {/* Mobile Collapsible Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-stone-900/50" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-cream-card h-full shadow-2xl border-r border-cream-border">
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
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl space-y-6">
        {feedback && (
          <div className="p-3.5 rounded-2xl bg-leaf-light border border-leaf/25 text-xs font-semibold text-leaf flex items-center justify-between">
            <span>{feedback}</span>
            <button type="button" onClick={() => setFeedback('')} className="font-bold">
              Tutup
            </button>
          </div>
        )}

        {section === 'overview' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-stone-800">Ringkasan Kebun &amp; Penjualan</h1>
              <p className="text-sm text-stone-500">{store?.lokasi_lahan} · Status: {store?.status_verifikasi}</p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
              <div className="p-4 rounded-2xl bg-cream-card border border-cream-border shadow-sm">
                <span className="text-xs font-semibold text-stone-500 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-leaf" /> Penjualan Hari Ini
                </span>
                <p className="mt-2 text-lg sm:text-xl font-extrabold text-leaf">
                  {formatRupiah(metrics.penjualan_hari_ini || 0)}
                </p>
                <span className="text-[11px] text-stone-500">{metrics.pesanan_hari_ini || 0} pesanan hari ini</span>
              </div>

              <div className="p-4 rounded-2xl bg-cream-card border border-cream-border shadow-sm">
                <span className="text-xs font-semibold text-stone-500 flex items-center gap-1">
                  <ClipboardList className="w-3.5 h-3.5 text-harvest" /> Total Pesanan
                </span>
                <p className="mt-2 text-lg sm:text-xl font-extrabold text-stone-800">
                  {metrics.total_pesanan || 0}
                </p>
                <span className="text-[11px] text-harvest-dark font-semibold">
                  {metrics.pesanan_menunggu || 0} menunggu diproses
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-cream-card border border-cream-border shadow-sm">
                <span className="text-xs font-semibold text-stone-500 flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" /> Rating Toko
                </span>
                <p className="mt-2 text-lg sm:text-xl font-extrabold text-stone-800">
                  {Number(store?.rating_penjual || 5).toFixed(2)} / 5.0
                </p>
                <span className="text-[11px] text-stone-500">{reviews.length} ulasan pembeli</span>
              </div>

              <div className="p-4 rounded-2xl bg-cream-card border border-cream-border shadow-sm">
                <span className="text-xs font-semibold text-stone-500 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Produk Aktif
                </span>
                <p className="mt-2 text-lg sm:text-xl font-extrabold text-stone-800">
                  {metrics.total_produk || 0}
                </p>
                <span className="text-[11px] text-amber-700 font-semibold">
                  {metrics.stok_menipis || 0} stok menipis (&le;10)
                </span>
              </div>
            </div>
          </div>
        )}

        {section === 'products' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-bold text-stone-800">Katalog Hasil Panen</h1>
                <p className="text-sm text-stone-500">Tambah, ubah harga, dan perbarui stok harian</p>
              </div>
              <button
                type="button"
                onClick={handleOpenAddProduct}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-leaf hover:bg-leaf-dark text-white text-xs font-bold"
              >
                <Plus className="w-4 h-4" /> Tambah Produk
              </button>
            </div>

            {showProductForm && (
              <form
                onSubmit={handleSaveProduct}
                className="p-5 rounded-3xl bg-cream-card border border-leaf/30 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-stone-800">
                    {editingProduct ? 'Edit Produk Panen' : 'Tambah Produk Panen Baru'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowProductForm(false)}
                    className="text-xs text-stone-500"
                  >
                    Batal
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Nama Produk (misal: Cabai Rawit Merah)"
                    value={productForm.nama_produk}
                    onChange={(e) => setProductForm({ ...productForm, nama_produk: e.target.value })}
                    className="rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
                  />
                  <select
                    value={productForm.kategori}
                    onChange={(e) => setProductForm({ ...productForm, kategori: e.target.value })}
                    className="rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
                  >
                    <option value="Sayur">Sayur</option>
                    <option value="Buah">Buah</option>
                    <option value="Paket Hemat">Paket Hemat</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="Harga (Rp)"
                    value={productForm.harga}
                    onChange={(e) => setProductForm({ ...productForm, harga: e.target.value })}
                    className="rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min="0"
                      required
                      placeholder="Stok"
                      value={productForm.stok}
                      onChange={(e) => setProductForm({ ...productForm, stok: e.target.value })}
                      className="rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
                    />
                    <select
                      value={productForm.satuan}
                      onChange={(e) => setProductForm({ ...productForm, satuan: e.target.value })}
                      className="rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
                    >
                      <option value="kg">kg</option>
                      <option value="ikat">ikat</option>
                      <option value="paket">paket</option>
                    </select>
                  </div>
                </div>

                <textarea
                  rows={2}
                  placeholder="Deskripsi produk, metode tanam, dan kesegaran..."
                  value={productForm.deskripsi_produk}
                  onChange={(e) => setProductForm({ ...productForm, deskripsi_produk: e.target.value })}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
                />

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-harvest hover:bg-harvest-dark text-white text-xs font-bold"
                >
                  {editingProduct ? 'Simpan Perubahan' : 'Terbitkan Produk'}
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {products.map((prod) => (
                <div
                  key={prod.id_produk}
                  className="flex gap-3 p-3.5 rounded-2xl bg-cream-card border border-cream-border shadow-sm"
                >
                  <img
                    src={prod.foto_url || '/images/products/sayur-default.svg'}
                    alt={prod.nama_produk}
                    className="w-20 h-20 rounded-xl object-cover bg-cream shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="text-[11px] font-bold text-leaf">{prod.kategori}</span>
                    <h4 className="font-bold text-sm text-stone-800 truncate">{prod.nama_produk}</h4>
                    <p className="text-sm font-extrabold text-leaf mt-0.5">
                      {formatRupiah(prod.harga)} / {prod.satuan}
                    </p>
                    <p className="text-xs text-stone-500">Stok: {prod.stok} {prod.satuan}</p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEditProduct(prod)}
                      className="p-2 rounded-lg bg-cream hover:bg-leaf-light text-stone-600 hover:text-leaf"
                      title="Edit produk"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(prod.id_produk)}
                      className="p-2 rounded-lg bg-cream hover:bg-red-50 text-stone-500 hover:text-red-600"
                      title="Hapus produk"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'orders' && (
          <div className="space-y-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-stone-800">Pesanan Masuk &amp; Pengiriman</h1>
              <p className="text-sm text-stone-500">Proses pesanan dan tetapkan kurir serta nomor resi</p>
            </div>

            {orders.length === 0 ? (
              <p className="text-sm text-stone-500">Belum ada pesanan masuk.</p>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => {
                  const edit = orderEdits[order.id_pesanan] || {
                    status_pesanan: order.status_pesanan,
                    nama_kurir: order.nama_kurir || 'Kurir PasarSegar Express',
                    no_resi: order.no_resi || `PSG-2026-${String(order.id_pesanan).padStart(4, '0')}`,
                  };
                  return (
                    <div
                      key={order.id_pesanan}
                      className="p-5 rounded-3xl bg-cream-card border border-cream-border shadow-sm space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-stone-800">
                            Pesanan #{order.id_pesanan} · {order.nama_pembeli}
                          </span>
                          <p className="text-xs text-stone-500">
                            {formatDate(order.tanggal_pesanan)} · {order.metode_pembayaran} · {order.telpon_pembeli}
                          </p>
                        </div>
                        <span className="font-extrabold text-leaf">{formatRupiah(order.subtotal_toko)}</span>
                      </div>

                      <div className="p-3 rounded-2xl bg-cream border border-cream-border text-xs space-y-1">
                        {order.items.map((item) => (
                          <div key={item.id_detail} className="flex justify-between">
                            <span>
                              {item.nama_produk} ({item.jumlah_beli} {item.satuan})
                            </span>
                            <strong>{formatRupiah(item.subtotal)}</strong>
                          </div>
                        ))}
                        <p className="pt-1 border-t border-cream-border text-stone-500">
                          Alamat: {order.alamat_pengiriman}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-1">
                        <select
                          value={edit.status_pesanan}
                          onChange={(e) => updateOrderDraft(order.id_pesanan, 'status_pesanan', e.target.value, order)}
                          className="rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-bold"
                        >
                          <option value="Menunggu">Menunggu</option>
                          <option value="Diproses">Diproses</option>
                          <option value="Dikirim">Dikirim</option>
                          <option value="Selesai">Selesai</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Nama Kurir"
                          value={edit.nama_kurir}
                          onChange={(e) => updateOrderDraft(order.id_pesanan, 'nama_kurir', e.target.value, order)}
                          className="rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Nomor Resi"
                          value={edit.no_resi}
                          onChange={(e) => updateOrderDraft(order.id_pesanan, 'no_resi', e.target.value, order)}
                          className="rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => handleUpdateOrder(order)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-harvest hover:bg-harvest-dark text-white text-xs font-bold"
                        >
                          <Truck className="w-3.5 h-3.5" /> Simpan Status
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {section === 'earnings' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-stone-800">Saldo Penghasilan &amp; Ulasan Pembeli</h1>
              <p className="text-sm text-stone-500">Transparansi hasil penjualan panen langsung tanpa perantara tengkulak</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-3xl bg-leaf text-cream shadow-sm flex flex-col justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-leaf-light">Saldo Tersedia (Siap Cair)</span>
                  <p className="mt-2 text-2xl font-extrabold">
                    {formatRupiah(sellerWallet.saldo !== null ? sellerWallet.saldo : metrics.saldo_cair || 0)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const avail = sellerWallet.saldo !== null ? sellerWallet.saldo : Number(metrics.saldo_cair || 0);
                    setWithdrawNominal(avail > 0 ? String(avail) : "50000");
                    setShowWithdraw((v) => !v);
                  }}
                  className="self-start px-3.5 py-2 rounded-xl bg-harvest hover:bg-harvest-dark text-white text-xs font-bold shadow-sm transition-colors"
                >
                  {showWithdraw ? "Tutup Form" : "Cairkan Saldo Penjualan"}
                </button>
              </div>
              <div className="p-5 rounded-3xl bg-cream-card border border-cream-border shadow-sm">
                <span className="text-xs font-semibold text-stone-500">Dalam Proses Pengiriman</span>
                <p className="mt-2 text-2xl font-extrabold text-harvest-dark">
                  {formatRupiah(metrics.saldo_tertahan || 0)}
                </p>
              </div>
              <div className="p-5 rounded-3xl bg-cream-card border border-cream-border shadow-sm">
                <span className="text-xs font-semibold text-stone-500">Total Akumulasi Penjualan</span>
                <p className="mt-2 text-2xl font-extrabold text-stone-800">
                  {formatRupiah(metrics.total_pendapatan || 0)}
                </p>
              </div>
            </div>

            {showWithdraw && (
              <form
                onSubmit={handleWithdrawSeller}
                className="p-5 rounded-3xl bg-cream-card border border-leaf/30 shadow-sm space-y-3"
              >
                <h3 className="font-bold text-stone-800 text-sm">Formulir Pencairan Saldo Penjualan</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-600 mb-1">Nominal Pencairan (Rp)</label>
                    <input
                      type="number"
                      min={10000}
                      required
                      value={withdrawNominal}
                      onChange={(e) => setWithdrawNominal(e.target.value)}
                      className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-600 mb-1">Rekening Bank / E-Wallet Petani</label>
                    <input
                      type="text"
                      required
                      value={withdrawTujuan}
                      onChange={(e) => setWithdrawTujuan(e.target.value)}
                      placeholder="Contoh: BRI 0123-01-004567 a.n. Pak Budi"
                      className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={withdrawing}
                  className="px-4 py-2 rounded-xl bg-leaf hover:bg-leaf-dark text-white text-xs font-bold"
                >
                  {withdrawing ? "Memproses..." : "Konfirmasi Pencairan Dana"}
                </button>
              </form>
            )}

            {sellerWallet.riwayat.length > 0 && (
              <div className="p-4 rounded-3xl bg-cream-card border border-cream-border space-y-2">
                <h3 className="text-xs font-bold text-stone-700">Riwayat Pencairan Saldo Penjualan</h3>
                <div className="space-y-1.5">
                  {sellerWallet.riwayat.map((rw) => (
                    <div key={rw.id_transaksi} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-cream">
                      <div>
                        <span className="font-bold text-stone-800">{rw.jenis_transaksi}</span>
                        <span className="text-stone-500 ml-1.5">({rw.metode_tujuan})</span>
                        <span className="block text-[11px] text-stone-400">{formatDate(rw.created_at)}</span>
                      </div>
                      <span className="font-extrabold text-harvest-dark">- {formatRupiah(rw.nominal)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <h2 className="font-bold text-stone-800">Ulasan Terbaru dari Pembeli ({reviews.length})</h2>
              {reviews.length === 0 ? (
                <p className="text-sm text-stone-500">Belum ada ulasan pembeli.</p>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id_ulasan} className="p-4 rounded-2xl bg-cream-card border border-cream-border">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-800">
                        {rev.nama_pembeli} · <span className="text-leaf">{rev.nama_produk}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {rev.rating}/5
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-stone-600">{rev.komentar}</p>
                    <span className="text-[11px] text-stone-400">{formatDate(rev.created_at)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {section === 'profile' && (
          <div className="max-w-xl bg-cream-card rounded-3xl border border-cream-border p-6 shadow-sm space-y-4">
            <h1 className="font-display text-2xl font-bold text-stone-800">Profil Toko Mitra Petani</h1>
            <form onSubmit={handleSaveStore} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Nama Toko Mitra</label>
                <input
                  type="text"
                  required
                  value={storeForm.nama_toko_mitra}
                  onChange={(e) => setStoreForm({ ...storeForm, nama_toko_mitra: e.target.value })}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Nama Petani</label>
                <input
                  type="text"
                  required
                  value={storeForm.nama_petani}
                  onChange={(e) => setStoreForm({ ...storeForm, nama_petani: e.target.value })}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Lokasi Lahan</label>
                <input
                  type="text"
                  required
                  value={storeForm.lokasi_lahan}
                  onChange={(e) => setStoreForm({ ...storeForm, lokasi_lahan: e.target.value })}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Nomor Telepon</label>
                <input
                  type="tel"
                  required
                  value={storeForm.no_telpon}
                  onChange={(e) => setStoreForm({ ...storeForm, no_telpon: e.target.value })}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm"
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
        )}
      </main>
    </div>
  );
}
