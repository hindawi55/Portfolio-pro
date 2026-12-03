import React, { useState } from 'react';
import { Language } from '../types';
import { useSiteCMS } from '../context/SiteCMSContext';
import { safeRunAsync } from '../utils/errorDiagnostics';
import { downloadCVAsPdf } from '../utils/cvPdfGenerator';

interface CVSectionProps {
  currentLang: Language;
  onOpenFullDossier: () => void;
  onShowToast?: (message: string) => void;
}

export const CVSection: React.FC<CVSectionProps> = ({
  currentLang,
  onOpenFullDossier,
  onShowToast,
}) => {
  const { cvDossier, layout, seo, getTranslation } = useSiteCMS();
  const [isExporting, setIsExporting] = useState(false);
  const t = getTranslation(currentLang);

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
          currentLang === 'ar'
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
    <section className="section cv-section" id="cv">
      <div className="section-header reveal active">
        <div className="section-label">{t.cv_label}</div>
        <h2 className="section-title">{t.cv_title}</h2>
        <p className="section-desc">{t.cv_desc}</p>
      </div>

      <div className="cv-executive-container">
        {/* 4 Core Pillars of Executive Credentials */}
        <div className="cv-summary-grid">
          {/* Pillar 1: Education */}
          <div className="cv-summary-card">
            <div className="summary-card-header">
              <div className="summary-icon-box">
                <i className="fas fa-graduation-cap"></i>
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
                <i className="fas fa-award"></i>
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
                <i className="fas fa-camera"></i>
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
                <i className="fas fa-handshake"></i>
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

        {/* Master Action Banner to open Full Dossier */}
        <div className="cv-open-banner">
          <div className="banner-left">
            <div className="banner-icon">
              <i className="fas fa-file-contract"></i>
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
              <i className="fas fa-file-contract"></i>
              <span>{t.cv_banner_btn_open}</span>
            </button>
            <button
              type="button"
              className="btn btn-outline cv-btn-pdf"
              onClick={handleDownloadPdf}
              disabled={isExporting}
              title={t.cv_banner_btn_pdf}
            >
              <i className={`fas ${isExporting ? 'fa-spinner fa-spin' : 'fa-download'}`}></i>
              <span>
                {isExporting ? t.cv_banner_btn_pdf_loading : t.cv_banner_btn_pdf}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
