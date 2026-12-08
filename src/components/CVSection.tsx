import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Language } from '../types';
import { useSiteCMS } from '../context/SiteCMSContext';
import { safeRunAsync } from '../utils/errorDiagnostics';
import { downloadCVAsPdf } from '../utils/cvPdfGenerator';

interface CVSectionProps {
  currentLang: Language;
  onOpenFullDossier: () => void;
  onShowToast?: (message: string) => void;
}

const CV_CARDS_COUNT = 4;
const AUTO_STEP_MS = 5000;
const INTERACTION_RESUME_DELAY_MS = 10000;
const GLIDE_DURATION_MS = 720;

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const getVisibleCardsCount = (): number => {
  if (typeof window === 'undefined') return 1;
  return window.innerWidth >= 640 && window.innerWidth <= 1023 ? 2 : 1;
};

export const CVSection: React.FC<CVSectionProps> = ({
  currentLang,
  onOpenFullDossier,
  onShowToast,
}) => {
  const { cvDossier, layout, seo, getTranslation } = useSiteCMS();
  const [isExporting, setIsExporting] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const activeSlideRef = useRef(0);
  const isInViewRef = useRef(true);
  const resumeTimerRef = useRef<ReturnType<typeof globalThis.setTimeout> | null>(null);
  const glideRafRef = useRef<number | null>(null);
  const t = getTranslation(currentLang);
  const isAr = currentLang === 'ar';

  const setActiveSlideSynced = useCallback((idx: number) => {
    activeSlideRef.current = idx;
    setActiveSlide(idx);
  }, []);

  const cancelGlide = useCallback(() => {
    if (glideRafRef.current !== null) {
      cancelAnimationFrame(glideRafRef.current);
      glideRafRef.current = null;
    }
    trackRef.current?.classList.remove('is-gliding');
  }, []);

  const scrollToSlide = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track) return;
      const cards = Array.from(track.children) as HTMLElement[];
      const targetDotIndex = ((index % CV_CARDS_COUNT) + CV_CARDS_COUNT) % CV_CARDS_COUNT;
      const maxIndex = Math.max(0, CV_CARDS_COUNT - getVisibleCardsCount());
      const scrollCardIndex = Math.min(targetDotIndex, maxIndex);
      const card = cards[scrollCardIndex];
      if (!card) return;

      cancelGlide();

      const trackRect = track.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      // Align trailing edge in RTL or leading edge in LTR smoothly
      const delta = isAr ? cardRect.right - trackRect.right : cardRect.left - trackRect.left;
      const startLeft = track.scrollLeft;
      const targetLeft = startLeft + delta;

      if (Math.abs(delta) < 1) {
        setActiveSlideSynced(targetDotIndex);
        return;
      }

      track.classList.add('is-gliding');
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / GLIDE_DURATION_MS);
        const eased = easeInOutCubic(progress);
        track.scrollLeft = startLeft + (targetLeft - startLeft) * eased;

        if (progress < 1) {
          glideRafRef.current = requestAnimationFrame(step);
        } else {
          glideRafRef.current = null;
          track.classList.remove('is-gliding');
        }
      };

      glideRafRef.current = requestAnimationFrame(step);
      setActiveSlideSynced(targetDotIndex);
    },
    [cancelGlide, isAr, setActiveSlideSynced]
  );

  const pauseAutoSlide = useCallback(
    (withResumeTimeout = true) => {
      cancelGlide();
      setIsPaused(true);
      if (resumeTimerRef.current) {
        globalThis.clearTimeout(resumeTimerRef.current);
        resumeTimerRef.current = null;
      }
      if (withResumeTimeout) {
        resumeTimerRef.current = globalThis.setTimeout(() => {
          setIsPaused(false);
        }, INTERACTION_RESUME_DELAY_MS);
      }
    },
    [cancelGlide]
  );

  useEffect(() => {
    return () => {
      cancelGlide();
      if (resumeTimerRef.current) {
        globalThis.clearTimeout(resumeTimerRef.current);
      }
    };
  }, [cancelGlide]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        isInViewRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Gentle auto-advance only on Tablet/Phone viewports while visible and not interacting
  useEffect(() => {
    if (isPaused) return;
    if (typeof window === 'undefined') return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const timer = globalThis.setInterval(() => {
      if (window.innerWidth > 1023) return;
      if (document.visibilityState === 'hidden') return;
      if (!isInViewRef.current) return;

      const maxIndex = Math.max(0, CV_CARDS_COUNT - getVisibleCardsCount());
      const next = activeSlideRef.current >= maxIndex ? 0 : activeSlideRef.current + 1;
      scrollToSlide(next);
    }, AUTO_STEP_MS);

    return () => globalThis.clearInterval(timer);
  }, [isPaused, scrollToSlide]);

  // Sync dot indicator accurately when user swipes manually
  const handleTrackScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track || window.innerWidth > 1023) return;
    // Ignore intermediate frames emitted during programmatic glide
    if (glideRafRef.current !== null) return;
    const cards = Array.from(track.children) as HTMLElement[];
    if (cards.length === 0) return;

    const trackRect = track.getBoundingClientRect();
    const anchorX = isAr ? trackRect.right : trackRect.left;
    let closestIdx = 0;
    let closestDist = Infinity;

    cards.forEach((card, idx) => {
      const rect = card.getBoundingClientRect();
      const cardAnchor = isAr ? rect.right : rect.left;
      const dist = Math.abs(cardAnchor - anchorX);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });

    setActiveSlideSynced(closestIdx);
  }, [isAr, setActiveSlideSynced]);

  const handleDownloadPdf = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isExporting) return;
    setIsExporting(true);
    try {
      const ok = await safeRunAsync(
        'CVSection',
        'downloadCVPdf',
        async () => {
          await downloadCVAsPdf({ lang: currentLang, cvDossier, layout, seo });
          return true;
        },
        false,
        'warning'
      );
      if (ok) {
        onShowToast?.(
          isAr
            ? 'تم تجهيز وتحميل ملف السيرة الذاتية (PDF) بنجاح.'
            : 'CV Dossier (PDF) downloaded successfully.'
        );
      } else {
        window.print();
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <section ref={sectionRef} className="section cv-section" id="cv">
      <div className="section-header reveal active">
        <div className="section-label">{t.cv_label}</div>
        <h2 className="section-title">{t.cv_title}</h2>
        <p className="section-desc">{t.cv_desc}</p>
      </div>

      <div className="cv-executive-container">
        {/* 4 Core Pillars of Executive Credentials (4-Col Grid on Desktop, Smart Tactile Carousel on Tablet/Phone) */}
        <div
          className="cv-carousel-wrapper"
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') pauseAutoSlide(false);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setIsPaused(false);
          }}
          onTouchStart={() => pauseAutoSlide(true)}
          onPointerDown={(e) => {
            if (e.pointerType !== 'mouse') pauseAutoSlide(true);
          }}
          onFocusCapture={() => pauseAutoSlide(true)}
        >
          <div
            ref={trackRef}
            className="cv-summary-grid"
            onScroll={handleTrackScroll}
            role="region"
            aria-label={t.cv_title}
          >
            {/* Pillar 1: Education */}
            <div className="cv-summary-card">
              <div className="summary-card-header">
                <div className="summary-icon-box">
                  <i
                    className={`fas ${layout.uiCustomization?.cvCardIcons?.[0] || 'fa-graduation-cap'}`}
                    aria-hidden="true"
                  ></i>
                </div>
                <span className="summary-tag">{t.cv_card1_tag}</span>
              </div>
              <h3 className="summary-card-title">{t.cv_card1_title}</h3>
              <p className="summary-card-body">{t.cv_card1_desc}</p>
              <div className="summary-badge-footer">
                <span>{t.cv_card1_badge}</span>
              </div>
            </div>

            {/* Pillar 2: Grants & Awards */}
            <div className="cv-summary-card">
              <div className="summary-card-header">
                <div className="summary-icon-box">
                  <i
                    className={`fas ${layout.uiCustomization?.cvCardIcons?.[1] || 'fa-award'}`}
                    aria-hidden="true"
                  ></i>
                </div>
                <span className="summary-tag">{t.cv_card2_tag}</span>
              </div>
              <h3 className="summary-card-title">{t.cv_card2_title}</h3>
              <p className="summary-card-body">{t.cv_card2_desc}</p>
              <div className="summary-badge-footer">
                <span>{t.cv_card2_badge}</span>
              </div>
            </div>

            {/* Pillar 3: Gear Standards */}
            <div className="cv-summary-card">
              <div className="summary-card-header">
                <div className="summary-icon-box">
                  <i
                    className={`fas ${layout.uiCustomization?.cvCardIcons?.[2] || 'fa-camera'}`}
                    aria-hidden="true"
                  ></i>
                </div>
                <span className="summary-tag">{t.cv_card3_tag}</span>
              </div>
              <h3 className="summary-card-title">{t.cv_card3_title}</h3>
              <p className="summary-card-body">{t.cv_card3_desc}</p>
              <div className="summary-badge-footer">
                <span>{t.cv_card3_badge}</span>
              </div>
            </div>

            {/* Pillar 4: Institutional Partners */}
            <div className="cv-summary-card">
              <div className="summary-card-header">
                <div className="summary-icon-box">
                  <i
                    className={`fas ${layout.uiCustomization?.cvCardIcons?.[3] || 'fa-handshake'}`}
                    aria-hidden="true"
                  ></i>
                </div>
                <span className="summary-tag">{t.cv_card4_tag}</span>
              </div>
              <h3 className="summary-card-title">{t.cv_card4_title}</h3>
              <p className="summary-card-body">{t.cv_card4_desc}</p>
              <div className="summary-badge-footer">
                <span>{t.cv_card4_badge}</span>
              </div>
            </div>
          </div>

          {/* Mobile & Tablet Tactile Carousel Pagination Dots */}
          <div className="cv-carousel-controls" aria-label={isAr ? 'التنقل بين الاعتمادات' : 'Navigate credentials'}>
            <div className="cv-carousel-dots" role="tablist">
              {[0, 1, 2, 3].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={activeSlide === idx}
                  aria-label={`${isAr ? 'بطاقة' : 'Card'} ${idx + 1}`}
                  className={`cv-carousel-dot ${activeSlide === idx ? 'is-active' : ''}`}
                  onClick={() => {
                    pauseAutoSlide(true);
                    scrollToSlide(idx);
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Master Action Banner to open Full Dossier */}
        <div className="cv-open-banner">
          <div className="banner-left">
            <div className="banner-icon">
              <i className="fas fa-file-contract" aria-hidden="true"></i>
            </div>
            <div className="banner-text">
              <h4>{t.cv_banner_title}</h4>
              <p>{t.cv_banner_desc}</p>
            </div>
          </div>

          <div className="banner-actions">
            <button
              type="button"
              className="btn btn-primary cv-btn-open-dossier"
              onClick={onOpenFullDossier}
            >
              <i className="fas fa-file-contract" aria-hidden="true"></i>
              <span>{t.cv_banner_btn_open}</span>
            </button>
            {layout.featureSwitches?.showCvPdfBtn !== false && (
              <button
                type="button"
                className="btn btn-outline cv-btn-pdf"
                onClick={handleDownloadPdf}
                disabled={isExporting}
                title={t.cv_banner_btn_pdf}
              >
                <i className={`fas ${isExporting ? 'fa-spinner fa-spin' : 'fa-download'}`} aria-hidden="true"></i>
                <span>
                  {isExporting ? t.cv_banner_btn_pdf_loading : t.cv_banner_btn_pdf}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
