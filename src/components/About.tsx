import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Language } from '../types';
import { useSiteCMS } from '../context/SiteCMSContext';
import { FALLBACK_IMAGE_URL, resolveAssetUrl } from '../utils/assets';

interface AboutProps {
  currentLang: Language;
}

/**
 * Strips legacy trailing separators (e.g. "Enaam Ali Osman ·" or "EAO-")
 * so older CMS text overrides still render cleanly in the editorial colophon.
 */
function cleanEditorialToken(value: string | undefined, fallback: string): string {
  const cleaned = (value || '').replace(/[\s·•\-–—]+$/g, '').trim();
  return cleaned || fallback;
}

import { DEFAULT_CATALOG_CONFIG } from '../types/cms';

export const About: React.FC<AboutProps> = ({ currentLang }) => {
  const { getTranslation, layout, catalog, content } = useSiteCMS();
  const t = getTranslation(currentLang);
  const isAr = currentLang === 'ar';
  const rawId = useId();
  const telemetryArcId = `vf-lens-arc-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const pointerRafRef = useRef<number | null>(null);
  const scrollRafRef = useRef<number | null>(null);
  const shutterTimerRef = useRef<number | null>(null);
  const revealTimerRef = useRef<number | null>(null);
  const focusPulseTimerRef = useRef<number | null>(null);
  const hasPlayedRevealRef = useRef(false);

  const [focusLocked, setFocusLocked] = useState(false);
  const [focusReticlePulse, setFocusReticlePulse] = useState(false);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [isRevealingDarkroom, setIsRevealingDarkroom] = useState(false);
  const [filmMode, setFilmMode] = useState<'color' | 'mono'>(
    layout.portraitDefaultMode || 'color'
  );
  const filmModeRef = useRef<'color' | 'mono'>(filmMode);
  filmModeRef.current = filmMode;

  // Sync default film mode whenever Admin Studio OS updates layout settings
  useEffect(() => {
    setFilmMode(layout.portraitDefaultMode || 'color');
  }, [layout.portraitDefaultMode]);

  const portraitSrc = layout.portraitUrl?.trim()
    ? resolveAssetUrl(layout.portraitUrl.trim())
    : FALLBACK_IMAGE_URL;

  const focusY =
    typeof layout.portraitFocusY === 'number'
      ? Math.min(100, Math.max(0, layout.portraitFocusY))
      : 38;

  const baseZoom =
    typeof layout.portraitZoom === 'number'
      ? Math.min(1.5, Math.max(1.0, layout.portraitZoom))
      : 1.06;

  const artistName = cleanEditorialToken(
    t.arch_name,
    currentLang === 'ar' ? 'إنعام علي عثمان' : 'Enaam Ali Osman'
  );
  const artistRole = cleanEditorialToken(
    t.arch_role,
    currentLang === 'ar' ? 'عدسة وثائقية' : 'Documentary Lens'
  );
  const platePrefix = cleanEditorialToken(t.arch_code_prefix, 'EAO');
  const plateNum = cleanEditorialToken(t.arch_code_num, 'ARCHIVE 01').replace(/-/g, ' ');

  // 1. Scroll-Linked Depth Parallax + One-Shot Living Darkroom Reveal on first sight
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stage = stageRef.current;
    if (!stage) return;

    let isVisible = false;

    const updateScrollParallax = () => {
      scrollRafRef.current = null;
      if (!isVisible || !stage || reducedMotion) return;

      const rect = stage.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const centerProgress = (rect.top + rect.height / 2 - vh / 2) / (vh / 2);
      const clamped = Math.max(-1, Math.min(1, centerProgress));

      const plateShift = clamped * -4;
      const printShift = clamped * -4;
      stage.style.setProperty('--vf-scroll-plate', `${plateShift.toFixed(2)}px`);
      stage.style.setProperty('--vf-scroll-print', `${printShift.toFixed(2)}px`);
    };

    const scheduleParallax = () => {
      if (reducedMotion) return;
      if (scrollRafRef.current === null) {
        scrollRafRef.current = requestAnimationFrame(updateScrollParallax);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = entry?.isIntersecting ?? false;
        if (isVisible) {
          scheduleParallax();

          // Hybrid Gold Standard: trigger 1.65s Darkroom B&W-to-Color reveal ONCE when scrolled into view
          if (
            !hasPlayedRevealRef.current &&
            !reducedMotion &&
            filmModeRef.current === 'color' &&
            entry &&
            entry.intersectionRatio >= 0.3
          ) {
            hasPlayedRevealRef.current = true;
            setIsRevealingDarkroom(true);
            if (revealTimerRef.current !== null) {
              window.clearTimeout(revealTimerRef.current);
            }
            revealTimerRef.current = window.setTimeout(() => {
              setIsRevealingDarkroom(false);
            }, 1750);
          }
        }
      },
      { rootMargin: '80px 0px 80px 0px', threshold: [0, 0.32] }
    );

    observer.observe(stage);
    window.addEventListener('scroll', scheduleParallax, { passive: true });
    window.addEventListener('resize', scheduleParallax, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', scheduleParallax);
      window.removeEventListener('resize', scheduleParallax);
      if (scrollRafRef.current !== null) cancelAnimationFrame(scrollRafRef.current);
      if (pointerRafRef.current !== null) cancelAnimationFrame(pointerRafRef.current);
      if (shutterTimerRef.current !== null) window.clearTimeout(shutterTimerRef.current);
      if (revealTimerRef.current !== null) window.clearTimeout(revealTimerRef.current);
      if (focusPulseTimerRef.current !== null) window.clearTimeout(focusPulseTimerRef.current);
    };
  }, []);

  const triggerShutterPulse = useCallback(() => {
    setShutterFlash(true);
    if (shutterTimerRef.current !== null) {
      window.clearTimeout(shutterTimerRef.current);
    }
    shutterTimerRef.current = window.setTimeout(() => {
      setShutterFlash(false);
    }, 240);
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const el = frameRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    const rotY = (nx - 0.5) * 6;
    const rotX = (0.5 - ny) * 6;
    const gx = Math.round(nx * 100);
    const gy = Math.round(ny * 100);

    if (pointerRafRef.current !== null) cancelAnimationFrame(pointerRafRef.current);
    pointerRafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--vf-rx', `${rotX.toFixed(2)}deg`);
      el.style.setProperty('--vf-ry', `${rotY.toFixed(2)}deg`);
      el.style.setProperty('--vf-gx', `${gx}%`);
      el.style.setProperty('--vf-gy', `${gy}%`);
    });
  }, []);

  const handlePointerLeave = useCallback(() => {
    const el = frameRef.current;
    if (!el) return;
    if (pointerRafRef.current !== null) cancelAnimationFrame(pointerRafRef.current);
    pointerRafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--vf-rx', '0deg');
      el.style.setProperty('--vf-ry', '0deg');
      el.style.setProperty('--vf-gx', '50%');
      el.style.setProperty('--vf-gy', '35%');
    });
  }, []);

  const toggleFocusLock = useCallback(() => {
    setIsRevealingDarkroom(false);
    setFocusLocked((prev) => {
      const next = !prev;
      if (focusPulseTimerRef.current !== null) {
        window.clearTimeout(focusPulseTimerRef.current);
      }
      if (next) {
        setFocusReticlePulse(true);
        focusPulseTimerRef.current = window.setTimeout(() => {
          setFocusReticlePulse(false);
        }, 900);
      } else {
        setFocusReticlePulse(false);
      }
      return next;
    });
    triggerShutterPulse();
  }, [triggerShutterPulse]);

  const handleFilmModeChange = useCallback(
    (nextMode: 'color' | 'mono') => {
      setIsRevealingDarkroom(false);
      if (nextMode === filmMode) return;
      setFilmMode(nextMode);
      triggerShutterPulse();
    },
    [filmMode, triggerShutterPulse]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleFocusLock();
      }
    },
    [toggleFocusLock]
  );

  const portraitStyleVars = {
    '--vf-focus-y': `${focusY}%`,
    '--vf-zoom': String(baseZoom),
    '--vf-zoom-hover': String(Number((baseZoom + 0.035).toFixed(3))),
    '--vf-zoom-locked': String(Number((baseZoom + 0.095).toFixed(3))),
  } as React.CSSProperties;

  return (
    <section className="section about" id="about">
      <div className="section-header reveal active">
        <div className="section-label">{t.about_label}</div>
        <h2 className="section-title">{t.about_title}</h2>
        <p className="section-desc">{t.about_desc}</p>
      </div>

      <div className="about-grid">
        {/* Precision Concentric Optical Lens & Interactive Monograph Portrait */}
        <div ref={stageRef} className="vf-stage reveal active">
          <figure
            className={`vf-monograph ${focusLocked ? 'is-locked' : ''} ${
              focusReticlePulse ? 'is-focus-pulsing' : ''
            } ${filmMode === 'mono' ? 'is-mono' : 'is-color'}`}
          >
            <div className="vf-canvas-mount">
              {/* Outer Concentric Optical Barrel: Dual Counter-Rotating Orbital Arcs & Calibrated Aperture Dial */}
              <div className="vf-lens-bezel" aria-hidden="true">
                <svg
                  className="vf-lens-orbit-outer-svg"
                  viewBox="0 0 400 400"
                  fill="none"
                  focusable="false"
                >
                  {/* Outermost segmented orbital arcs */}
                  <circle
                    cx="200"
                    cy="200"
                    r="198"
                    className="vf-arc-outer"
                    strokeDasharray="165 72 95 62 210 98 118 65"
                  />
                </svg>

                <svg
                  className="vf-lens-orbit-mid-svg"
                  viewBox="0 0 400 400"
                  fill="none"
                  focusable="false"
                >
                  {/* Counter-rotating middle optical barrel arc */}
                  <circle
                    cx="200"
                    cy="200"
                    r="193"
                    className="vf-arc-mid"
                    strokeDasharray="240 120 140 85 180 140"
                  />
                </svg>

                {/* Machined Anodized Collar + Aperture Calibration Ring + Curved Engraved Telemetry */}
                <svg
                  className="vf-lens-dial-svg"
                  viewBox="0 0 400 400"
                  fill="none"
                  focusable="false"
                >
                  {/* Anodized inner optical collar framing the 85.5% glass aperture (r=171..190) */}
                  <circle cx="200" cy="200" r="180.5" className="vf-lens-collar" />
                  <circle cx="200" cy="200" r="190" className="vf-lens-collar-outer-edge" />

                  {/* Upper 240° calibration ticks (leaves bottom collar clean for engraved telemetry) */}
                  <path
                    d="M 41.95 291.25 A 182.5 182.5 0 1 1 358.05 291.25"
                    className="vf-dial-ticks"
                    strokeDasharray="1.5 22.389"
                  />

                  {/* Top, Left, and Right cardinal alignment indices */}
                  <line x1="200" y1="6" x2="200" y2="14" className="vf-dial-cardinal" />
                  <line x1="394" y1="200" x2="386" y2="200" className="vf-dial-cardinal" />
                  <line x1="6" y1="200" x2="14" y2="200" className="vf-dial-cardinal" />
                </svg>

                {/* Fixed Curved Optical Telemetry Engraved Directly Inside Bottom Lens Collar */}
                <svg
                  className="vf-lens-engraving-svg"
                  viewBox="0 0 400 400"
                  fill="none"
                  focusable="false"
                >
                  <defs>
                    <path
                      id={telemetryArcId}
                      d="M 37.54 286.38 A 184 184 0 0 0 362.46 286.38"
                    />
                  </defs>
                  <text className="vf-engraved-text">
                    <textPath href={`#${telemetryArcId}`} startOffset="50%" textAnchor="middle">
                      <tspan className="vf-engraved-focal">
                        35MM · {focusLocked ? 'f/1.4 DOF' : 'f/2.8'}
                      </tspan>
                      <tspan className="vf-engraved-sep">  /  </tspan>
                      <tspan className={`vf-engraved-mode ${focusLocked ? 'is-locked' : ''}`}>
                        {focusLocked ? 'AF-LOCK' : 'AF-C'}
                      </tspan>
                    </textPath>
                  </text>
                </svg>

                <span className="vf-lens-rim-ring"></span>
              </div>

              {/* Interactive 1:1 Circular Optical Glass Aperture */}
              <div
                ref={frameRef}
                className={`vf-canvas ${shutterFlash ? 'is-shutter' : ''}`}
                style={portraitStyleVars}
                role="button"
                tabIndex={0}
                aria-pressed={focusLocked}
                aria-label={
                  currentLang === 'ar'
                    ? 'معاينة عدسة المصورة — اضغط لتفعيل عزل الخلفية f/1.4 وتثبيت التركيز'
                    : 'Photographer optical lens portrait — activate to toggle f/1.4 depth of field'
                }
                onPointerMove={handlePointerMove}
                onPointerLeave={handlePointerLeave}
                onClick={toggleFocusLock}
                onKeyDown={handleKeyDown}
              >
                <img
                  src={portraitSrc}
                  alt={
                    currentLang === 'ar'
                      ? 'إنعام علي عثمان — مصورة وثائقية'
                      : 'Enaam Ali Osman — Documentary Photographer'
                  }
                  className="vf-photo-img"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (target.src !== FALLBACK_IMAGE_URL) {
                      target.onerror = null;
                      target.src = FALLBACK_IMAGE_URL;
                    }
                  }}
                />

                {/* One-Shot Living Darkroom Reveal Curtain (B&W -> Color sweep on first scroll sight) */}
                {isRevealingDarkroom && (
                  <>
                    <div className="vf-darkroom-curtain" aria-hidden="true">
                      <img
                        src={portraitSrc}
                        alt=""
                        className="vf-photo-img vf-curtain-mono-img"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <span className="vf-curtain-beam" aria-hidden="true"></span>
                  </>
                )}

                {/* True f/1.4 Shallow Depth-of-Field Bokeh Layer */}
                <div className="vf-bokeh-dof" aria-hidden="true"></div>

                {/* Subtle Authentic Analog Film Grain Texture */}
                <div className="vf-film-grain" aria-hidden="true"></div>

                {/* Clean Edge Tonal Falloff (Bright Unobstructed Portrait) */}
                <div className="vf-vignette" aria-hidden="true"></div>

                {/* Dynamic Pointer-Tracked Coated Lens Glass Reflection */}
                <div className="vf-specular-sheen" aria-hidden="true"></div>

                {/* AR Optical Coating Light Sweep on Focus Lock */}
                <div className="vf-glass-glint" aria-hidden="true"></div>

                {/* Delicate Concentric Rangefinder Reticle Inside Glass */}
                <div className="vf-thirds-grid" aria-hidden="true">
                  <span className="vf-reticle-circle"></span>
                  <span className="vf-axis-tick vf-axis-n"></span>
                  <span className="vf-axis-tick vf-axis-s"></span>
                  <span className="vf-axis-tick vf-axis-w"></span>
                  <span className="vf-axis-tick vf-axis-e"></span>
                </div>

                {/* Transient 0.9s Eye-AF Acquisition Lock on Face */}
                <div className="vf-hud" aria-hidden="true">
                  <div className="vf-eye-af">
                    <span className="vf-eye-corner vf-ec-tl"></span>
                    <span className="vf-eye-corner vf-ec-tr"></span>
                    <span className="vf-eye-corner vf-ec-bl"></span>
                    <span className="vf-eye-corner vf-ec-br"></span>
                  </div>
                </div>

                {/* Mechanical Shutter Exposure Flash Layer */}
                <div className="vf-shutter-veil" aria-hidden="true"></div>
              </div>
            </div>

            {/* Single Unified Compact Control Bar: Optical f/1.4 Focus Trigger + Film Look Switch */}
            {(layout.featureSwitches?.showAboutLensFocus !== false ||
              layout.featureSwitches?.showAboutFilmSwitch !== false) && (
              <div className="vf-controls-bar">
                {layout.featureSwitches?.showAboutLensFocus !== false && (
                  <button
                    type="button"
                    className={`vf-focus-cue ${focusLocked ? 'is-locked' : ''}`}
                    aria-pressed={focusLocked}
                    onClick={toggleFocusLock}
                  >
                    <i
                      className={`fas ${focusLocked ? 'fa-crosshairs' : 'fa-bullseye'}`}
                      aria-hidden="true"
                    ></i>
                    <span>
                      {focusLocked ? t.about_focus_reset_btn : t.about_focus_btn}
                    </span>
                  </button>
                )}

                {layout.featureSwitches?.showAboutFilmSwitch !== false && (
                  <div className="vf-darkroom-group">
                    <span className="vf-darkroom-label">
                      <i className="fas fa-adjust" aria-hidden="true"></i>
                      <span className="vf-darkroom-label-text">{t.about_film_label}</span>
                    </span>

                    <div
                      className="vf-seg-track"
                      role="group"
                      aria-label={
                        currentLang === 'ar'
                          ? 'تبديل نمط الصورة بين الألوان والأبيض والأسود'
                          : 'Switch portrait between Color and B&W'
                      }
                    >
                      <button
                        type="button"
                        className={`vf-seg-btn ${filmMode === 'color' ? 'is-active' : ''}`}
                        aria-pressed={filmMode === 'color'}
                        onClick={() => handleFilmModeChange('color')}
                      >
                        {t.about_film_color}
                      </button>
                      <button
                        type="button"
                        className={`vf-seg-btn ${filmMode === 'mono' ? 'is-active' : ''}`}
                        aria-pressed={filmMode === 'mono'}
                        onClick={() => handleFilmModeChange('mono')}
                      >
                        {t.about_film_mono}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Clean Unboxed Museum Colophon */}
            <figcaption className="vf-colophon">
              <div className="vf-colophon-top">
                <div className="vf-colophon-identity">
                  <span className="vf-colophon-name">{artistName}</span>
                  <span className="vf-colophon-sep" aria-hidden="true">
                    /
                  </span>
                  <span className="vf-colophon-role">{artistRole}</span>
                </div>
                <span className="vf-colophon-plate">
                  {platePrefix} · {plateNum}
                </span>
              </div>
            </figcaption>
          </figure>
        </div>

        <div className="about-content reveal active">
          <h3>{t.about_heading}</h3>
          <p>{t.about_p1}</p>
          <p>{t.about_p2}</p>
          {layout.featureSwitches?.showAboutStats !== false && (() => {
            const rawStats = catalog.aboutStats ?? DEFAULT_CATALOG_CONFIG.aboutStats ?? [];
            const visibleStats = rawStats.filter((item) => item.visible !== false);
            if (visibleStats.length === 0) return null;

            const legacyKeyMap: Record<string, { val: keyof typeof t; label: keyof typeof t }> = {
              'stat-years': { val: 'stat_years_val', label: 'stat_years' },
              'stat-projects': { val: 'stat_projects_val', label: 'stat_projects' },
              'stat-workshops': { val: 'stat_workshops_val', label: 'stat_workshops' },
            };

            return (
              <div className="about-stats">
                {visibleStats.map((stat) => {
                  const defaultMatch = DEFAULT_CATALOG_CONFIG.aboutStats?.find(
                    (d) => d.id === stat.id
                  );
                  const legacy = legacyKeyMap[stat.id];
                  const langOverrides = content[currentLang] || {};
                  const valText =
                    legacy &&
                    defaultMatch &&
                    (isAr ? stat.valueAr === defaultMatch.valueAr : stat.valueEn === defaultMatch.valueEn) &&
                    langOverrides[legacy.val]
                      ? langOverrides[legacy.val]
                      : isAr
                      ? stat.valueAr
                      : stat.valueEn;
                  const labelText =
                    legacy &&
                    defaultMatch &&
                    (isAr ? stat.labelAr === defaultMatch.labelAr : stat.labelEn === defaultMatch.labelEn) &&
                    langOverrides[legacy.label]
                      ? langOverrides[legacy.label]
                      : isAr
                      ? stat.labelAr
                      : stat.labelEn;

                  return (
                    <div key={stat.id} className="stat-item">
                      <h4>{valText}</h4>
                      <span>{labelText}</span>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </div>
    </section>
  );
};
