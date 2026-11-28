import React, { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Languages,
  Lock,
  Mail,
  Moon,
  Sun,
  User,
  UserPlus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Language, ThemeMode } from '../types';
import { t } from '../i18n/translations';
import { BRAND_ASSETS } from '../assets/brandAssets';

interface AuthViewProps {
  lang: Language;
  theme: ThemeMode;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  initialInviteCode: string;
  onSuccess: (payload: {
    token: string;
    role: 'user' | 'admin';
    user: any;
    team: any;
  }) => void;
  showToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  lang,
  theme,
  onToggleLang,
  onToggleTheme,
  initialInviteCode,
  onSuccess,
  showToast,
}) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState(initialInviteCode || '162353');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanId = identifier.trim();
    if (!cleanId || password.length < 6) {
      showToast(
        lang === 'hi'
          ? 'कृपया वैध ईमेल और पासवर्ड (कम से कम 6 अक्षर) दर्ज करें'
          : 'Enter a valid email and password (min 6 characters)',
        'error'
      );
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = tab === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        tab === 'register'
          ? { name: name.trim(), email: cleanId, password, inviteCode }
          : { identifier: cleanId, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const isJson = (res.headers.get('content-type') || '').includes('application/json');
      const data = isJson ? await res.json() : { error: `Server error (HTTP ${res.status})` };
      if (!res.ok) {
        if (res.status === 403 && tab === 'register') {
          setTab('login');
        }
        showToast(data.error || 'Authentication failed', 'error');
        return;
      }
      showToast(
        tab === 'register'
          ? lang === 'hi'
            ? 'रजिस्ट्रेशन सफल! 3 मुफ़्त स्पिन मिले।'
            : 'Registration successful! 3 free spins unlocked.'
          : lang === 'hi'
          ? 'सफलतापूर्वक लॉगिन हो गया!'
          : 'Signed in successfully!',
        'success'
      );
      onSuccess(data);
    } catch {
      showToast('Connection interrupted. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4eaeb] dark:bg-[#09080b] flex justify-center">
      <div className="w-full max-w-[440px] min-h-screen bg-[#fdf5f6] dark:bg-[#110f14] shadow-2xl flex flex-col relative overflow-x-hidden">
        {/* Top Crimson App Banner */}
        <div className="relative h-48 bg-gradient-to-b from-[#b80710] to-[#e61c26] rounded-b-[32px] flex flex-col items-center justify-center text-white px-4">
          <img
            src={BRAND_ASSETS.heroBanner}
            alt="Invest & Earn"
            className="absolute inset-0 w-full h-full object-cover opacity-25 rounded-b-[32px]"
          />
          {/* Native Top-Right Theme & Language Controls */}
          <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleLang}
              className="h-8 px-2.5 rounded-full bg-black/30 hover:bg-black/45 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'हिन्दी' : 'EN'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="w-8 h-8 rounded-full bg-black/30 hover:bg-black/45 text-white flex items-center justify-center transition-colors"
            >
              {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="relative z-10 text-center -mt-3">
            <h1 className="text-2xl font-extrabold tracking-tight">{t(lang, 'brandName')}</h1>
            <p className="text-xs text-white/90 mt-0.5">{t(lang, 'brandTagline')}</p>
          </div>

          {/* Overlapping Circular Medallion */}
          <div className="absolute -bottom-10 z-20 w-20 h-20 rounded-full bg-white dark:bg-[#19161d] p-1 shadow-xl">
            <img
              src={BRAND_ASSETS.brandLogo}
              alt="Logo"
              className="w-full h-full object-cover rounded-full"
            />
          </div>
        </div>

        {/* Auth Sheet Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="mx-4 mt-4 mb-6 bg-white dark:bg-[#19161d] rounded-[26px] px-5 pt-12 pb-6 shadow-[0_8px_28px_rgba(217,20,30,0.08)] dark:shadow-none border border-[#f5dfe2] dark:border-slate-800"
        >
          {/* Login / Register Tabs */}
          <div className="flex justify-around mb-5">
            <button
              type="button"
              onClick={() => setTab('login')}
              className={`pb-2 text-base font-bold relative transition-colors ${
                tab === 'login' ? 'text-[#d9141e] dark:text-[#ff5964]' : 'text-slate-400'
              }`}
            >
              {t(lang, 'login')}
              {tab === 'login' && (
                <motion.span
                  layoutId="mobileAuthTab"
                  className="absolute bottom-0 left-1 right-1 h-[3.5px] rounded-full bg-[#d9141e] dark:bg-[#ff5964]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab('register')}
              className={`pb-2 text-base font-bold relative transition-colors ${
                tab === 'register' ? 'text-[#d9141e] dark:text-[#ff5964]' : 'text-slate-400'
              }`}
            >
              {t(lang, 'register')}
              {tab === 'register' && (
                <motion.span
                  layoutId="mobileAuthTab"
                  className="absolute bottom-0 left-1 right-1 h-[3.5px] rounded-full bg-[#d9141e] dark:bg-[#ff5964]"
                />
              )}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <AnimatePresence mode="popLayout">
              {tab === 'register' && (
                <motion.div
                  key="regName"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex items-center gap-2.5 bg-white dark:bg-[#231f29] rounded-full px-3 py-1.5 border border-[#f2d9dc] dark:border-slate-700 shadow-[0_3px_10px_rgba(0,0,0,0.03)]"
                >
                  <div className="w-8 h-8 rounded-full bg-[#fff0f1] dark:bg-[#3a161b] text-[#d9141e] dark:text-[#ff5964] flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t(lang, 'enterName')}
                    required
                    className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Email / Login Identifier Input */}
            <div className="flex items-center gap-2.5 bg-white dark:bg-[#231f29] rounded-full px-3 py-1.5 border border-[#f2d9dc] dark:border-slate-700 shadow-[0_3px_10px_rgba(0,0,0,0.03)]">
              <div className="w-8 h-8 rounded-full bg-[#fff0f1] dark:bg-[#3a161b] text-[#d9141e] dark:text-[#ff5964] flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type={tab === 'register' ? 'email' : 'text'}
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={tab === 'register' ? t(lang, 'enterEmail') : t(lang, 'enterLoginId')}
                required
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            {/* Password Input */}
            <div className="flex items-center gap-2.5 bg-white dark:bg-[#231f29] rounded-full px-3 py-1.5 border border-[#f2d9dc] dark:border-slate-700 shadow-[0_3px_10px_rgba(0,0,0,0.03)]">
              <div className="w-8 h-8 rounded-full bg-[#fff0f1] dark:bg-[#3a161b] text-[#d9141e] dark:text-[#ff5964] flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPass ? 'text' : 'password'}
                autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tab === 'register' ? t(lang, 'createPass') : t(lang, 'enterPass')}
                required
                minLength={6}
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                aria-label="Toggle password"
                className="p-1.5 text-[#d9141e] dark:text-[#ff5964]"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {tab === 'register' && (
              <div className="flex items-center gap-2.5 bg-white dark:bg-[#231f29] rounded-full px-3 py-1.5 border border-[#f2d9dc] dark:border-slate-700 shadow-[0_3px_10px_rgba(0,0,0,0.03)]">
                <div className="w-8 h-8 rounded-full bg-[#fff0f1] dark:bg-[#3a161b] text-[#d9141e] dark:text-[#ff5964] flex items-center justify-center shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder={t(lang, 'inviteCode')}
                  className="w-full bg-transparent text-sm font-mono text-slate-900 dark:text-white placeholder:font-sans placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 mt-2 rounded-full bg-gradient-to-r from-[#e51923] to-[#b50912] text-white font-bold text-sm shadow-[0_6px_18px_rgba(217,20,30,0.28)] flex items-center justify-center gap-2.5 active:scale-[0.98] transition-transform disabled:opacity-60"
            >
              <span>{tab === 'register' ? t(lang, 'registerNow') : t(lang, 'loginNow')}</span>
              <span className="w-6 h-6 rounded-full bg-white/25 flex items-center justify-center">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
};
