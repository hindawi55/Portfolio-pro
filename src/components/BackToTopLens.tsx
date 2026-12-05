import React, { useEffect, useState } from 'react';
import { Language } from '../types';

interface BackToTopLensProps {
  currentLang: Language;
  hidden?: boolean;
}

const CIRCLE_RADIUS = 19;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

export const BackToTopLens: React.FC<BackToTopLensProps> = ({
  currentLang,
  hidden = false,
}) => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isPastHero, setIsPastHero] = useState(false);
  const [isFooterVisible, setIsFooterVisible] = useState(false);

  useEffect(() => {
    let rafId: number | null = null;

    const updateProgress = () => {
      rafId = null;
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setScrollProgress(ratio);
      setIsPastHero(scrollTop > 320);
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Auto-hide the floating trigger whenever the Footer Colophon is visible on screen
  useEffect(() => {
    const footerEl = document.getElementById('footer');
    if (!footerEl || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        setIsFooterVisible(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.08 }
    );

    observer.observe(footerEl);
    return () => observer.disconnect();
  }, [hidden]);

  const handleScrollTop = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  const isVisible = !hidden && isPastHero && !isFooterVisible;
  const strokeDashoffset = CIRCLE_CIRCUMFERENCE * (1 - scrollProgress);
  const label = currentLang === 'ar' ? 'العودة إلى أعلى الصفحة' : 'Back to top of page';

  return (
    <button
      type="button"
      className={`back-top-lens-btn ${isVisible ? 'is-visible' : ''}`}
      onClick={handleScrollTop}
      aria-label={label}
      title={label}
      aria-hidden={!isVisible}
      tabIndex={isVisible ? 0 : -1}
    >
      <svg
        className="back-top-lens-ring"
        viewBox="0 0 46 46"
        aria-hidden="true"
        focusable="false"
      >
        <circle
          cx="23"
          cy="23"
          r={CIRCLE_RADIUS}
          className="back-top-ring-track"
        />
        <circle
          cx="23"
          cy="23"
          r={CIRCLE_RADIUS}
          className="back-top-ring-fill"
          strokeDasharray={CIRCLE_CIRCUMFERENCE}
          strokeDashoffset={strokeDashoffset}
        />
      </svg>
      <i className="fas fa-arrow-up" aria-hidden="true"></i>
    </button>
  );
};
