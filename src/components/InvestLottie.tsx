import React, { useEffect, useRef } from 'react';
import lottie, { AnimationItem } from 'lottie-web';

interface InvestLottieProps {
  className?: string;
}

export const InvestLottie: React.FC<InvestLottieProps> = ({ className = 'w-40 h-32' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let anim: AnimationItem | null = null;
    let cancelled = false;

    fetch('/assets/aistudio/invest_35407975.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((animationData) => {
        if (cancelled || !animationData || !containerRef.current) return;
        anim = lottie.loadAnimation({
          container: containerRef.current,
          renderer: 'svg',
          loop: true,
          autoplay: true,
          animationData,
        });
      })
      .catch(() => {
        // Silently ignore if animation asset fails to load
      });

    return () => {
      cancelled = true;
      anim?.destroy();
    };
  }, []);

  return <div ref={containerRef} className={className} aria-hidden="true" />;
};
