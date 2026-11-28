import React from 'react';

export function UpiLogo({ className = 'h-8 w-auto' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 44"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="UPI Unified Payments Interface"
    >
      {/* Official-style UPI Saffron & Emerald Dual Chevrons + Wordmark */}
      <path d="M102 6L114 22L102 38H110L122 22L110 6H102Z" fill="#097939" />
      <path d="M92 6L104 22L92 38H100L112 22L100 6H92Z" fill="#E87722" />
      <text
        x="6"
        y="31"
        fill="currentColor"
        fontFamily="'Outfit', system-ui, sans-serif"
        fontWeight="800"
        fontSize="28"
        letterSpacing="1"
      >
        UPI
      </text>
      <text
        x="6"
        y="41"
        fill="#64748B"
        fontFamily="'DM Sans', system-ui, sans-serif"
        fontWeight="600"
        fontSize="7"
        letterSpacing="0.6"
      >
        UNIFIED PAYMENTS
      </text>
    </svg>
  );
}

export function TonLogo({ className = 'h-8 w-auto' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 132 44"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="TON The Open Network"
    >
      {/* Official Toncoin Blue Circle & Faceted Diamond Crystal */}
      <circle cx="22" cy="22" r="18" fill="#0098EA" />
      <path
        d="M28.2 14.5H15.8C13.5 14.5 12.1 17 13.3 19L20.9 32.1C21.4 33 22.6 33 23.1 32.1L30.7 19C31.9 17 30.5 14.5 28.2 14.5ZM21.1 27.6L19.5 24.5L15.6 17.8C15.3 17.3 15.7 16.7 16.3 16.7H21.1V27.6ZM28.4 17.8L24.5 24.5L22.9 27.6V16.7H27.7C28.3 16.7 28.7 17.3 28.4 17.8Z"
        fill="#FFFFFF"
      />
      <text
        x="48"
        y="26"
        fill="currentColor"
        fontFamily="'Outfit', system-ui, sans-serif"
        fontWeight="800"
        fontSize="22"
        letterSpacing="0.5"
      >
        TON
      </text>
      <text
        x="48"
        y="37"
        fill="#0098EA"
        fontFamily="'DM Sans', system-ui, sans-serif"
        fontWeight="600"
        fontSize="7.5"
        letterSpacing="0.5"
      >
        OPEN NETWORK
      </text>
    </svg>
  );
}

export function UpiAppBadges() {
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
        <span className="h-2.5 w-2.5 rounded-sm bg-[#4285F4]" /> GPay
      </span>
      <span className="text-slate-300 dark:text-slate-700">·</span>
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
        <span className="h-2.5 w-2.5 rounded-sm bg-[#5F259F]" /> PhonePe
      </span>
      <span className="text-slate-300 dark:text-slate-700">·</span>
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
        <span className="h-2.5 w-2.5 rounded-sm bg-[#00BAF2]" /> Paytm
      </span>
      <span className="text-slate-300 dark:text-slate-700">·</span>
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
        <span className="h-2.5 w-2.5 rounded-sm bg-[#E87722]" /> BHIM
      </span>
    </div>
  );
}
