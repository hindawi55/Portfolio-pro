import React, { useEffect, useRef } from 'react';
import { Language } from '../../types';
import {
  ARABIC_FONTS,
  CustomFontSelection,
  DEFAULT_CUSTOM_FONTS,
  ENGLISH_FONTS,
  SiteThemeConfig,
  TYPOGRAPHY_PAIRING_PRESETS,
} from '../../data/themePresets';
import {
  evaluateFontHarmony,
  findFontEntry,
  suggestFontPairings,
} from '../../utils/designEngine';

interface AdminTypographyStudioSectionProps {
  currentLang: Language;
  draft: SiteThemeConfig;
  applyDraftLive: (next: SiteThemeConfig) => void;
}

const FontPreviewSpecimen: React.FC<{
  displayFont: string;
  bodyFont: string;
  title: string;
  body: string;
  dir: 'rtl' | 'ltr';
}> = ({ displayFont, bodyFont, title, body, dir }) => {
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const bodyRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    if (titleRef.current) titleRef.current.style.fontFamily = displayFont;
    if (bodyRef.current) bodyRef.current.style.fontFamily = bodyFont;
  }, [displayFont, bodyFont]);

  return (
    <div className="admin-font-specimen-card" dir={dir}>
      <h4 ref={titleRef} className="admin-font-specimen-title">
        {title}
      </h4>
      <p ref={bodyRef} className="admin-font-specimen-body">
        {body}
      </p>
    </div>
  );
};

