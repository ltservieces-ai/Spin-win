import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Languages,
  Moon,
  ShieldCheck,
  Sun,
  Timer,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AppSettings, CheckoutTarget, Language, ThemeMode } from '../types';
import { t } from '../i18n/translations';
import { InvestLottie } from './InvestLottie';
import { TonLogo, UpiAppBadges, UpiLogo } from './PaymentLogos';

interface PaymentPageProps {
  target: CheckoutTarget;
  settings: AppSettings;
  lang: Language;
  theme: ThemeMode;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onBack: () => void;
  onSubmitOrder: (payload: { payMode: 'upi' | 'ton'; utr: string }) => Promise<void>;
}

export const PaymentPage: React.FC<PaymentPageProps> = ({
  target,
  settings,
  lang,
  theme,
  onToggleLang,
  onToggleTheme,
  onBack,
  onSubmitOrder,
}) => {
  const defaultMode: 'upi' | 'ton' = settings.upiEnabled ? 'upi' : 'ton';
  const [step, setStep] = useState<'method' | 'qr'>('method');
  const [payMode, setPayMode] = useState<'upi' | 'ton'>(defaultMode);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [utr, setUtr] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);

  const upiId = settings.upiId || 'devanshpaykrde@fam';
  const merchantName = settings.merchantName || 'Invest & Earn';
  const tonAddr = settings.tonAddress || 'UQDOdReNMCzsmA2VWJfkPUlsfDQkEeVpxRWi4CQ7_P1wMErT';
  const tonRate = settings.tonRateInr > 0 ? settings.tonRateInr : 480;
  const tonAmount = (target.amount / tonRate).toFixed(4);

  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(merchantName)}&am=${target.amount.toFixed(2)}&cu=INR`;
  const tonNano = Math.round(parseFloat(tonAmount) * 1e9);
  const tonUri = `ton://transfer/${tonAddr}?amount=${tonNano}`;

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const uri = payMode === 'upi' ? upiUri : tonUri;
    QRCode.toDataURL(uri, {
      width: 220,
      margin: 2,
      color: { dark: '#111827', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [payMode, upiUri, tonUri]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!utr.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onSubmitOrder({ payMode, utr: utr.trim() });
    } finally {
      setSubmitting(false);
    }
  };

  const handleHeaderBack = () => {
    if (step === 'qr') {
      setStep('method');
    } else {
      onBack();
    }
  };

  return (
    <div className="min-h-screen bg-[#f4eaeb] dark:bg-[#09080b] flex justify-center">
      <motion.div
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 24 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[440px] min-h-screen bg-[#fdf5f6] dark:bg-[#110f14] text-slate-900 dark:text-slate-100 shadow-2xl pb-10 overflow-x-hidden"
      >
        {/* Native App Checkout Header */}
        <div className="bg-gradient-to-b from-[#b80710] to-[#e51923] text-white px-4 pt-4 pb-10 rounded-b-[28px]">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={handleHeaderBack}
              className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
              aria-label={t(lang, 'backToApp')}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="text-center">
              <h1 className="text-base font-extrabold">{t(lang, 'paymentCheckout')}</h1>
              <p className="text-[10px] text-white/80 font-semibold">
                {step === 'method' ? t(lang, 'stepMethodBadge') : t(lang, 'stepQrBadge')}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleLang}
                className="h-8 px-2 rounded-full bg-white/20 text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Languages className="w-3 h-3" />
                <span>{lang === 'en' ? 'हिं' : 'EN'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center"
              >
                {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="text-center">
            <p className="text-xs text-white/85">{target.productName}</p>
            <motion.p
              key={target.amount}
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-3xl font-extrabold font-mono tabular-nums mt-0.5"
            >
              ₹{target.amount.toLocaleString('en-IN')}
            </motion.p>
            <div className="inline-flex items-center gap-1.5 mt-1.5 px-3 py-1 rounded-full bg-black/20 text-[11px] font-mono tabular-nums">
              <Timer className="w-3 h-3" />
              <span>
                {t(lang, 'paymentExpires')} {mins}:{secs}
              </span>
            </div>
          </div>
        </div>

        {/* Two-Step Animated Payment Flow */}
        <div className="px-4 -mt-5">
          <AnimatePresence mode="wait">
            {step === 'method' ? (
              <motion.div
                key="step-method"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                {/* Lottie Invest Animation Hero Card */}
                <div className="bg-white dark:bg-[#19161d] rounded-[24px] p-4 shadow-[0_8px_24px_rgba(217,20,30,0.08)] dark:shadow-none border border-[#f5dfe2] dark:border-slate-800 flex items-center gap-3">
                  <div className="w-28 h-24 rounded-2xl bg-[#fff5f6] dark:bg-[#231f29] flex items-center justify-center shrink-0 overflow-hidden">
                    <InvestLottie className="w-28 h-24" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                      <ShieldCheck className="w-3 h-3" />
                      100% Secure
                    </span>
                    <h2 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                      {t(lang, 'selectPaymentMethod')}
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {t(lang, 'instantSecureCheck')}
                    </p>
                  </div>
                </div>

                {/* Method Options (UPI & TON with real logos) */}
                <div className="bg-white dark:bg-[#19161d] rounded-[24px] p-4 shadow-[0_8px_24px_rgba(217,20,30,0.08)] dark:shadow-none border border-[#f5dfe2] dark:border-slate-800 space-y-3">
                  {settings.upiEnabled && (
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => setPayMode('upi')}
                      className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 ${
                        payMode === 'upi'
                          ? 'border-[#d9141e] bg-[#fff5f6] dark:bg-[#2a1216] dark:border-[#ff5964] shadow-sm'
                          : 'border-slate-100 dark:border-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <UpiLogo className="h-7 w-auto text-slate-900 dark:text-white" />
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          {t(lang, 'upiSubtitle')}
                        </p>
                        <UpiAppBadges />
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          payMode === 'upi'
                            ? 'border-[#d9141e] bg-[#d9141e] text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {payMode === 'upi' && <Check className="w-3 h-3" />}
                      </div>
                    </motion.button>
                  )}

                  {settings.tonEnabled && (
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => setPayMode('ton')}
                      className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 ${
                        payMode === 'ton'
                          ? 'border-[#0098EA] bg-[#f0f9ff] dark:bg-[#0e2230] dark:border-[#38bdf8] shadow-sm'
                          : 'border-slate-100 dark:border-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <TonLogo className="h-8 w-auto text-slate-900 dark:text-white" />
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          {t(lang, 'tonSubtitle')}
                        </p>
                        <p className="text-xs font-mono font-bold text-[#0098EA] mt-0.5 tabular-nums">
                          ≈ {tonAmount} TON (1 TON = ₹{tonRate})
                        </p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          payMode === 'ton'
                            ? 'border-[#0098EA] bg-[#0098EA] text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {payMode === 'ton' && <Check className="w-3 h-3" />}
                      </div>
                    </motion.button>
                  )}

                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={() => setStep('qr')}
                    className="w-full h-12 mt-2 rounded-full bg-gradient-to-r from-[#e51923] to-[#b50912] text-white font-extrabold text-sm shadow-[0_6px_18px_rgba(217,20,30,0.28)] flex items-center justify-center gap-2.5"
                  >
                    <span>{t(lang, 'continueToQr')}</span>
                    <span className="w-6 h-6 rounded-full bg-white/25 flex items-center justify-center">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="step-qr"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                {/* QR Code + Copy + Deep Link + UTR Proof Card */}
                <div className="bg-white dark:bg-[#19161d] rounded-[24px] p-5 shadow-[0_8px_24px_rgba(217,20,30,0.08)] dark:shadow-none border border-[#f5dfe2] dark:border-slate-800">
                  <div className="flex items-center justify-between mb-3">
                    {payMode === 'upi' ? (
                      <UpiLogo className="h-6 w-auto text-slate-900 dark:text-white" />
                    ) : (
                      <TonLogo className="h-7 w-auto text-slate-900 dark:text-white" />
                    )}
                    <button
                      type="button"
                      onClick={() => setStep('method')}
                      className="px-3 py-1 rounded-full bg-[#fdf5f6] dark:bg-[#231f29] text-[11px] font-bold text-[#d9141e] dark:text-[#ff5964]"
                    >
                      {t(lang, 'changeMethod')}
                    </button>
                  </div>

                  {/* Animated Lottie Strip */}
                  <div className="mb-3 rounded-2xl bg-[#fdf5f6] dark:bg-[#231f29] px-3 py-2 flex items-center gap-3 border border-[#f2d9dc] dark:border-slate-800">
                    <div className="w-16 h-14 shrink-0 overflow-hidden">
                      <InvestLottie className="w-16 h-14" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {t(lang, 'scanToPay')}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>
                          {payMode === 'upi' ? 'UPI Instant Checkout' : `${tonAmount} TON Transfer`}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-center text-center">
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                      className={`p-3 bg-white rounded-2xl border-2 border-dashed shadow-inner ${
                        payMode === 'upi' ? 'border-[#d9141e]' : 'border-[#0098EA]'
                      }`}
                    >
                      {qrDataUrl && (
                        <img
                          src={qrDataUrl}
                          alt={payMode === 'upi' ? 'UPI QR' : 'TON QR'}
                          className="w-48 h-48 rounded-lg"
                        />
                      )}
                    </motion.div>

                    <div className="w-full mt-4 p-3 rounded-2xl bg-[#fdf5f6] dark:bg-[#231f29] border border-[#f2d9dc] dark:border-slate-700 flex items-center justify-between gap-2">
                      <div className="text-left min-w-0 flex-1">
                        <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          {payMode === 'upi' ? t(lang, 'upiIdLabel') : t(lang, 'tonAddrLabel')}
                        </p>
                        <p className="text-xs font-mono font-bold truncate">
                          {payMode === 'upi' ? upiId : tonAddr}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(payMode === 'upi' ? upiId : tonAddr, 'addr')}
                        className="px-3 py-1.5 rounded-full bg-white dark:bg-[#19161d] border border-slate-200 dark:border-slate-700 text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
                      >
                        {copiedField === 'addr' ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" />
                            <span>{t(lang, 'copied')}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>{t(lang, 'copy')}</span>
                          </>
                        )}
                      </button>
                    </div>

                    {payMode === 'ton' && (
                      <div className="w-full mt-2 p-2.5 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 flex items-center justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-300">
                          {t(lang, 'tonAmountLabel')}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(tonAmount, 'tonAmt')}
                          className="font-mono font-bold text-[#0098EA] inline-flex items-center gap-1"
                        >
                          <span>{tonAmount} TON</span>
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    <motion.a
                      whileTap={{ scale: 0.98 }}
                      href={payMode === 'upi' ? upiUri : tonUri}
                      className={`w-full mt-3.5 h-11 rounded-full font-bold text-xs text-white inline-flex items-center justify-center gap-2 shadow-md ${
                        payMode === 'upi' ? 'bg-[#10a352]' : 'bg-[#0098EA]'
                      }`}
                    >
                      <span>{payMode === 'upi' ? t(lang, 'openUpiApp') : t(lang, 'openTonWallet')}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </motion.a>
                  </div>

                  <form
                    onSubmit={handleSubmit}
                    className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3"
                  >
                    <input
                      type="text"
                      value={utr}
                      onChange={(e) => setUtr(e.target.value)}
                      placeholder={t(lang, 'utrPlaceholder')}
                      required
                      minLength={6}
                      className="w-full h-11 px-4 rounded-full bg-[#fdf5f6] dark:bg-[#231f29] border border-[#f2d9dc] dark:border-slate-700 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#d9141e]"
                    />
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={submitting || !utr.trim()}
                      className="w-full h-12 rounded-full bg-gradient-to-r from-[#e51923] to-[#b50912] disabled:opacity-60 text-white font-bold text-sm shadow-[0_6px_16px_rgba(217,20,30,0.25)]"
                    >
                      {submitting ? '...' : t(lang, 'submitPayment')}
                    </motion.button>
                  </form>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};
