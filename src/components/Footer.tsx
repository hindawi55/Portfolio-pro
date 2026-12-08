import React from 'react';
import { Language } from '../types';
import { useSiteCMS } from '../context/SiteCMSContext';
import { SiteSectionId } from '../types/cms';

interface FooterProps {
  currentLang: Language;
  onOpenCVDossier?: () => void;
  onOpenClientPortal?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  currentLang,
  onOpenCVDossier,
  onOpenClientPortal,
}) => {
  const { layout, seo, getTranslation } = useSiteCMS();
  const t = getTranslation(currentLang);

  const rawBrandText = currentLang === 'ar' ? layout.brandNameAr : layout.brandNameEn;
  const brandText =
    typeof rawBrandText === 'string' && rawBrandText.trim()
      ? rawBrandText
      : currentLang === 'ar'
      ? 'إنعام عثمان'
      : 'ENAAM OSMAN';
  const brandParts = brandText.trim().split(/\s+/);
  const firstWord = brandParts[0] || (currentLang === 'ar' ? 'إنعام' : 'ENAAM');
  const restWords = brandParts.slice(1).join(' ');

  const hiddenSections = Array.isArray(layout.hiddenSections) ? layout.hiddenSections : [];
  const isSectionVisible = (id: SiteSectionId) => !hiddenSections.includes(id);

  const handleQuickNav = (e: React.MouseEvent<HTMLAnchorElement>, selector: string) => {
    e.preventDefault();
    if (selector === '#cv' && onOpenCVDossier) {
      onOpenCVDossier();
      return;
    }
    const target = document.querySelector(selector);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleScrollTop = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  return (
    <footer className="footer" id="footer">
      <div className="footer-container">
        {/* Band 1: Brand Identity + Desktop Editorial Navigation + Social Channels */}
        <div className="footer-main">
          <div className="footer-brand-col">
            <a
              href="#home"
              onClick={(e) => handleQuickNav(e, '#home')}
              className="footer-logo"
            >
              {firstWord} {restWords && <span>{restWords}</span>}
            </a>
            <p className="footer-tagline">{t.footer_tagline}</p>
          </div>

          <nav
            className="footer-nav"
            aria-label={currentLang === 'ar' ? 'روابط سريعة' : 'Quick navigation'}
          >
            {isSectionVisible('about') && (
              <a href="#about" onClick={(e) => handleQuickNav(e, '#about')}>
                {t.nav_about}
              </a>
            )}
            {layout.showCvButton && isSectionVisible('cv') && (
              <a href="#cv" onClick={(e) => handleQuickNav(e, '#cv')}>
                {t.nav_cv}
              </a>
            )}
            {isSectionVisible('portfolio') && (
              <a href="#portfolio" onClick={(e) => handleQuickNav(e, '#portfolio')}>
                {t.nav_portfolio}
              </a>
            )}
            {isSectionVisible('mission') && (
              <a href="#mission" onClick={(e) => handleQuickNav(e, '#mission')}>
                {t.nav_mission}
              </a>
            )}
            {isSectionVisible('services') && (
              <a href="#services" onClick={(e) => handleQuickNav(e, '#services')}>
                {t.nav_services}
              </a>
            )}
            {isSectionVisible('contact') && (
              <a href="#contact" onClick={(e) => handleQuickNav(e, '#contact')}>
                {t.nav_contact}
              </a>
            )}
            {layout.showClientPortalButton && onOpenClientPortal && (
              <button
                type="button"
                className="footer-client-portal-link"
                onClick={onOpenClientPortal}
              >
                <i
                  className={`fas ${layout.uiCustomization?.footerPortalBtnIcon || 'fa-key'}`}
                  aria-hidden="true"
                ></i>
                <span>{t.footer_client_access || t.nav_client_portal}</span>
              </button>
            )}
          </nav>

          {layout.featureSwitches?.showFooterSocials !== false && (
            <div className="footer-social">
              {seo.instagramUrl?.trim() && (
                <a
                  href={seo.instagramUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                >
                  <i className="fab fa-instagram" aria-hidden="true"></i>
                </a>
              )}
              {seo.facebookUrl?.trim() && (
                <a
                  href={seo.facebookUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                >
                  <i className="fab fa-facebook-f" aria-hidden="true"></i>
                </a>
              )}
              {seo.linkedinUrl?.trim() && (
                <a
                  href={seo.linkedinUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                >
                  <i className="fab fa-linkedin-in" aria-hidden="true"></i>
                </a>
              )}
              {seo.contactEmail?.trim() && (
                <a href={`mailto:${seo.contactEmail.trim()}`} aria-label="Email">
                  <i className="fas fa-envelope" aria-hidden="true"></i>
                </a>
              )}
            </div>
          )}
        </div>

        {/* Band 2: Compact Copyright Colophon + Integrated Back-to-Top Anchor */}
        <div className="footer-bottom">
          <p className="footer-copy">{t.footer_copy}</p>

          {layout.featureSwitches?.showFooterBackToTop !== false && (
            <button
              type="button"
              className="footer-back-top"
              onClick={handleScrollTop}
              aria-label={t.footer_back_top}
            >
              <span>{t.footer_back_top}</span>
              <i className="fas fa-arrow-up" aria-hidden="true"></i>
            </button>
          )}
        </div>
      </div>
    </footer>
  );
};
