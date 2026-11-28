import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  Disc3,
  FileText,
  Headset,
  Home,
  Info,
  Languages,
  LogOut,
  Moon,
  Share2,
  Shield,
  Sun,
  TrendingUp,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AdminPanel } from './components/AdminPanel';
import { AuthView } from './components/AuthView';
import { PaymentPage } from './components/PaymentPage';
import { ProductDetailPage } from './components/ProductDetailPage';
import { ThreeSpinWheel } from './components/ThreeSpinWheel';
import { BRAND_ASSETS, resolveImageUrl } from './assets/brandAssets';
import { t } from './i18n/translations';
import {
  AppSettings,
  AppTab,
  CheckoutTarget,
  Language,
  OrderItem,
  ProductPlan,
  TeamStats,
  ThemeMode,
  UserPlanItem,
  UserProfile,
  UserRole,
  WithdrawalItem,
} from './types';

function maskPhone(phone: string) {
  if (!phone || phone.length < 7) return phone;
  return `${phone.slice(0, 3)}***${phone.slice(-4)}`;
}

function getNextIncomeCountdown() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const s = String(diffSec % 60).padStart(2, '0');
  return `${h} : ${m} : ${s}`;
}

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [theme, setTheme] = useState<ThemeMode>('light');

  const [authToken, setAuthToken] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole>('user');
  const [adminViewMode, setAdminViewMode] = useState<'admin' | 'user'>('admin');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [team, setTeam] = useState<TeamStats>({ level1: 0, level2: 0, level3: 0, total: 0 });
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [userPlans, setUserPlans] = useState<UserPlanItem[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);

  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [products, setProducts] = useState<ProductPlan[]>([]);
  const [wheelSegments, setWheelSegments] = useState<number[]>([5, 10, 15, 20, 25, 50, 10, 100]);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [planCategory, setPlanCategory] = useState<'normal' | 'vip'>('normal');
  const [incomeTimer, setIncomeTimer] = useState<string>(getNextIncomeCountdown);

  // Dedicated full-page views
  const [selectedProduct, setSelectedProduct] = useState<ProductPlan | null>(null);
  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(null);

  // Modals
  const [buyingWallet, setBuyingWallet] = useState(false);
  const [claimingPlanId, setClaimingPlanId] = useState<string | null>(null);
  const [showRechargeModal, setShowRechargeModal] = useState(false);
  const [rechargeAmt, setRechargeAmt] = useState('500');
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmt, setWithdrawAmt] = useState('');
  const [withdrawDest, setWithdrawDest] = useState('');
  const [showWelcomeInfo, setShowWelcomeInfo] = useState(false);
  const [showWithdrawHistoryModal, setShowWithdrawHistoryModal] = useState(false);

  // 3D Wheel state
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [wheelTargetIndex, setWheelTargetIndex] = useState<number | null>(null);
  const [spinTriggerId, setSpinTriggerId] = useState(0);
  const [pendingPrize, setPendingPrize] = useState<{ prize: number; user: UserProfile } | null>(null);

  // Toast
  const [toast, setToast] = useState<{ msg: string; type: 'info' | 'success' | 'error' } | null>(null);

  const initialInviteCode =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('ref') || '162353'
      : '162353';

  const showToast = useCallback((msg: string, type: 'info' | 'success' | 'error' = 'info') => {
    setToast({ msg, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    const id = setInterval(() => setIncomeTimer(getNextIncomeCountdown()), 1000);
    return () => clearInterval(id);
  }, []);

  // Sync theme class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const toggleLang = useCallback(() => setLang((l) => (l === 'en' ? 'hi' : 'en')), []);
  const toggleTheme = useCallback(
    () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light')),
    []
  );

  const authHeaders = useCallback(
    (tokenOverride?: string | null) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'InvestAndEarn',
      };
      const tk = tokenOverride ?? authToken;
      if (tk) headers['Authorization'] = `Bearer ${tk}`;
      return headers;
    },
    [authToken]
  );

  // Initial bootstrap + restore cookie session if present
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const bootRes = await fetch('/api/bootstrap');
        if (bootRes.ok && active) {
          const bootData = await bootRes.json();
          setSettings(bootData.settings);
          setProducts(bootData.products || []);
          if (Array.isArray(bootData.wheelSegments)) {
            setWheelSegments(bootData.wheelSegments);
          }
        }
      } catch {
        // Ignore network blip
      }

      try {
        const meRes = await fetch('/api/me', { credentials: 'include' });
        if (meRes.ok && active) {
          const meData = await meRes.json();
          if (meData.user) {
            setUser(meData.user);
            setRole(meData.role || 'user');
            setAdminViewMode(meData.role === 'admin' ? 'admin' : 'user');
            setOrders(meData.orders || []);
            setUserPlans(meData.plans || []);
            setWithdrawals(meData.withdrawals || []);
            if (meData.team) setTeam(meData.team);
          }
        }
      } catch {
        // Not signed in yet
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    const res = await fetch('/api/me', {
      credentials: 'include',
      headers: authHeaders(),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.user) setUser(data.user);
      setOrders(data.orders || []);
      setUserPlans(data.plans || []);
      setWithdrawals(data.withdrawals || []);
      if (data.team) setTeam(data.team);
    }
  }, [authHeaders]);

  const handleAuthSuccess = async (payload: {
    token: string;
    role: UserRole;
    user: UserProfile;
    team: TeamStats;
  }) => {
    setAuthToken(payload.token);
    setRole(payload.role);
    setAdminViewMode(payload.role === 'admin' ? 'admin' : 'user');
    setUser(payload.user);
    if (payload.team) setTeam(payload.team);
    setActiveTab('home');

    const res = await fetch('/api/me', {
      credentials: 'include',
      headers: { Authorization: `Bearer ${payload.token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
      setUserPlans(data.plans || []);
      setWithdrawals(data.withdrawals || []);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(),
    });
    setAuthToken(null);
    setUser(null);
    setRole('user');
    setUserPlans([]);
    setOrders([]);
    setWithdrawals([]);
    setCheckoutTarget(null);
    showToast(lang === 'hi' ? 'लॉगआउट सफल' : 'Logged out', 'info');
  };

  const handleOpenBuyPreview = async (plan: ProductPlan) => {
    setSelectedProduct(plan);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fetch(`/api/products/${plan.id}/view`, { method: 'POST' }).catch(() => {});
  };

  const handleBuyFromWallet = async (plan: ProductPlan) => {
    if (buyingWallet || !user) return;
    setBuyingWallet(true);
    try {
      const res = await fetch('/api/plans/buy-wallet', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({ productId: plan.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not complete purchase', 'error');
        return;
      }
      setUser(data.user);
      setSelectedProduct(null);
      await refreshProfile();
      setActiveTab('income');
      showToast(
        lang === 'hi' ? `${plan.name} वॉलेट से सक्रिय हो गया!` : `${plan.name} activated!`,
        'success'
      );
    } catch {
      showToast('Network error', 'error');
    } finally {
      setBuyingWallet(false);
    }
  };

  const handleClaimPlanProfit = async (planId: string) => {
    if (claimingPlanId) return;
    setClaimingPlanId(planId);
    try {
      const res = await fetch(`/api/plans/${planId}/claim`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not collect profit', 'error');
        return;
      }
      setUser(data.user);
      await refreshProfile();
      showToast(
        lang === 'hi'
          ? `₹${data.payout} आपके वॉलेट में जुड़ गए!`
          : `Collected ₹${data.payout} into your wallet!`,
        'success'
      );
    } catch {
      showToast('Network error', 'error');
    } finally {
      setClaimingPlanId(null);
    }
  };

  const handleProceedToPayment = (target: CheckoutTarget) => {
    setSelectedProduct(null);
    setShowRechargeModal(false);
    setCheckoutTarget(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitOrder = async ({ payMode, utr }: { payMode: 'upi' | 'ton'; utr: string }) => {
    if (!checkoutTarget) return;
    const res = await fetch('/api/orders', {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(),
      body: JSON.stringify({
        productId: checkoutTarget.productId,
        amount: checkoutTarget.amount,
        payMode,
        utr,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Order submission failed', 'error');
      return;
    }
    setCheckoutTarget(null);
    await refreshProfile();
    setActiveTab('income');
    showToast(
      lang === 'hi'
        ? `ऑर्डर सबमिट हो गया! (${data.order.orderId})`
        : `Order submitted for verification (${data.order.orderId})`,
      'success'
    );
  };

  const handleSpinWheel = async () => {
    if (wheelSpinning || !user) return;
    if (user.freeSpinsLeft <= 0 && user.balance < 20) {
      showToast(
        lang === 'hi'
          ? 'वॉलेट बैलेंस कम है। स्पिन करने के लिए ₹20 आवश्यक हैं।'
          : 'Insufficient balance. ₹20 required per spin after 3 free spins.',
        'error'
      );
      setShowRechargeModal(true);
      return;
    }
    setWheelSpinning(true);
    try {
      const res = await fetch('/api/wheel/spin', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        setWheelSpinning(false);
        showToast(data.error || 'Could not spin wheel', 'error');
        return;
      }
      setPendingPrize({ prize: data.prize, user: data.user });
      setWheelTargetIndex(data.segmentIndex);
      setSpinTriggerId((prev) => prev + 1);
    } catch {
      setWheelSpinning(false);
      showToast('Network error while spinning', 'error');
    }
  };

  const handleWheelSpinComplete = useCallback(() => {
    setWheelSpinning(false);
    if (pendingPrize) {
      setUser(pendingPrize.user);
      showToast(
        lang === 'hi'
          ? `बधाई हो! आपने ₹${pendingPrize.prize} जीते!`
          : `Congratulations! You won ₹${pendingPrize.prize}!`,
        'success'
      );
      setPendingPrize(null);
    }
  }, [pendingPrize, lang, showToast]);

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/withdraw', {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(),
      body: JSON.stringify({
        amount: Number(withdrawAmt),
        destination: withdrawDest.trim(),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Withdrawal failed', 'error');
      return;
    }
    setUser(data.user);
    setWithdrawAmt('');
    setWithdrawDest('');
    setShowWithdrawModal(false);
    await refreshProfile();
    showToast(
      lang === 'hi' ? 'निकासी अनुरोध सबमिट हो गया!' : 'Withdrawal request submitted!',
      'success'
    );
  };

  const copyInviteLink = async () => {
    if (!user) return;
    const url = `${window.location.origin}/?ref=${user.inviteCode}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(lang === 'hi' ? 'इनवाइट लिंक कॉपी हो गया!' : 'Invite link copied!', 'success');
    } catch {
      showToast(url, 'info');
    }
  };

  const copyText = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      showToast(t(lang, 'copied'), 'success');
    } catch {
      showToast(val, 'info');
    }
  };

  // Maintenance gate for non-admin users
  if (settings?.maintenance && role !== 'admin') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f4eaeb] dark:bg-[#09080b] px-6 text-center">
        <div className="w-full max-w-[400px] bg-white dark:bg-[#19161d] rounded-[26px] p-8 shadow-xl">
          <img
            src={BRAND_ASSETS.brandLogo}
            alt="Invest & Earn"
            className="w-20 h-20 rounded-full mx-auto mb-4 object-cover"
          />
          <h1 className="text-xl font-extrabold text-[#d9141e] dark:text-[#ff5964] mb-2">
            {t(lang, 'underMaintenance')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{settings.maintenanceMsg}</p>
        </div>
      </div>
    );
  }

  // Dedicated Full-Page Payment Checkout
  if (user && checkoutTarget && settings) {
    return (
      <>
        <PaymentPage
          target={checkoutTarget}
          settings={settings}
          lang={lang}
          theme={theme}
          onToggleLang={toggleLang}
          onToggleTheme={toggleTheme}
          onBack={() => setCheckoutTarget(null)}
          onSubmitOrder={handleSubmitOrder}
        />
        <ToastBanner toast={toast} />
      </>
    );
  }

  // Dedicated Full-Page Product Detail View
  if (user && selectedProduct && !checkoutTarget) {
    return (
      <>
        <ProductDetailPage
          product={selectedProduct}
          userBalance={user.balance}
          lang={lang}
          theme={theme}
          buyingWallet={buyingWallet}
          onToggleLang={toggleLang}
          onToggleTheme={toggleTheme}
          onBack={() => setSelectedProduct(null)}
          onBuyWallet={handleBuyFromWallet}
          onProceedToPayment={(plan) =>
            handleProceedToPayment({
              productId: plan.id,
              productName: plan.name,
              amount: plan.price,
              dailyIncome: plan.dailyIncome,
              days: plan.days,
            })
          }
        />
        <ToastBanner toast={toast} />
      </>
    );
  }

  // Unauthenticated -> Mobile-App Auth View
  if (!user) {
    return (
      <>
        <AuthView
          lang={lang}
          theme={theme}
          onToggleLang={toggleLang}
          onToggleTheme={toggleTheme}
          initialInviteCode={initialInviteCode}
          onSuccess={handleAuthSuccess}
          showToast={showToast}
        />
        <ToastBanner toast={toast} />
      </>
    );
  }

  // Authenticated Admin -> Admin Panel (works both via token or restored cookie)
  if (role === 'admin' && adminViewMode === 'admin') {
    return (
      <>
        <AdminPanel
          token={authToken}
          lang={lang}
          theme={theme}
          onToggleLang={toggleLang}
          onToggleTheme={toggleTheme}
          onLogout={handleLogout}
          onSwitchToUserView={() => setAdminViewMode('user')}
          onSettingsUpdated={setSettings}
          onProductsUpdated={setProducts}
          showToast={showToast}
        />
        <ToastBanner toast={toast} />
      </>
    );
  }

  const activeUserPlans = userPlans.filter((p) => p.status === 'Active');
  const totalInvested = userPlans.reduce((acc, p) => acc + p.purchasePrice, 0);
  const dailyIncomeTotal = activeUserPlans.reduce((acc, p) => acc + p.dailyIncome, 0);

  return (
    <div className="min-h-screen bg-[#f4eaeb] dark:bg-[#09080b] flex justify-center transition-colors duration-200">
      <ToastBanner toast={toast} />

      {/* Centered Native Mobile App Frame */}
      <div className="w-full max-w-[440px] min-h-screen bg-[#fdf5f6] dark:bg-[#110f14] text-slate-900 dark:text-slate-100 pb-24 shadow-2xl relative overflow-x-hidden">
        <AnimatePresence mode="wait">
          {/* ==================== 1. HOME TAB ==================== */}
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              {/* Hero App Banner */}
              <div className="relative h-56 overflow-hidden rounded-b-[28px] bg-[#b80710]">
                <img
                  src={BRAND_ASSETS.heroBanner}
                  alt="Invest & Earn"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/35" />

                {/* Top Floating Utility Controls */}
                <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <img
                      src={BRAND_ASSETS.brandLogo}
                      alt="Logo"
                      className="w-8 h-8 rounded-full object-cover border border-white/80"
                    />
                    <span className="text-xs font-extrabold text-white drop-shadow">
                      {t(lang, 'brandName')}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => setAdminViewMode('admin')}
                        className="h-8 px-2.5 rounded-full bg-white text-[#d9141e] text-[11px] font-extrabold inline-flex items-center gap-1 shadow"
                      >
                        <Shield className="w-3 h-3" />
                        <span>{t(lang, 'backToAdmin')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={toggleLang}
                      aria-label="Switch language"
                      className="h-8 px-2.5 rounded-full bg-black/45 text-white text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <Languages className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? 'हिं' : 'EN'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={toggleTheme}
                      aria-label="Toggle theme"
                      className="w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center"
                    >
                      {theme === 'light' ? (
                        <Moon className="w-3.5 h-3.5" />
                      ) : (
                        <Sun className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Banner Copy + Info Icon */}
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 text-white">
                  <div>
                    <p className="text-[11px] font-semibold text-amber-300">{t(lang, 'officialPartner')}</p>
                    <h1 className="text-xl font-extrabold leading-tight">{t(lang, 'heroTitle')}</h1>
                    <p className="text-xs text-white/85">{t(lang, 'heroSubtitle')}</p>
                  </div>
                  {settings?.popup.enabled && (
                    <button
                      type="button"
                      onClick={() => setShowWelcomeInfo(true)}
                      aria-label="Platform Rules"
                      className="w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center shrink-0"
                    >
                      <Info className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Actions Floating Strip */}
              <div className="px-4">
                <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-3.5 shadow-[0_6px_22px_rgba(217,20,30,0.06)] dark:shadow-none border border-[#f5dfe2] dark:border-slate-800 grid grid-cols-4 gap-2">
                  <HomeActionTile
                    icon={<Wallet className="w-5 h-5" />}
                    label={t(lang, 'recharge')}
                    color="from-[#e51923] to-[#b50912]"
                    onClick={() => setShowRechargeModal(true)}
                  />
                  <HomeActionTile
                    icon={<TrendingUp className="w-5 h-5" />}
                    label={t(lang, 'withdraw')}
                    color="from-[#ff4b55] to-[#d9141e]"
                    onClick={() => setShowWithdrawModal(true)}
                  />
                  <HomeActionTile
                    icon={<Share2 className="w-5 h-5" />}
                    label={t(lang, 'invite')}
                    color="from-[#a80710] to-[#6e0409]"
                    onClick={() => setActiveTab('team')}
                  />
                  <HomeActionTile
                    icon={<Info className="w-5 h-5" />}
                    label={t(lang, 'rules')}
                    color="from-[#f43f5e] to-[#d9141e]"
                    onClick={() => setShowWelcomeInfo(true)}
                  />
                </div>
              </div>

              {/* Normal Plan / Vip Plan Pill Tabs */}
              <div className="px-4">
                <div className="grid grid-cols-2 p-1.5 rounded-full bg-white dark:bg-[#19161d] border border-[#f2d9dc] dark:border-slate-800 shadow-sm">
                  <button
                    type="button"
                    onClick={() => setPlanCategory('normal')}
                    className={`h-10 rounded-full text-xs font-extrabold transition-all ${
                      planCategory === 'normal'
                        ? 'bg-gradient-to-r from-[#e51923] to-[#b50912] text-white shadow'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {t(lang, 'normalPlan')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanCategory('vip')}
                    className={`h-10 rounded-full text-xs font-extrabold transition-all ${
                      planCategory === 'vip'
                        ? 'bg-gradient-to-r from-[#e51923] to-[#b50912] text-white shadow'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {t(lang, 'vipPlan')}
                  </button>
                </div>
              </div>

              {/* Product Cards Stack (matching Reference Screenshot 4) */}
              <div className="px-4 space-y-4">
                {products
                  .filter((p) => p.category === planCategory)
                  .map((p) => {
                    const totalReturn = p.dailyIncome * p.days;
                    return (
                      <motion.div
                        key={p.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white dark:bg-[#19161d] rounded-[24px] p-4 shadow-[0_8px_24px_rgba(217,20,30,0.06)] dark:shadow-none border border-[#f5dfe2] dark:border-slate-800 space-y-3.5"
                      >
                        <h3 className="text-[15px] font-extrabold text-slate-900 dark:text-white leading-snug">
                          {p.name}
                        </h3>

                        <div className="flex gap-3.5 items-center">
                          {/* Product Image with Limit Badge Overlay */}
                          <div className="relative w-32 h-28 rounded-2xl overflow-hidden bg-rose-50 dark:bg-[#231f29] shrink-0">
                            <img
                              src={resolveImageUrl(p.image)}
                              alt={p.name}
                              onError={(e) => {
                                e.currentTarget.src = BRAND_ASSETS.planOffer;
                              }}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-bold font-mono tabular-nums">
                              {t(lang, 'limit')} 0/{p.limit}
                            </span>
                          </div>

                          {/* Red-dot Metric Rows */}
                          <div className="flex-1 space-y-1.5 text-xs">
                            <MetricDotRow
                              label={t(lang, 'price')}
                              value={`₹${p.price.toLocaleString('en-IN')}`}
                              highlight
                            />
                            <MetricDotRow
                              label={t(lang, 'daily')}
                              value={`₹${p.dailyIncome.toLocaleString('en-IN')}`}
                            />
                            <MetricDotRow
                              label={t(lang, 'total')}
                              value={`₹${totalReturn.toLocaleString('en-IN')}`}
                            />
                            <MetricDotRow
                              label={t(lang, 'endDay')}
                              value={`${p.days} ${t(lang, 'daysUnit')}`}
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenBuyPreview(p)}
                          className="w-full h-11 rounded-full bg-gradient-to-r from-[#e51923] to-[#b50912] text-white font-bold text-sm shadow-[0_5px_15px_rgba(217,20,30,0.28)] flex items-center justify-center gap-2.5 active:scale-[0.98] transition-transform"
                        >
                          <span>{t(lang, 'buyNow')}</span>
                          <span className="w-6 h-6 rounded-full bg-white/25 flex items-center justify-center">
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      </motion.div>
                    );
                  })}
              </div>
            </motion.div>
          )}

          {/* ==================== 2. INCOME / ORDERS TAB (Screenshot 1) ==================== */}
          {activeTab === 'income' && (
            <motion.div
              key="income"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              {/* Curved Crimson Header + Income Countdown */}
              <div className="bg-gradient-to-b from-[#b80710] to-[#e51923] text-white px-4 pt-5 pb-16 rounded-b-[32px] text-center relative">
                <h1 className="text-lg font-extrabold">{t(lang, 'myOrders')}</h1>
                <div className="mt-3 inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/15 border border-white/20 text-xs font-semibold">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{t(lang, 'incomeTime')}</span>
                  <span className="font-mono font-extrabold tracking-wider tabular-nums">
                    {incomeTimer}
                  </span>
                </div>
              </div>

              {/* Overlapping 3-Column Floating Summary Card */}
              <div className="px-4 -mt-11">
                <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-4 shadow-[0_8px_24px_rgba(217,20,30,0.08)] dark:shadow-none border border-[#f5dfe2] dark:border-slate-800 grid grid-cols-3 divide-x divide-[#f2d9dc] dark:divide-slate-800 text-center">
                  <div className="px-1 flex flex-col items-center">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#ff3b46] to-[#d9141e] text-white flex items-center justify-center mb-1.5 shadow">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <p className="text-sm font-extrabold font-mono tabular-nums">
                      ₹{totalInvested.toLocaleString('en-IN')}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {t(lang, 'totalInvested')}
                    </p>
                  </div>
                  <div className="px-1 flex flex-col items-center">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#e51923] to-[#b50912] text-white flex items-center justify-center mb-1.5 shadow">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <p className="text-sm font-extrabold font-mono tabular-nums">
                      ₹{dailyIncomeTotal.toLocaleString('en-IN')}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {t(lang, 'dailyIncome')}
                    </p>
                  </div>
                  <div className="px-1 flex flex-col items-center">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#b50912] to-[#7a0309] text-white flex items-center justify-center mb-1.5 shadow">
                      <Shield className="w-4 h-4" />
                    </div>
                    <p className="text-sm font-extrabold font-mono tabular-nums">
                      {activeUserPlans.length}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {t(lang, 'activePlans')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Active Plans (Price Appreciation + Collect Profit into Wallet) */}
              <div className="px-4 space-y-3">
                {userPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className="bg-white dark:bg-[#19161d] rounded-[22px] p-4 border border-[#f5dfe2] dark:border-slate-800 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-extrabold">{plan.productName}</h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t(lang, 'claimedDays')}:{' '}
                          <span className="font-mono font-bold">
                            {plan.daysClaimed}/{plan.days} {t(lang, 'daysUnit')}
                          </span>
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          plan.status === 'Active'
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {plan.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center bg-[#fdf5f6] dark:bg-[#231f29] rounded-2xl p-2.5 text-xs">
                      <div>
                        <p className="text-[10px] text-slate-500">{t(lang, 'price')}</p>
                        <p className="font-mono font-bold">₹{plan.purchasePrice}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">{t(lang, 'currentValue')}</p>
                        <p className="font-mono font-bold text-[#d9141e] dark:text-[#ff5964]">
                          ₹{plan.currentValue}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">{t(lang, 'daily')}</p>
                        <p className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          +₹{plan.dailyIncome}
                        </p>
                      </div>
                    </div>

                    {plan.status === 'Active' && (
                      <button
                        type="button"
                        disabled={claimingPlanId === plan.id}
                        onClick={() => handleClaimPlanProfit(plan.id)}
                        className="w-full h-10 rounded-full bg-gradient-to-r from-[#e51923] to-[#b50912] disabled:opacity-60 text-white text-xs font-extrabold shadow"
                      >
                        {claimingPlanId === plan.id
                          ? '...'
                          : `${t(lang, 'claimReturn')} (+₹${plan.dailyIncome})`}
                      </button>
                    )}
                  </div>
                ))}

                {/* Pending / Recent Orders */}
                {orders.map((o) => (
                  <div
                    key={o.orderId}
                    className="bg-white dark:bg-[#19161d] rounded-[20px] p-3.5 border border-[#f5dfe2] dark:border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs truncate">{o.productName}</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                        {o.payMode.toUpperCase()} · {o.utr}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono tabular-nums font-extrabold text-xs text-[#d9141e] dark:text-[#ff5964]">
                        ₹{o.amount.toLocaleString('en-IN')}
                      </p>
                      <p
                        className={`text-[10px] font-bold ${
                          o.status === 'Approved'
                            ? 'text-emerald-600'
                            : o.status === 'Rejected'
                            ? 'text-rose-600'
                            : 'text-amber-600'
                        }`}
                      >
                        {o.status}
                      </p>
                    </div>
                  </div>
                ))}

                {userPlans.length === 0 && orders.length === 0 && (
                  <div className="bg-white dark:bg-[#19161d] rounded-[24px] px-6 py-10 border border-[#f5dfe2] dark:border-slate-800 text-center space-y-3 shadow-sm">
                    <div className="w-16 h-16 rounded-full bg-[#fff0f1] dark:bg-[#3a161b] text-[#d9141e] dark:text-[#ff5964] flex items-center justify-center mx-auto">
                      <Shield className="w-7 h-7" />
                    </div>
                    <h3 className="text-base font-extrabold">{t(lang, 'noPlansYet')}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[260px] mx-auto">
                      {t(lang, 'noPlansSub')}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('home')}
                      className="h-11 px-7 rounded-full bg-gradient-to-r from-[#e51923] to-[#b50912] text-white text-xs font-extrabold inline-flex items-center gap-2 shadow"
                    >
                      <span>{t(lang, 'explorePlans')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ==================== 3. LUCKY SPIN 3D WHEEL TAB (Screenshot 2) ==================== */}
          {activeTab === 'wheel' && (
            <motion.div
              key="wheel"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              {/* Curved Crimson Backdrop with WebGL Three.js Spin Wheel (no backdrop-filter over WebGL) */}
              <div className="bg-gradient-to-b from-[#b80710] to-[#e51923] text-white pt-5 pb-12 px-3 rounded-b-[34px]">
                <h1 className="text-lg font-extrabold text-center mb-2">{t(lang, 'luckySpin')}</h1>
                <ThreeSpinWheel
                  segments={wheelSegments}
                  targetIndex={wheelTargetIndex}
                  spinTriggerId={spinTriggerId}
                  theme={theme}
                  onSpinComplete={handleWheelSpinComplete}
                />
              </div>

              {/* Overlapping Spin Action Card */}
              <div className="px-4 -mt-9">
                <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-4 shadow-[0_8px_24px_rgba(217,20,30,0.08)] dark:shadow-none border border-[#f5dfe2] dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#fff0f1] dark:bg-[#3a161b] text-[#d9141e] dark:text-[#ff5964] flex items-center justify-center font-extrabold text-lg">
                      ₹
                    </div>
                    <div>
                      <p className="text-xl font-extrabold font-mono tabular-nums leading-none">
                        {user.freeSpinsLeft}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {t(lang, 'freeSpinsLeft')}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSpinWheel}
                    disabled={wheelSpinning}
                    className="h-11 px-6 rounded-full bg-gradient-to-r from-[#e51923] to-[#b50912] disabled:opacity-60 text-white font-extrabold text-xs shadow-md active:scale-[0.97] transition-transform"
                  >
                    {wheelSpinning
                      ? t(lang, 'spinning')
                      : user.freeSpinsLeft > 0
                      ? `${t(lang, 'spinFreeBtn')} (${user.freeSpinsLeft})`
                      : t(lang, 'spinPaidBtn')}
                  </button>
                </div>
                <p className="text-center text-[11px] text-[#a8464c] dark:text-slate-400 font-semibold mt-2.5">
                  {t(lang, 'spinCostNote')} · {t(lang, 'availBalance')}: ₹{user.balance}
                </p>
              </div>

              {/* How It Works + Reward Segments */}
              <div className="px-4 space-y-3">
                <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-4 border border-[#f5dfe2] dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {t(lang, 'howItWorks')}
                  </h3>
                  <p>1. {t(lang, 'rule1')}</p>
                  <p>2. {t(lang, 'rule2')}</p>
                  <p>3. {t(lang, 'rule3')}</p>
                </div>

                <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-4 border border-[#f5dfe2] dark:border-slate-800">
                  <h3 className="text-sm font-extrabold mb-1">{t(lang, 'rewardSegments')}</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
                    {t(lang, 'rewardSegmentsSub')}
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {wheelSegments.map((amt, idx) => (
                      <div
                        key={idx}
                        className="py-2.5 rounded-xl bg-[#fdf5f6] dark:bg-[#231f29] border border-[#f2d9dc] dark:border-slate-700 text-center font-mono font-extrabold text-xs text-[#d9141e] dark:text-[#ff5964]"
                      >
                        ₹{amt}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== 4. TEAM TAB ==================== */}
          {activeTab === 'team' && (
            <motion.div
              key="team"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              <div className="bg-gradient-to-b from-[#b80710] to-[#e51923] text-white px-4 pt-6 pb-16 rounded-b-[32px] text-center">
                <p className="text-xs text-white/80">{t(lang, 'myTeam')}</p>
                <p className="text-4xl font-extrabold font-mono tabular-nums mt-1">{team.total}</p>
                <p className="text-xs text-white/85 mt-1">{t(lang, 'membersAcross')}</p>
              </div>

              <div className="px-4 -mt-10 space-y-4">
                <div className="bg-white dark:bg-[#19161d] rounded-[24px] p-5 shadow-[0_8px_24px_rgba(217,20,30,0.08)] dark:shadow-none border border-[#f5dfe2] dark:border-slate-800 space-y-4">
                  <button
                    type="button"
                    onClick={copyInviteLink}
                    className="w-full h-12 rounded-full bg-gradient-to-r from-[#e51923] to-[#b50912] text-white font-bold text-xs inline-flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-transform"
                  >
                    <Copy className="w-4 h-4" />
                    <span>
                      {t(lang, 'copyInviteLink')} ({user.inviteCode})
                    </span>
                  </button>

                  <div className="divide-y divide-[#f2d9dc] dark:divide-slate-800 text-sm">
                    <div className="py-3 flex justify-between items-center">
                      <span className="font-semibold">{t(lang, 'level1')}</span>
                      <span className="font-mono font-extrabold text-[#d9141e] dark:text-[#ff5964]">
                        {settings?.popup.level1 || 40}% ({team.level1})
                      </span>
                    </div>
                    <div className="py-3 flex justify-between items-center">
                      <span className="font-semibold">{t(lang, 'level2')}</span>
                      <span className="font-mono font-extrabold text-[#d9141e] dark:text-[#ff5964]">
                        {settings?.popup.level2 || 3}% ({team.level2})
                      </span>
                    </div>
                    <div className="py-3 flex justify-between items-center">
                      <span className="font-semibold">{t(lang, 'level3')}</span>
                      <span className="font-mono font-extrabold text-[#d9141e] dark:text-[#ff5964]">
                        {settings?.popup.level3 || 1}% ({team.level3})
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== 5. PROFILE TAB (Screenshots 3 & 7) ==================== */}
          {activeTab === 'profile' && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              {/* Curved Banner Header */}
              <div className="relative h-36 bg-gradient-to-b from-[#b80710] to-[#e51923] rounded-b-[32px] px-4 pt-4 text-white overflow-hidden">
                <img
                  src={BRAND_ASSETS.heroBanner}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover opacity-20"
                />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="w-16" />
                  <h1 className="text-base font-extrabold">{t(lang, 'profile')}</h1>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={toggleLang}
                      className="h-8 px-2.5 rounded-full bg-black/30 text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <Languages className="w-3 h-3" />
                      <span>{lang === 'en' ? 'हिं' : 'EN'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="w-8 h-8 rounded-full bg-black/30 flex items-center justify-center"
                    >
                      {theme === 'light' ? (
                        <Moon className="w-3.5 h-3.5" />
                      ) : (
                        <Sun className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Overlapping Profile Card */}
              <div className="px-4 -mt-16 relative z-20 space-y-4">
                <div className="bg-white dark:bg-[#19161d] rounded-[24px] p-5 shadow-[0_8px_24px_rgba(217,20,30,0.08)] dark:shadow-none border border-[#f5dfe2] dark:border-slate-800 space-y-4">
                  <div className="flex items-center gap-4">
                    <img
                      src={BRAND_ASSETS.brandLogo}
                      alt="Avatar"
                      className="w-16 h-16 rounded-full object-cover border-2 border-[#d9141e] shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <button
                        type="button"
                        onClick={() => copyText(user.email || user.phone)}
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#fdf5f6] dark:bg-[#231f29] text-sm font-mono font-extrabold text-slate-900 dark:text-white max-w-full"
                      >
                        <span className="truncate">{user.email || maskPhone(user.phone)}</span>
                        <Copy className="w-3.5 h-3.5 text-[#d9141e] shrink-0" />
                      </button>
                      <div>
                        <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-gradient-to-r from-[#e51923] to-[#b50912] text-white text-[11px] font-extrabold">
                          VIP{activeUserPlans.length > 0 ? 1 : 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 divide-x divide-[#f2d9dc] dark:divide-slate-800 pt-3 border-t border-[#f2d9dc] dark:border-slate-800 text-center">
                    <div>
                      <p className="text-base font-extrabold font-mono tabular-nums text-[#d9141e] dark:text-[#ff5964]">
                        ₹{user.balance.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {t(lang, 'availBalance')}
                      </p>
                    </div>
                    <div>
                      <p className="text-base font-extrabold font-mono tabular-nums">
                        ₹{user.rechargeBalance.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {t(lang, 'rechargeBalance')}
                      </p>
                    </div>
                    <div>
                      <p className="text-base font-extrabold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        ₹{user.totalIncome.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {t(lang, 'totalIncome')}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4-Icon Quick Grid */}
                <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-3.5 shadow-sm border border-[#f5dfe2] dark:border-slate-800 grid grid-cols-4 gap-2">
                  <HomeActionTile
                    icon={<Wallet className="w-5 h-5" />}
                    label={t(lang, 'recharge')}
                    color="from-[#e51923] to-[#b50912]"
                    onClick={() => setShowRechargeModal(true)}
                  />
                  <HomeActionTile
                    icon={<TrendingUp className="w-5 h-5" />}
                    label={t(lang, 'withdraw')}
                    color="from-[#ff4b55] to-[#d9141e]"
                    onClick={() => setShowWithdrawModal(true)}
                  />
                  <HomeActionTile
                    icon={<Info className="w-5 h-5" />}
                    label={t(lang, 'rules')}
                    color="from-[#a80710] to-[#6e0409]"
                    onClick={() => setShowWelcomeInfo(true)}
                  />
                  <HomeActionTile
                    icon={<Users className="w-5 h-5" />}
                    label={t(lang, 'team')}
                    color="from-[#f43f5e] to-[#d9141e]"
                    onClick={() => setActiveTab('team')}
                  />
                </div>

                {/* More Services Card (Screenshot 7) */}
                <div className="bg-white dark:bg-[#19161d] rounded-[22px] p-4 shadow-sm border border-[#f5dfe2] dark:border-slate-800">
                  <div className="mb-2">
                    <h3 className="text-sm font-extrabold">{t(lang, 'moreServices')}</h3>
                    <span className="inline-block w-8 h-0.5 bg-[#d9141e] rounded-full" />
                  </div>

                  <div className="divide-y divide-[#f2d9dc] dark:divide-slate-800">
                    <ServiceRow
                      icon={<FileText className="w-4 h-4" />}
                      label={t(lang, 'withdrawHistory')}
                      onClick={() => setShowWithdrawHistoryModal(true)}
                    />
                    <a
                      href={
                        settings?.supportLink && /^https?:\/\//i.test(settings.supportLink)
                          ? settings.supportLink
                          : 'https://t.me/support'
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3 flex items-center justify-between gap-3 text-left hover:opacity-80 transition-opacity"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Headset className="w-4 h-4" />
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold">{t(lang, 'support')}</span>
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </a>
                    {role === 'admin' && (
                      <ServiceRow
                        icon={<Shield className="w-4 h-4" />}
                        label={t(lang, 'adminPanel')}
                        onClick={() => setAdminViewMode('admin')}
                      />
                    )}
                    <ServiceRow
                      icon={<LogOut className="w-4 h-4" />}
                      label={t(lang, 'logout')}
                      onClick={handleLogout}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Native Mobile Bottom Navigation Bar */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[440px] z-40 h-16 bg-white/95 dark:bg-[#19161d]/95 border-t border-[#f2d9dc] dark:border-slate-800 grid grid-cols-5 items-center px-1 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
          <MobileTabBtn
            icon={<Home className="w-5 h-5" />}
            label={t(lang, 'home')}
            active={activeTab === 'home'}
            onClick={() => setActiveTab('home')}
          />
          <MobileTabBtn
            icon={<TrendingUp className="w-5 h-5" />}
            label={t(lang, 'income')}
            active={activeTab === 'income'}
            onClick={() => setActiveTab('income')}
          />
          <button
            type="button"
            onClick={() => setActiveTab('wheel')}
            className="flex flex-col items-center justify-center -mt-5"
          >
            <div
              className={`w-13 h-13 rounded-full flex items-center justify-center text-white shadow-lg border-4 border-white dark:border-[#19161d] transition-transform active:scale-95 ${
                activeTab === 'wheel'
                  ? 'bg-gradient-to-b from-[#e51923] to-[#90060d]'
                  : 'bg-gradient-to-b from-[#ff3b46] to-[#c90c16]'
              }`}
            >
              <Disc3 className="w-6 h-6" />
            </div>
            <span
              className={`text-[10px] font-bold mt-0.5 ${
                activeTab === 'wheel' ? 'text-[#d9141e] dark:text-[#ff5964]' : 'text-slate-500'
              }`}
            >
              {t(lang, 'wheel')}
            </span>
          </button>
          <MobileTabBtn
            icon={<Users className="w-5 h-5" />}
            label={t(lang, 'team')}
            active={activeTab === 'team'}
            onClick={() => setActiveTab('team')}
          />
          <MobileTabBtn
            icon={<User className="w-5 h-5" />}
            label={t(lang, 'profile')}
            active={activeTab === 'profile'}
            onClick={() => setActiveTab('profile')}
          />
        </nav>

        {/* ==================== MODALS ==================== */}

        {/* Recharge Modal */}
        <AnimatePresence>
          {showRechargeModal && (
            <ModalShell onClose={() => setShowRechargeModal(false)}>
              <h3 className="text-base font-extrabold mb-1">{t(lang, 'rechargeWallet')}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3.5">
                {t(lang, 'rechargeSubtitle')}
              </p>
              <div className="grid grid-cols-4 gap-2 mb-3">
                {['250', '500', '1000', '2000'].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setRechargeAmt(amt)}
                    className={`py-2 rounded-full text-xs font-mono font-bold border ${
                      rechargeAmt === amt
                        ? 'bg-[#d9141e] text-white border-[#d9141e]'
                        : 'bg-[#fdf5f6] dark:bg-[#231f29] border-[#f2d9dc] dark:border-slate-700'
                    }`}
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={settings?.popup.minDeposit || 250}
                value={rechargeAmt}
                onChange={(e) => setRechargeAmt(e.target.value)}
                placeholder={t(lang, 'enterAmount')}
                className="w-full h-11 px-4 rounded-full bg-[#fdf5f6] dark:bg-[#231f29] border border-[#f2d9dc] dark:border-slate-700 font-mono text-sm mb-3.5 focus:outline-none focus:ring-2 focus:ring-[#d9141e]"
              />
              <button
                type="button"
                onClick={() => {
                  const amt = Number(rechargeAmt);
                  const minDep = settings?.popup.minDeposit || 250;
                  if (!amt || amt < minDep) {
                    showToast(`Minimum deposit is ₹${minDep}`, 'error');
                    return;
                  }
                  handleProceedToPayment({
                    productId: 'wallet_recharge',
                    productName: t(lang, 'rechargeWallet'),
                    amount: amt,
                    dailyIncome: 0,
                    days: 0,
                  });
                }}
                className="w-full h-11 rounded-full bg-gradient-to-r from-[#e51923] to-[#b50912] text-white font-bold text-xs shadow"
              >
                {t(lang, 'continueToPay')}
              </button>
            </ModalShell>
          )}
        </AnimatePresence>

        {/* Withdraw Modal */}
        <AnimatePresence>
          {showWithdrawModal && (
            <ModalShell onClose={() => setShowWithdrawModal(false)}>
              <h3 className="text-base font-extrabold mb-1">{t(lang, 'withdrawFunds')}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3.5">
                {t(lang, 'availBalance')}: <strong className="font-mono">₹{user.balance}</strong> ·{' '}
                {t(lang, 'minWithdrawLabel')}: ₹{settings?.popup.minWithdraw || 120}
              </p>
              <form onSubmit={handleWithdrawSubmit} className="space-y-3">
                <input
                  type="number"
                  required
                  min={settings?.popup.minWithdraw || 120}
                  value={withdrawAmt}
                  onChange={(e) => setWithdrawAmt(e.target.value)}
                  placeholder={t(lang, 'enterWithdrawAmt')}
                  className="w-full h-11 px-4 rounded-full bg-[#fdf5f6] dark:bg-[#231f29] border border-[#f2d9dc] dark:border-slate-700 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#d9141e]"
                />
                <input
                  type="text"
                  required
                  value={withdrawDest}
                  onChange={(e) => setWithdrawDest(e.target.value)}
                  placeholder={t(lang, 'enterDestUpi')}
                  className="w-full h-11 px-4 rounded-full bg-[#fdf5f6] dark:bg-[#231f29] border border-[#f2d9dc] dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-[#d9141e]"
                />
                <button
                  type="submit"
                  className="w-full h-11 rounded-full bg-gradient-to-r from-[#e51923] to-[#b50912] text-white font-bold text-xs shadow"
                >
                  {t(lang, 'submitWithdraw')}
                </button>
              </form>
            </ModalShell>
          )}
        </AnimatePresence>

        {/* Withdrawal Details Modal */}
        <AnimatePresence>
          {showWithdrawHistoryModal && (
            <ModalShell onClose={() => setShowWithdrawHistoryModal(false)}>
              <h3 className="text-base font-extrabold mb-3">{t(lang, 'withdrawHistory')}</h3>
              {withdrawals.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">{t(lang, 'noWithdrawals')}</p>
              ) : (
                <div className="divide-y divide-[#f2d9dc] dark:divide-slate-800 text-xs">
                  {withdrawals.map((w) => (
                    <div key={w.id} className="py-2.5 flex justify-between items-center">
                      <div>
                        <p className="font-mono font-bold">₹{w.amount}</p>
                        <p className="text-slate-500 font-mono text-[11px]">{w.destination}</p>
                      </div>
                      <span
                        className={`font-bold ${
                          w.status === 'Paid'
                            ? 'text-emerald-600'
                            : w.status === 'Rejected'
                            ? 'text-rose-600'
                            : 'text-amber-600'
                        }`}
                      >
                        {w.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </ModalShell>
          )}
        </AnimatePresence>

        {/* Platform Rules / Welcome Sheet */}
        <AnimatePresence>
          {showWelcomeInfo && settings && (
            <ModalShell onClose={() => setShowWelcomeInfo(false)}>
              <div className="text-center space-y-3.5">
                <img
                  src={BRAND_ASSETS.brandLogo}
                  alt="Logo"
                  className="w-16 h-16 rounded-full mx-auto object-cover border-2 border-[#d9141e]"
                />
                <h3 className="text-base font-extrabold">
                  {settings.popup.title || t(lang, 'welcomeTitle')}
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-2xl bg-[#fdf5f6] dark:bg-[#231f29]">
                    <p className="text-[11px] text-slate-500">{t(lang, 'minDeposit')}</p>
                    <p className="text-sm font-extrabold font-mono text-[#d9141e] dark:text-[#ff5964]">
                      ₹{settings.popup.minDeposit}.00
                    </p>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#fdf5f6] dark:bg-[#231f29]">
                    <p className="text-[11px] text-slate-500">{t(lang, 'minWithdraw')}</p>
                    <p className="text-sm font-extrabold font-mono text-[#d9141e] dark:text-[#ff5964]">
                      ₹{settings.popup.minWithdraw}.00
                    </p>
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#fdf5f6] dark:bg-[#231f29]">
                  <p className="text-xs font-bold mb-1.5">{t(lang, 'inviteCommission')}</p>
                  <div className="grid grid-cols-3 gap-2 font-mono font-bold text-xs text-[#d9141e] dark:text-[#ff5964]">
                    <div>L1: {settings.popup.level1}%</div>
                    <div>L2: {settings.popup.level2}%</div>
                    <div>L3: {settings.popup.level3}%</div>
                  </div>
                </div>
                <div className="pt-1">
                  <a
                    href={settings.channelLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-10 rounded-full bg-[#d9141e] text-white font-bold text-xs inline-flex items-center justify-center"
                  >
                    {t(lang, 'joinChannel')}
                  </a>
                </div>
              </div>
            </ModalShell>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function HomeActionTile({
  icon,
  label,
  color,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  color: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center justify-center gap-1.5 py-1 active:scale-95 transition-transform"
    >
      <div
        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${color} text-white flex items-center justify-center shadow-md`}
      >
        {icon}
      </div>
      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
        {label}
      </span>
    </button>
  );
}

function MetricDotRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
        <span className="w-2.5 h-2.5 rounded-full bg-[#ff4b55]/30 flex items-center justify-center">
          <span className="w-1.5 h-1.5 rounded-full bg-[#d9141e]" />
        </span>
        <span>{label}</span>
      </div>
      <span
        className={`font-mono tabular-nums font-extrabold ${
          highlight ? 'text-[#d9141e] dark:text-[#ff5964]' : 'text-slate-900 dark:text-white'
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function ServiceRow({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full py-3 flex items-center justify-between gap-3 text-left hover:opacity-80 transition-opacity"
    >
      <div className="flex items-center gap-3">
        <span className="w-9 h-9 rounded-xl bg-[#fff0f1] dark:bg-[#3a161b] text-[#d9141e] dark:text-[#ff5964] flex items-center justify-center shrink-0">
          {icon}
        </span>
        <span className="text-xs font-bold">{label}</span>
      </div>
      <ChevronRight className="w-4 h-4 text-slate-400" />
    </button>
  );
}

function MobileTabBtn({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
        active ? 'text-[#d9141e] dark:text-[#ff5964]' : 'text-slate-400 dark:text-slate-500'
      }`}
    >
      {icon}
      <span className="text-[10px] font-bold whitespace-nowrap">{label}</span>
    </button>
  );
}

function ModalShell({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 10 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[390px] bg-white dark:bg-[#19161d] text-slate-900 dark:text-slate-100 rounded-[24px] p-5 border border-[#f5dfe2] dark:border-slate-800 max-h-[88vh] overflow-y-auto shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-slate-100 dark:bg-[#231f29] flex items-center justify-center text-slate-600 dark:text-slate-300"
        >
          <X className="w-4 h-4" />
        </button>
        {children}
      </motion.div>
    </motion.div>
  );
}

function ToastBanner({
  toast,
}: {
  toast: { msg: string; type: 'info' | 'success' | 'error' } | null;
}) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -24 }}
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-[100] px-4 py-2.5 rounded-full text-xs font-bold text-white shadow-xl flex items-center gap-2 max-w-[90vw] ${
            toast.type === 'success'
              ? 'bg-emerald-600'
              : toast.type === 'error'
              ? 'bg-[#d9141e]'
              : 'bg-slate-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast.msg}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
