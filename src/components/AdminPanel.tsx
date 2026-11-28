import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Box,
  Check,
  ExternalLink,
  Headset,
  Image as ImageIcon,
  KeyRound,
  Languages,
  LogOut,
  Moon,
  Plus,
  QrCode,
  ShieldAlert,
  Sun,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { BRAND_ASSETS, resolveImageUrl } from '../assets/brandAssets';
import { AppSettings, Language, OrderItem, ProductPlan, ThemeMode, UserProfile, WithdrawalItem } from '../types';
import { t } from '../i18n/translations';

interface AdminPanelProps {
  token: string | null;
  lang: Language;
  theme: ThemeMode;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onLogout: () => void;
  onSwitchToUserView: () => void;
  onSettingsUpdated: (settings: AppSettings) => void;
  onProductsUpdated: (products: ProductPlan[]) => void;
  showToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

type AdminTab = 'users' | 'popup' | 'products' | 'orders' | 'maintenance' | 'support' | 'payments';

export const AdminPanel: React.FC<AdminPanelProps> = ({
  token,
  lang,
  theme,
  onToggleLang,
  onToggleTheme,
  onLogout,
  onSwitchToUserView,
  onSettingsUpdated,
  onProductsUpdated,
  showToast,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [products, setProducts] = useState<ProductPlan[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [imgbbKeyInput, setImgbbKeyInput] = useState('');
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);

  const [prodForm, setProdForm] = useState({
    id: '',
    name: '',
    category: 'normal' as 'normal' | 'vip',
    price: 720,
    dailyIncome: 4354,
    days: 2,
    priceIncreaseAmount: 150,
    priceIncreaseDays: 3,
    limit: 10,
    image1: '',
    image2: '',
    image3: '',
    image4: '',
    description: '',
  });

  const authHeaders = useCallback(() => {
    const h: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'InvestAndEarn',
    };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }, [token]);

  const fetchOverview = useCallback(async () => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/admin/overview', {
        credentials: 'include',
        headers,
      });
      if (!res.ok) throw new Error('Unauthorized');
      const data = await res.json();
      setUsers(data.users || []);
      setProducts(data.products || []);
      setOrders(data.orders || []);
      setWithdrawals(data.withdrawals || []);
      setSettings(data.settings);
      if (data.settings?.imgbbApiKey) {
        setImgbbKeyInput(data.settings.imgbbApiKey);
      }
      if (data.settings) onSettingsUpdated(data.settings);
      if (data.products) onProductsUpdated(data.products);
    } catch {
      showToast('Failed to load admin overview', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, onSettingsUpdated, onProductsUpdated, showToast]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const adjustUser = async (userId: string, deltaBalance: number, deltaSpins: number) => {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/adjust`, {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(),
      body: JSON.stringify({ deltaBalance, deltaSpins }),
    });
    if (res.ok) {
      showToast('User updated', 'success');
      fetchOverview();
    }
  };

  const toggleBlock = async (userId: string, blocked: boolean) => {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/block`, {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(),
      body: JSON.stringify({ blocked }),
    });
    if (res.ok) {
      showToast(blocked ? 'User blocked' : 'User unblocked', 'info');
      fetchOverview();
    }
  };

  const handleUploadToImgbb = async (slot: 1 | 2 | 3 | 4, file: File) => {
    setUploadingSlot(slot);
    try {
      const base64: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new window.Image();
          img.onload = () => {
            const maxDim = 1280;
            let { width, height } = img;
            if (width > maxDim || height > maxDim) {
              const ratio = Math.min(maxDim / width, maxDim / height);
              width = Math.round(width * ratio);
              height = Math.round(height * ratio);
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(String(reader.result || ''));
              return;
            }
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.85));
          };
          img.onerror = () => resolve(String(reader.result || ''));
          img.src = String(reader.result || '');
        };
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/admin/upload-imgbb', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          apiKey: imgbbKeyInput.trim(),
          imageBase64: base64,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        showToast(data.error || 'ImgBB upload failed', 'error');
        return;
      }
      const key = `image${slot}` as 'image1' | 'image2' | 'image3' | 'image4';
      setProdForm((prev) => ({ ...prev, [key]: data.url }));
      showToast(`Image ${slot} uploaded to ImgBB!`, 'success');
    } catch {
      showToast('Failed to upload image to ImgBB', 'error');
    } finally {
      setUploadingSlot(null);
    }
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const images = [prodForm.image1, prodForm.image2, prodForm.image3, prodForm.image4]
      .map((s) => s.trim())
      .filter(Boolean);

    if (images.length === 0) {
      showToast('Add at least 1 ImgBB image URL (https://i.ibb.co/...)', 'error');
      return;
    }

    const res = await fetch('/api/admin/products', {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(),
      body: JSON.stringify({
        ...prodForm,
        image: images[0],
        images,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Failed to save product', 'error');
      return;
    }
    showToast('Product saved with ImgBB images!', 'success');
    setProdForm({
      id: '',
      name: '',
      category: 'normal',
      price: 500,
      dailyIncome: 300,
      days: 10,
      priceIncreaseAmount: 100,
      priceIncreaseDays: 3,
      limit: 10,
      image1: '',
      image2: '',
      image3: '',
      image4: '',
      description: '',
    });
    fetchOverview();
  };

  const triggerPriceHike = async (prod: ProductPlan) => {
    const hikeAmt = prod.priceIncreaseAmount > 0 ? prod.priceIncreaseAmount : 50;
    const res = await fetch(`/api/admin/products/${prod.id}/hike`, {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(),
      body: JSON.stringify({ amount: hikeAmt }),
    });
    if (res.ok) {
      const data = await res.json();
      showToast(
        `Price increased +₹${data.hikeAmt}! Credited ${data.holdersCredited} plan holder(s).`,
        'success'
      );
      fetchOverview();
    }
  };

  const deleteProduct = async (id: string) => {
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: authHeaders(),
    });
    if (res.ok) {
      showToast('Product deleted', 'info');
      fetchOverview();
    }
  };

  const handleOrderAction = async (orderId: string, action: 'approve' | 'reject') => {
    const res = await fetch(`/api/admin/orders/${orderId}/action`, {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(),
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      showToast(action === 'approve' ? 'Order approved & activated!' : 'Order rejected', 'success');
      fetchOverview();
    }
  };

  const handleWithdrawAction = async (id: string, action: 'approve' | 'reject') => {
    const res = await fetch(`/api/admin/withdrawals/${id}/action`, {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(),
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      showToast(action === 'approve' ? 'Marked as Paid' : 'Withdrawal rejected & refunded', 'success');
      fetchOverview();
    }
  };

  const saveSettings = async (patch: Partial<AppSettings>) => {
    if (!settings) return;
    const next = { ...settings, ...patch };
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      credentials: 'include',
      headers: authHeaders(),
      body: JSON.stringify(next),
    });
    if (res.ok) {
      const data = await res.json();
      setSettings((prev) => ({ ...(prev || data.settings), ...data.settings }));
      onSettingsUpdated(data.settings);
      showToast('Settings saved', 'success');
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'users', label: t(lang, 'tabUsers'), icon: <Users className="w-4 h-4" /> },
    { id: 'popup', label: t(lang, 'tabPopup'), icon: <Plus className="w-4 h-4" /> },
    { id: 'products', label: t(lang, 'tabProducts'), icon: <Box className="w-4 h-4" /> },
    { id: 'orders', label: t(lang, 'tabOrders'), icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'maintenance', label: t(lang, 'tabMaintenance'), icon: <ShieldAlert className="w-4 h-4" /> },
    { id: 'support', label: t(lang, 'tabSupport'), icon: <Headset className="w-4 h-4" /> },
    { id: 'payments', label: t(lang, 'tabPayments'), icon: <QrCode className="w-4 h-4" /> },
  ];

  if (loading || !settings) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f7f4f4] dark:bg-[#0d0c0e] text-sm text-slate-500">
        Loading Admin Panel...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4eaeb] dark:bg-[#09080b] text-slate-900 dark:text-slate-100 py-5 px-4">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Crimson Admin Header */}
        <div className="bg-gradient-to-r from-[#b80710] to-[#e51923] rounded-[22px] p-5 text-white flex flex-wrap items-center justify-between gap-4 shadow-lg">
          <div className="flex items-center gap-3.5">
            <img
              src={BRAND_ASSETS.brandLogo}
              alt="Admin"
              className="w-12 h-12 rounded-full object-cover border-2 border-white/80"
            />
            <div>
              <h1 className="text-lg font-extrabold">{t(lang, 'adminPanel')}</h1>
              <p className="text-xs text-white/85">
                {users.length} Users · {orders.filter((o) => o.status === 'Pending Verification').length} Pending Orders
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleLang}
              className="h-9 px-3 rounded-full bg-black/25 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'हिन्दी' : 'EN'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="w-9 h-9 rounded-full bg-black/25 flex items-center justify-center"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onSwitchToUserView}
              className="h-9 px-4 rounded-full bg-white text-[#d9141e] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <span>{t(lang, 'openUserView')}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-9 h-9 rounded-full bg-black/25 flex items-center justify-center"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === item.id
                  ? 'bg-[#d9141e] text-white'
                  : 'bg-white dark:bg-[#19161d] text-slate-700 dark:text-slate-300 border border-[#ead1d4] dark:border-slate-800'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* 1. User Management */}
        {activeTab === 'users' && (
          <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-5 border border-[#f5dfe2] dark:border-slate-800 overflow-x-auto">
            <h2 className="text-base font-bold mb-4">User Management</h2>
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 px-2">Name</th>
                  <th className="py-2.5 px-2">Email / ID</th>
                  <th className="py-2.5 px-2">Balance</th>
                  <th className="py-2.5 px-2">Spins</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u.phone}>
                    <td className="py-3 px-2 font-semibold">{u.name}</td>
                    <td className="py-3 px-2 font-mono tabular-nums">
                      {u.email || (u.phone.includes('@') ? u.phone : `+91 ${u.phone}`)}
                    </td>
                    <td className="py-3 px-2 font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                      ₹{u.balance}
                    </td>
                    <td className="py-3 px-2 font-mono tabular-nums">{u.freeSpinsLeft}</td>
                    <td className="py-3 px-2">
                      <span
                        className={`font-bold ${
                          u.blocked ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {u.blocked ? 'Blocked' : 'Active'}
                      </span>
                    </td>
                    <td className="py-3 px-2 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => adjustUser(u.phone, 500, 0)}
                        className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold"
                      >
                        +₹500
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustUser(u.phone, 0, 1)}
                        className="px-2.5 py-1 rounded-full bg-sky-600 text-white text-[11px] font-bold"
                      >
                        +1 Spin
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleBlock(u.phone, !u.blocked)}
                        className="px-2.5 py-1 rounded-full bg-[#d9141e] text-white text-[11px] font-bold"
                      >
                        {u.blocked ? 'Unblock' : 'Block'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 2. Startup Pop-up */}
        {activeTab === 'popup' && (
          <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-5 border border-[#f5dfe2] dark:border-slate-800 space-y-4">
            <h2 className="text-base font-bold">Startup Pop-up Configuration</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <label className="space-y-1">
                <span className="font-semibold">Show Pop-up</span>
                <select
                  value={String(settings.popup.enabled)}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      popup: { ...settings.popup, enabled: e.target.value === 'true' },
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                >
                  <option value="true">Enabled</option>
                  <option value="false">Disabled</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Title</span>
                <input
                  type="text"
                  value={settings.popup.title}
                  onChange={(e) =>
                    setSettings({ ...settings, popup: { ...settings.popup, title: e.target.value } })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Min Deposit (₹)</span>
                <input
                  type="number"
                  value={settings.popup.minDeposit}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      popup: { ...settings.popup, minDeposit: Number(e.target.value) },
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Min Withdraw (₹)</span>
                <input
                  type="number"
                  value={settings.popup.minWithdraw}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      popup: { ...settings.popup, minWithdraw: Number(e.target.value) },
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Level 1 (%)</span>
                <input
                  type="number"
                  value={settings.popup.level1}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      popup: { ...settings.popup, level1: Number(e.target.value) },
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Channel Link</span>
                <input
                  type="text"
                  value={settings.channelLink}
                  onChange={(e) => setSettings({ ...settings, channelLink: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => saveSettings(settings)}
              className="px-6 py-2.5 rounded-full bg-[#d9141e] text-white text-xs font-bold"
            >
              Save Pop-up Settings
            </button>
          </div>
        )}

        {/* 3. Products & Price Hike */}
        {activeTab === 'products' && (
          <div className="space-y-5">
            <form
              onSubmit={saveProduct}
              className="bg-white dark:bg-[#19161d] rounded-[22px] p-5 border border-[#f5dfe2] dark:border-slate-800 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold">
                  Add / Edit Product (4 ImgBB URLs & Price Increase)
                </h2>
                <a
                  href="https://imgbb.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 text-[11px] font-bold"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open ImgBB.com</span>
                </a>
              </div>

              {/* Optional ImgBB API Key for Direct Gallery Upload */}
              <div className="p-3 rounded-2xl bg-[#fdf5f6] dark:bg-[#231f29] border border-[#f2d9dc] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center gap-2.5 text-xs">
                <div className="flex items-center gap-2 shrink-0 font-bold text-[#d9141e] dark:text-[#ff5964]">
                  <KeyRound className="w-4 h-4" />
                  <span>ImgBB API Key (Optional for 1-click upload):</span>
                </div>
                <input
                  type="text"
                  value={imgbbKeyInput}
                  onChange={(e) => setImgbbKeyInput(e.target.value)}
                  placeholder="Paste ImgBB API Key (from api.imgbb.com) or paste i.ibb.co URLs below"
                  className="flex-1 h-9 px-3 rounded-xl bg-white dark:bg-[#19161d] border border-slate-200 dark:border-slate-700 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => saveSettings({ imgbbApiKey: imgbbKeyInput.trim() })}
                  className="h-9 px-4 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-[11px] shrink-0"
                >
                  Save Key
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <input
                  type="text"
                  required
                  placeholder="Product Name"
                  value={prodForm.name}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
                <select
                  value={prodForm.category}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, category: e.target.value === 'vip' ? 'vip' : 'normal' })
                  }
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                >
                  <option value="normal">Normal Plan</option>
                  <option value="vip">VIP Plan</option>
                </select>
                <input
                  type="number"
                  required
                  placeholder="Price (₹)"
                  value={prodForm.price}
                  onChange={(e) => setProdForm({ ...prodForm, price: Number(e.target.value) })}
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
                <input
                  type="number"
                  required
                  placeholder="Daily Income (₹)"
                  value={prodForm.dailyIncome}
                  onChange={(e) => setProdForm({ ...prodForm, dailyIncome: Number(e.target.value) })}
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
                <input
                  type="number"
                  required
                  placeholder="Days"
                  value={prodForm.days}
                  onChange={(e) => setProdForm({ ...prodForm, days: Number(e.target.value) })}
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
                <input
                  type="number"
                  placeholder="Price Hike Amount (₹)"
                  value={prodForm.priceIncreaseAmount}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, priceIncreaseAmount: Number(e.target.value) })
                  }
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
                <input
                  type="number"
                  placeholder="Hike In Days"
                  value={prodForm.priceIncreaseDays}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, priceIncreaseDays: Number(e.target.value) })
                  }
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
                <input
                  type="number"
                  placeholder="Buy Limit"
                  value={prodForm.limit}
                  onChange={(e) => setProdForm({ ...prodForm, limit: Number(e.target.value) })}
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />

                {([1, 2, 3, 4] as const).map((slot) => {
                  const key = `image${slot}` as 'image1' | 'image2' | 'image3' | 'image4';
                  const val = prodForm[key];
                  return (
                    <div key={slot} className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="url"
                          required={slot === 1}
                          placeholder={`ImgBB URL ${slot}${slot === 1 ? ' (Primary)' : ''} (https://i.ibb.co/...)`}
                          value={val}
                          onChange={(e) => setProdForm({ ...prodForm, [key]: e.target.value })}
                          className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                        />
                        <label
                          className="h-10 px-2.5 rounded-xl bg-[#fff0f1] dark:bg-[#3a161b] text-[#d9141e] dark:text-[#ff5964] border border-[#f5d0d5] dark:border-rose-900/50 flex items-center justify-center cursor-pointer shrink-0 font-bold"
                          title="Upload photo to ImgBB"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={uploadingSlot !== null}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleUploadToImgbb(slot, file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                      <div className="h-16 rounded-xl bg-slate-100 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center">
                        {uploadingSlot === slot ? (
                          <span className="text-[11px] font-bold text-[#d9141e]">Uploading...</span>
                        ) : val.trim() ? (
                          <img
                            src={resolveImageUrl(val)}
                            alt={`Preview ${slot}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] text-slate-400 inline-flex items-center gap-1">
                            <ImageIcon className="w-3.5 h-3.5" />
                            ImgBB Photo {slot}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}

                <textarea
                  rows={2}
                  placeholder="Product Description (shown on product details page)"
                  value={prodForm.description}
                  onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                  className="sm:col-span-2 lg:col-span-3 p-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-full bg-[#d9141e] text-white font-bold text-xs self-end"
                >
                  {prodForm.id ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </form>

            <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-5 border border-[#f5dfe2] dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2.5 px-2">Product</th>
                    <th className="py-2.5 px-2">Price</th>
                    <th className="py-2.5 px-2">Daily / Days</th>
                    <th className="py-2.5 px-2">Hike</th>
                    <th className="py-2.5 px-2">Views / Buys</th>
                    <th className="py-2.5 px-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-2 font-semibold">{p.name}</td>
                      <td className="py-3 px-2 font-mono tabular-nums font-bold">₹{p.price}</td>
                      <td className="py-3 px-2 font-mono tabular-nums">
                        ₹{p.dailyIncome} / {p.days}d
                      </td>
                      <td className="py-3 px-2 font-mono tabular-nums text-[#d9141e]">
                        +₹{p.priceIncreaseAmount} ({p.priceIncreaseDays}d)
                      </td>
                      <td className="py-3 px-2 font-mono tabular-nums">
                        {p.views} / {p.purchases}
                      </td>
                      <td className="py-3 px-2 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => triggerPriceHike(p)}
                          className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1"
                          title="Increase price & credit existing holders"
                        >
                          <TrendingUp className="w-3 h-3" />
                          <span>+₹{p.priceIncreaseAmount || 50} Hike</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const imgs = (p.images && p.images.length > 0 ? p.images : [p.image]).filter(
                              (u) => /^https?:\/\//i.test(u)
                            );
                            setProdForm({
                              id: p.id,
                              name: p.name,
                              category: p.category,
                              price: p.price,
                              dailyIncome: p.dailyIncome,
                              days: p.days,
                              priceIncreaseAmount: p.priceIncreaseAmount,
                              priceIncreaseDays: p.priceIncreaseDays,
                              limit: p.limit,
                              image1: imgs[0] || '',
                              image2: imgs[1] || '',
                              image3: imgs[2] || '',
                              image4: imgs[3] || '',
                              description: p.description || '',
                            });
                          }}
                          className="px-2.5 py-1 rounded-full bg-sky-600 text-white text-[11px] font-bold"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProduct(p.id)}
                          className="p-1.5 rounded-full bg-[#d9141e] text-white"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. Orders & Withdrawals */}
        {activeTab === 'orders' && (
          <div className="space-y-5">
            <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-5 border border-[#f5dfe2] dark:border-slate-800 overflow-x-auto">
              <h2 className="text-base font-bold mb-3">Orders & UTR Verification</h2>
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2.5 px-2">Account</th>
                    <th className="py-2.5 px-2">Item</th>
                    <th className="py-2.5 px-2">Amount</th>
                    <th className="py-2.5 px-2">Mode</th>
                    <th className="py-2.5 px-2">UTR / Hash</th>
                    <th className="py-2.5 px-2">Status</th>
                    <th className="py-2.5 px-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {orders.map((o) => (
                    <tr key={o.orderId}>
                      <td className="py-3 px-2 font-mono tabular-nums">
                        {o.userPhone.includes('@') ? o.userPhone : `+91 ${o.userPhone}`}
                      </td>
                      <td className="py-3 px-2">{o.productName}</td>
                      <td className="py-3 px-2 font-mono tabular-nums font-bold">₹{o.amount}</td>
                      <td className="py-3 px-2 uppercase font-bold">{o.payMode}</td>
                      <td className="py-3 px-2 font-mono text-xs">{o.utr}</td>
                      <td className="py-3 px-2 font-bold">{o.status}</td>
                      <td className="py-3 px-2">
                        {o.status === 'Pending Verification' && (
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOrderAction(o.orderId, 'approve')}
                              className="p-1.5 rounded-full bg-emerald-600 text-white"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOrderAction(o.orderId, 'reject')}
                              className="p-1.5 rounded-full bg-[#d9141e] text-white"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-5 border border-[#f5dfe2] dark:border-slate-800 overflow-x-auto">
              <h2 className="text-base font-bold mb-3">Withdrawal Requests</h2>
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2.5 px-2">Account</th>
                    <th className="py-2.5 px-2">Amount</th>
                    <th className="py-2.5 px-2">Destination</th>
                    <th className="py-2.5 px-2">Status</th>
                    <th className="py-2.5 px-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {withdrawals.map((w) => (
                    <tr key={w.id}>
                      <td className="py-3 px-2 font-mono tabular-nums">
                        {w.userPhone.includes('@') ? w.userPhone : `+91 ${w.userPhone}`}
                      </td>
                      <td className="py-3 px-2 font-mono tabular-nums font-bold">₹{w.amount}</td>
                      <td className="py-3 px-2 font-mono text-xs">{w.destination}</td>
                      <td className="py-3 px-2 font-bold">{w.status}</td>
                      <td className="py-3 px-2">
                        {w.status === 'Pending' && (
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleWithdrawAction(w.id, 'approve')}
                              className="px-3 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold"
                            >
                              Mark Paid
                            </button>
                            <button
                              type="button"
                              onClick={() => handleWithdrawAction(w.id, 'reject')}
                              className="px-3 py-1 rounded-full bg-[#d9141e] text-white text-[11px] font-bold"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. Maintenance */}
        {activeTab === 'maintenance' && (
          <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-5 border border-[#f5dfe2] dark:border-slate-800 space-y-4">
            <h2 className="text-base font-bold">Maintenance Mode</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="space-y-1">
                <span className="font-semibold">Status</span>
                <select
                  value={String(settings.maintenance)}
                  onChange={(e) => setSettings({ ...settings, maintenance: e.target.value === 'true' })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                >
                  <option value="false">Live (OFF)</option>
                  <option value="true">Maintenance (ON)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Message</span>
                <input
                  type="text"
                  value={settings.maintenanceMsg}
                  onChange={(e) => setSettings({ ...settings, maintenanceMsg: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => saveSettings(settings)}
              className="px-6 py-2.5 rounded-full bg-[#d9141e] text-white text-xs font-bold"
            >
              Update Maintenance
            </button>
          </div>
        )}

        {/* 6. Support */}
        {activeTab === 'support' && (
          <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-5 border border-[#f5dfe2] dark:border-slate-800 space-y-4">
            <div>
              <h2 className="text-base font-bold">Support & Channel Links</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Users see this Support button across Login, Home, Profile, and the floating chat pill.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="space-y-1">
                <span className="font-semibold">Support Contact URL (Telegram / WhatsApp / Web)</span>
                <input
                  type="url"
                  placeholder="https://t.me/your_support"
                  value={settings.supportLink}
                  onChange={(e) => setSettings({ ...settings, supportLink: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Official Channel URL</span>
                <input
                  type="url"
                  placeholder="https://t.me/your_channel"
                  value={settings.channelLink}
                  onChange={(e) => setSettings({ ...settings, channelLink: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                />
              </label>
            </div>
            <div>
              <button
                type="button"
                onClick={() => saveSettings(settings)}
                className="px-6 py-2.5 rounded-full bg-[#d9141e] text-white text-xs font-bold"
              >
                Save Support Links
              </button>
            </div>
          </div>
        )}

        {/* 7. Payment Modes (UPI & TON) */}
        {activeTab === 'payments' && (
          <div className="space-y-5">
            <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-5 border border-[#f5dfe2] dark:border-slate-800 space-y-4">
              <h2 className="text-base font-bold">UPI & TON Payment Gateway Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold">UPI Enabled</span>
                  <select
                    value={String(settings.upiEnabled)}
                    onChange={(e) =>
                      setSettings({ ...settings, upiEnabled: e.target.value === 'true' })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                  >
                    <option value="true">Enabled</option>
                    <option value="false">Disabled</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">UPI ID</span>
                  <input
                    type="text"
                    value={settings.upiId}
                    onChange={(e) => setSettings({ ...settings, upiId: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700 font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Merchant Name</span>
                  <input
                    type="text"
                    value={settings.merchantName}
                    onChange={(e) => setSettings({ ...settings, merchantName: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">TON Enabled</span>
                  <select
                    value={String(settings.tonEnabled)}
                    onChange={(e) =>
                      setSettings({ ...settings, tonEnabled: e.target.value === 'true' })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700"
                  >
                    <option value="true">Enabled</option>
                    <option value="false">Disabled</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">TON Wallet Address</span>
                  <input
                    type="text"
                    value={settings.tonAddress}
                    onChange={(e) => setSettings({ ...settings, tonAddress: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700 font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">1 TON Rate (₹)</span>
                  <input
                    type="number"
                    value={settings.tonRateInr}
                    onChange={(e) => setSettings({ ...settings, tonRateInr: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#231f29] border border-slate-200 dark:border-slate-700 font-mono"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => saveSettings(settings)}
                className="px-6 py-2.5 rounded-full bg-[#d9141e] text-white text-xs font-bold"
              >
                Save Payment Settings
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
