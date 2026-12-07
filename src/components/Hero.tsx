import React, { useEffect, useRef } from 'react';
import { Language } from '../types';
import { useSiteCMS } from '../context/SiteCMSContext';
import { resolveAssetUrl } from '../utils/assets';

interface HeroProps {
  currentLang: Language;
}

export const Hero: React.FC<HeroProps> = ({ currentLang }) => {
  const { getTranslation, layout } = useSiteCMS();
  const t = getTranslation(currentLang);
  const bgRef = useRef<HTMLDivElement>(null);

  const heroBgSrc = layout.heroBgUrl?.trim() ? resolveAssetUrl(layout.heroBgUrl.trim()) : '';
  const heroBgOpacity =
    typeof layout.heroBgOpacity === 'number'
      ? Math.min(0.88, Math.max(0.1, layout.heroBgOpacity))
      : 0.36;

  useEffect(() => {
    if (bgRef.current) {
      bgRef.current.style.setProperty('--hero-bg-opacity', String(heroBgOpacity));
    }
  }, [heroBgOpacity]);

  const scrollTo = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.querySelector(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="hero" id="home">
      <div ref={bgRef} className={`hero-bg ${heroBgSrc ? 'has-custom-photo' : ''}`}>
        {heroBgSrc && (
          <img
            src={heroBgSrc}
            alt=""
            aria-hidden="true"
            className="hero-bg-photo"
            referrerPolicy="no-referrer"
          />
        )}
        <div className="hero-grid"></div>
      </div>
      <div className="hero-content">
        <div className="hero-label">{t.hero_label}</div>
        <h1 className="hero-title">
          <span className="highlight">{t.hero_name_ar}</span> <span>{t.hero_name_en}</span>
        </h1>
        <p className="hero-subtitle">{t.hero_subtitle}</p>
        <div className="hero-cta">
          <a
            href="#portfolio"
            onClick={(e) => scrollTo(e, '#portfolio')}
            className="btn btn-primary"
          >
            <i className="fas fa-images"></i>
            <span>{t.btn_works}</span>
          </a>
          <a
            href="#contact"
            onClick={(e) => scrollTo(e, '#contact')}
            className="btn btn-outline"
          >
            <i className="fas fa-envelope"></i>
            <span>{t.btn_contact}</span>
          </a>
        </div>
      </div>
      <div className="hero-scroll">
        <span>{t.scroll}</span>
        <div className="scroll-line"></div>
      </div>
    </section>
  );
};