export const AdminTypographyStudioSection: React.FC<AdminTypographyStudioSectionProps> = ({
  currentLang,
  draft,
  applyDraftLive,
}) => {
  const isAr = currentLang === 'ar';
  const isCustomMode = Boolean(draft.customFonts);

  const customFonts: CustomFontSelection = draft.customFonts || DEFAULT_CUSTOM_FONTS;
  const harmony = evaluateFontHarmony(customFonts);

  const dispArEntry = findFontEntry(customFonts.displayAr) || ARABIC_FONTS[0];
  const bodyArEntry = findFontEntry(customFonts.bodyAr) || ARABIC_FONTS[0];
  const dispEnEntry = findFontEntry(customFonts.displayEn) || ENGLISH_FONTS[0];
  const bodyEnEntry = findFontEntry(customFonts.bodyEn) || ENGLISH_FONTS[1];

  const arSuggestions = suggestFontPairings(customFonts.displayAr);
  const enSuggestions = suggestFontPairings(customFonts.displayEn);

  const updateCustomFont = (patch: Partial<CustomFontSelection>) => {
    applyDraftLive({
      ...draft,
      customFonts: {
        ...customFonts,
        ...patch,
      },
    });
  };

  const handleAutoPairFromDisplay = (lang: 'ar' | 'en', displayFontId: string) => {
    const { sameLangPartners, crossLangPartners } = suggestFontPairings(displayFontId);
    if (lang === 'ar') {
      updateCustomFont({
        displayAr: displayFontId,
        bodyAr: sameLangPartners[0]?.id || customFonts.bodyAr,
        displayEn: crossLangPartners[0]?.id || customFonts.displayEn,
      });
    } else {
      updateCustomFont({
        displayEn: displayFontId,
        bodyEn: sameLangPartners[0]?.id || customFonts.bodyEn,
        displayAr: crossLangPartners[0]?.id || customFonts.displayAr,
      });
    }
  };

  return (
    <div className="admin-panel-stack">
      {/* 1. Quick Harmonized Pairings */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'منظومة الخطوط الثنائية المتجانسة (Presets)'
                : 'Curated Bilingual Typography Pairings'}
            </h3>
            <p>
              {isAr
                ? 'اختيارات جاهزة ومتوازنة بين العربية والإنجليزية، أو خصّص كل خط من المكتبة مع اقتراح التجانس الذكي أدناه.'
                : 'Pre-calibrated Arabic & English combinations, or compose a custom pairing with smart matching below.'}
            </p>
          </div>
          {isCustomMode && (
            <button
              type="button"
              className="admin-btn-ghost admin-btn-sm"
              onClick={() => applyDraftLive({ ...draft, customFonts: undefined })}
            >
              <i className="fas fa-undo" aria-hidden="true"></i>
              <span>{isAr ? 'العودة للتشكيلات الجاهزة' : 'Use Quick Preset'}</span>
            </button>
          )}
        </div>

        <div className="admin-typo-grid">
          {TYPOGRAPHY_PAIRING_PRESETS.map((pair) => {
            const isSelected = !isCustomMode && draft.typographyId === pair.id;
            return (
              <button
                key={pair.id}
                type="button"
                className={`admin-typo-card ${isSelected ? 'active' : ''}`}
                onClick={() =>
                  applyDraftLive({
                    ...draft,
                    typographyId: pair.id,
                    customFonts: undefined,
                  })
                }
              >
                <div className="admin-typo-head">
                  <strong>{isAr ? pair.nameAr : pair.nameEn}</strong>
                  {isSelected && <i className="fas fa-check-circle text-gold" aria-hidden="true"></i>}
                </div>
                <p className="admin-typo-desc">
                  {isAr ? pair.descriptionAr : pair.descriptionEn}
                </p>
                <div className="admin-typo-specimen">
                  <span>أبجد هوز · العنوان</span>
                  <span>Aa Bb · Display</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Custom Font Library + Smart Auto-Pairing Suggester */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'مكتبة الخطوط والمُقترِح الذكي للتناسق (Auto-Pairer)'
                : 'Font Library & Smart Harmony Suggester'}
            </h3>
            <p>
              {isAr
                ? 'اختر خط العنوان وسيقترح المحرك تلقائياً أنسب خط قراءة له باللغة نفسها وباللغة المقابلة مع تقييم التوافق.'
                : 'Pick any display typeface and let the engine suggest matching body and cross-language partners with harmony scoring.'}
            </p>
          </div>
          <div className={`admin-wcag-pill ${harmony.score >= 85 ? 'grade-aaa' : 'grade-low'}`}>
            <i className="fas fa-font" aria-hidden="true"></i>
            <span>
              {isAr ? `درجة التجانس: ${harmony.score}%` : `Harmony: ${harmony.score}%`}
            </span>
          </div>
        </div>

        <div className="admin-harmony-note">
          <i className="fas fa-sparkles" aria-hidden="true"></i>
          <span>{isAr ? harmony.noteAr : harmony.noteEn}</span>
        </div>

        <div className="admin-form-grid">
          {/* Arabic Display + Body */}
          <div className="admin-field">
            <label htmlFor="fontDisplayAr">
              {isAr ? 'خط العناوين العربية (Display AR)' : 'Arabic Display Font'}
            </label>
            <select
              id="fontDisplayAr"
              value={customFonts.displayAr}
              onChange={(e) => updateCustomFont({ displayAr: e.target.value })}
            >
              {ARABIC_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {isAr ? f.nameAr : f.name} ({f.personality})
                </option>
              ))}
            </select>
            <div className="admin-inline-actions">
              <button
                type="button"
                className="admin-preset-chip"
                onClick={() => handleAutoPairFromDisplay('ar', customFonts.displayAr)}
              >
                <i className="fas fa-wand-magic-sparkles" aria-hidden="true"></i>{' '}
                <span>
                  {isAr
                    ? `اقترح وتبنّ المتجانس (${arSuggestions.sameLangPartners[0]?.nameAr || 'Cairo'})`
                    : `Auto-Pair (${arSuggestions.sameLangPartners[0]?.name || 'Cairo'})`}
                </span>
              </button>
            </div>
          </div>

          <div className="admin-field">
            <label htmlFor="fontBodyAr">
              {isAr ? 'خط القراءة والفقرات العربية (Body AR)' : 'Arabic Reading Body Font'}
            </label>
            <select
              id="fontBodyAr"
              value={customFonts.bodyAr}
              onChange={(e) => updateCustomFont({ bodyAr: e.target.value })}
            >
              {ARABIC_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {isAr ? f.nameAr : f.name} ({f.role})
                </option>
              ))}
            </select>
            <small className="admin-row-meta">
              {isAr ? 'متجانس مقترح:' : 'Suggested:'}{' '}
              {arSuggestions.sameLangPartners.map((p) => (isAr ? p.nameAr : p.name)).join(' · ')}
            </small>
          </div>

          {/* English Display + Body */}
          <div className="admin-field">
            <label htmlFor="fontDisplayEn">
              {isAr ? 'خط العناوين الإنجليزية (Display EN)' : 'English Display Font'}
            </label>
            <select
              id="fontDisplayEn"
              value={customFonts.displayEn}
              onChange={(e) => updateCustomFont({ displayEn: e.target.value })}
            >
              {ENGLISH_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.personality})
                </option>
              ))}
            </select>
            <div className="admin-inline-actions">
              <button
                type="button"
                className="admin-preset-chip"
                onClick={() => handleAutoPairFromDisplay('en', customFonts.displayEn)}
              >
                <i className="fas fa-wand-magic-sparkles" aria-hidden="true"></i>{' '}
                <span>
                  {isAr
                    ? `اقترح وتبنّ المتجانس (${enSuggestions.sameLangPartners[0]?.name || 'Inter'})`
                    : `Auto-Pair (${enSuggestions.sameLangPartners[0]?.name || 'Inter'})`}
                </span>
              </button>
            </div>
          </div>

          <div className="admin-field">
            <label htmlFor="fontBodyEn">
              {isAr ? 'خط القراءة والفقرات الإنجليزية (Body EN)' : 'English Reading Body Font'}
            </label>
            <select
              id="fontBodyEn"
              value={customFonts.bodyEn}
              onChange={(e) => updateCustomFont({ bodyEn: e.target.value })}
            >
              {ENGLISH_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.role})
                </option>
              ))}
            </select>
            <small className="admin-row-meta">
              {isAr ? 'متجانس مقترح:' : 'Suggested:'}{' '}
              {enSuggestions.sameLangPartners.map((p) => p.name).join(' · ')}
            </small>
          </div>
        </div>

        {/* Live Bilingual Font Specimen Comparison */}
        <div className="admin-font-specimens-grid">
          <FontPreviewSpecimen
            dir="rtl"
            displayFont={dispArEntry.cssFamily}
            bodyFont={bodyArEntry.cssFamily}
            title="معاينة عنوان توثيقي عربي"
            body="هذا النص يوضح تباين خط العناوين مع خط القراءة والفقرات المتجانس مع الحفاظ على وضوح التشكيل."
          />
          <FontPreviewSpecimen
            dir="ltr"
            displayFont={dispEnEntry.cssFamily}
            bodyFont={bodyEnEntry.cssFamily}
            title="DOCUMENTARY HEADLINE SPECIMEN"
            body="This reading paragraph demonstrates display-to-body optical contrast and comfortable editorial legibility."
          />
        </div>
      </section>
    </div>
  );
};
