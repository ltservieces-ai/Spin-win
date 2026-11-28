import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Coins,
  Languages,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Language, ProductPlan, ThemeMode } from '../types';
import { t } from '../i18n/translations';
import { BRAND_ASSETS, resolveImageUrl } from '../assets/brandAssets';

interface ProductDetailPageProps {
  product: ProductPlan;
  userBalance: number;
  lang: Language;
  theme: ThemeMode;
  buyingWallet: boolean;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onBack: () => void;
  onBuyWallet: (product: ProductPlan) => Promise<void>;
  onProceedToPayment: (product: ProductPlan) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  userBalance,
  lang,
  theme,
  buyingWallet,
  onToggleLang,
  onToggleTheme,
  onBack,
  onBuyWallet,
  onProceedToPayment,
}) => {
  const galleryImages = (() => {
    const rawList = (product.images && product.images.length > 0 ? product.images : [product.image])
      .map((u) => u.trim())
      .filter(Boolean);
    const resolved = rawList.map((u) => resolveImageUrl(u));
    if (resolved.length === 0) {
      return [
        BRAND_ASSETS.planOffer,
        BRAND_ASSETS.planDaily,
        BRAND_ASSETS.planVip,
        BRAND_ASSETS.heroBanner,
      ];
    }
    const filled = [...resolved];
    while (filled.length < 4) {
      filled.push(resolved[filled.length % resolved.length]);
    }
    return filled.slice(0, 4);
  })();

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);

  const baseIncomeTotal = product.dailyIncome * product.days;
  const hikeAmt = product.priceIncreaseAmount || 0;
  const hikeDays = product.priceIncreaseDays || 1;
  const dailyAvgGrowth = hikeAmt > 0 ? Math.round(hikeAmt / Math.max(1, hikeDays)) : 0;
  const grandTotalReturn = baseIncomeTotal + hikeAmt;

  return (
    <div className="min-h-screen bg-[#f4eaeb] dark:bg-[#09080b] flex justify-center">
      <motion.div
        initial={{ opacity: 0, x: 28 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 28 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[440px] min-h-screen bg-[#fdf5f6] dark:bg-[#110f14] text-slate-900 dark:text-slate-100 shadow-2xl pb-10 overflow-x-hidden"
      >
        {/* Top Crimson App Bar */}
        <div className="bg-gradient-to-b from-[#b80710] to-[#e51923] text-white px-4 pt-4 pb-8 rounded-b-[28px]">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBack}
              className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
              aria-label={t(lang, 'backToApp')}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h1 className="text-base font-extrabold">{t(lang, 'productDetails')}</h1>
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
        </div>

        {/* 4-Image Interactive Gallery Card */}
        <div className="px-4 -mt-5 space-y-4">
          <div className="bg-white dark:bg-[#19161d] rounded-[24px] p-3.5 shadow-[0_8px_24px_rgba(217,20,30,0.08)] dark:shadow-none border border-[#f5dfe2] dark:border-slate-800 space-y-3">
            <div className="relative h-56 rounded-2xl overflow-hidden bg-rose-50 dark:bg-[#231f29]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={selectedImageIdx}
                  src={galleryImages[selectedImageIdx]}
                  alt={`${product.name} ${selectedImageIdx + 1}`}
                  onError={(e) => {
                    e.currentTarget.src = BRAND_ASSETS.planOffer;
                  }}
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="w-full h-full object-cover"
                />
              </AnimatePresence>

              <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-black/65 text-white text-[10px] font-bold font-mono tabular-nums">
                {t(lang, 'limit')} 0/{product.limit}
              </div>
              <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black/65 text-white text-[10px] font-bold font-mono tabular-nums">
                {selectedImageIdx + 1} / 4
              </div>
              <div className="absolute bottom-2.5 left-2.5 px-3 py-1 rounded-full bg-[#d9141e] text-white text-[10px] font-extrabold uppercase tracking-wide shadow">
                {product.category === 'vip' ? t(lang, 'vipPlan') : t(lang, 'normalPlan')}
              </div>
            </div>

            {/* 4 Thumbnail Previews */}
            <div className="grid grid-cols-4 gap-2">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`relative h-16 rounded-xl overflow-hidden border-2 transition-all ${
                    selectedImageIdx === idx
                      ? 'border-[#d9141e] dark:border-[#ff5964] scale-[1.02] shadow-md'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.name} preview ${idx + 1}`}
                    onError={(e) => {
                      e.currentTarget.src = BRAND_ASSETS.planOffer;
                    }}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Product Title & Description */}
          <div className="bg-white dark:bg-[#19161d] rounded-[24px] p-4 shadow-sm border border-[#f5dfe2] dark:border-slate-800 space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-extrabold leading-snug text-slate-900 dark:text-white">
                {product.name}
              </h2>
              <span className="text-xl font-extrabold font-mono tabular-nums text-[#d9141e] dark:text-[#ff5964] shrink-0">
                ₹{product.price.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="pt-1 border-t border-[#f2d9dc] dark:border-slate-800">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1">
                {t(lang, 'productDescLabel')}
              </p>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {product.description?.trim() ||
                  (lang === 'hi'
                    ? 'यह निवेश प्लान प्रतिदिन नियमित रिटर्न और निश्चित कीमत वृद्धि के साथ तुरंत वॉलेट निकासी की सुविधा देता है।'
                    : 'Verified daily yield asset with automated cycle payouts, scheduled price appreciation, and instant wallet withdrawal.')}
              </p>
            </div>
          </div>

          {/* Total Return & Daily Growth Breakdown */}
          <div className="bg-white dark:bg-[#19161d] rounded-[24px] p-4 shadow-sm border border-[#f5dfe2] dark:border-slate-800 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl bg-[#fdf5f6] dark:bg-[#231f29] border border-[#f2d9dc] dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <Coins className="w-3.5 h-3.5 text-[#d9141e]" />
                  <span>{t(lang, 'dailyReturn')}</span>
                </div>
                <p className="text-lg font-extrabold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                  +₹{product.dailyIncome.toLocaleString('en-IN')}
                </p>
                <p className="text-[10px] text-slate-500">{t(lang, 'daily')}</p>
              </div>

              <div className="p-3 rounded-2xl bg-[#fdf5f6] dark:bg-[#231f29] border border-[#f2d9dc] dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <TrendingUp className="w-3.5 h-3.5 text-[#d9141e]" />
                  <span>{t(lang, 'dailyGrowth')}</span>
                </div>
                <p className="text-lg font-extrabold font-mono tabular-nums text-[#d9141e] dark:text-[#ff5964] mt-1">
                  +₹{hikeAmt.toLocaleString('en-IN')}
                </p>
                <p className="text-[10px] text-slate-500">
                  {t(lang, 'dailyGrowthPerDay', { amt: dailyAvgGrowth })}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#fff1f2] to-[#fff7ed] dark:from-[#26161b] dark:to-[#241b16] border border-[#f5d0d5] dark:border-rose-900/40 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>{t(lang, 'totalReturn')}</span>
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  ₹{baseIncomeTotal.toLocaleString('en-IN')} + ₹{hikeAmt.toLocaleString('en-IN')}
                </p>
              </div>
              <p className="text-xl font-extrabold font-mono tabular-nums text-[#d9141e] dark:text-[#ff5964]">
                ₹{grandTotalReturn.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs pt-1">
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#231f29]">
                <span className="text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {t(lang, 'planDuration')}
                </span>
                <span className="font-mono font-bold">
                  {product.days} {t(lang, 'daysUnit')}
                </span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#231f29]">
                <span className="text-slate-500 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  {t(lang, 'afterHikePrice')}
                </span>
                <span className="font-mono font-bold">
                  ₹{(product.price + hikeAmt).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          {/* Buy Action Buttons */}
          <div className="space-y-2.5 pt-1">
            {userBalance >= product.price && (
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                disabled={buyingWallet}
                onClick={() => onBuyWallet(product)}
                className="w-full h-12 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-lg inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Wallet className="w-4 h-4" />
                <span>
                  {buyingWallet
                    ? '...'
                    : `${t(lang, 'payViaWallet')} (₹${product.price.toLocaleString('en-IN')})`}
                </span>
              </motion.button>
            )}

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => onProceedToPayment(product)}
              className="w-full h-12 rounded-full bg-gradient-to-r from-[#e51923] to-[#b50912] text-white font-extrabold text-sm shadow-[0_6px_18px_rgba(217,20,30,0.3)] inline-flex items-center justify-center gap-2.5"
            >
              <span>
                {t(lang, 'proceedToPayment')} (₹{product.price.toLocaleString('en-IN')})
              </span>
              <span className="w-6 h-6 rounded-full bg-white/25 flex items-center justify-center">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </motion.button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
