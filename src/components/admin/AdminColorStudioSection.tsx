import React, { useEffect, useRef, useState } from 'react';
import { Language } from '../../types';
import {
  COLOR_PALETTE_PRESETS,
  HarmonyStrategy,
  SiteThemeConfig,
} from '../../data/themePresets';
import { generateHarmonized603010Palette } from '../../utils/designEngine';
import { getContrastRatio } from '../../utils/themeEngine';

interface AdminColorStudioSectionProps {
  currentLang: Language;
  draft: SiteThemeConfig;
  applyDraftLive: (next: SiteThemeConfig) => void;
}

const SwatchDot: React.FC<{ hex: string; className?: string }> = ({ hex, className = 'admin-swatch-dot' }) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.style.backgroundColor = hex;
    }
  }, [hex]);
  return <span ref={ref} className={className} />;
};

export const AdminColorStudioSection: React.FC<AdminColorStudioSectionProps> = ({
  currentLang,
  draft,
  applyDraftLive,
}) => {
  const isAr = currentLang === 'ar';
  const [modeFilter, setModeFilter] = useState<'all' | 'dark' | 'light'>('all');
  const [seedHex, setSeedHex] = useState<string>(
    draft.customPalette?.seedHex || draft.customAccent || '#e2b170'
  );
  const [genMode, setGenMode] = useState<'dark' | 'light'>(
    draft.customPalette?.mode || 'dark'
  );
  const [genHarmony, setGenHarmony] = useState<HarmonyStrategy>(
    draft.customPalette?.harmony || 'analogous'
  );

  const isCustomPaletteActive =
    draft.paletteId === 'custom-603010' && Boolean(draft.customPalette?.tokens);
  const activePreset =
    COLOR_PALETTE_PRESETS.find((p) => p.id === draft.paletteId) || COLOR_PALETTE_PRESETS[0];

  const activeTokens = isCustomPaletteActive
    ? draft.customPalette!.tokens
    : activePreset.tokens;

  const effectiveAccent = draft.customAccent || activeTokens.accent;
  const accentContrast = getContrastRatio(effectiveAccent, activeTokens.bgCard);
  const textContrast = getContrastRatio(activeTokens.textPrimary, activeTokens.bgCard);
  const contrastGrade =
    accentContrast >= 7 ? 'AAA' : accentContrast >= 4.5 ? 'AA' : 'LOW';

  const visiblePresets = COLOR_PALETTE_PRESETS.filter((p) =>
    modeFilter === 'all' ? true : p.mode === modeFilter
  );

  const handleGeneratePalette = (
    nextSeed = seedHex,
    nextMode = genMode,
    nextHarmony = genHarmony
  ) => {
    const generated = generateHarmonized603010Palette(nextSeed, nextMode, nextHarmony);
    applyDraftLive({
      ...draft,
      paletteId: 'custom-603010',
      customAccent: undefined,
      customPalette: generated,
    });
  };

  return (
    <div className="admin-panel-stack">
      {/* 60-30-10 Live Allocation Bar + WCAG Guard */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'منظومة الألوان المتجانسة (معيار 60 / 30 / 10 العالمي)'
                : 'Harmonized 60-30-10 Color Architecture'}
            </h3>
            <p>
              {isAr
                ? 'توزيع هندسي متوازن: 60% للخلفيات المريحة، 30% للبطاقات والحاويات، و10% للون التمييز والأزرار الرئيسية.'
                : 'Proportional visual hierarchy: 60% dominant surfaces, 30% secondary cards, and 10% focal accent.'}
            </p>
          </div>
          <div className={`admin-wcag-pill grade-${contrastGrade.toLowerCase()}`}>
            <i className="fas fa-universal-access" aria-hidden="true"></i>
            <span>
              WCAG {contrastGrade} ({accentContrast}:1 · {isAr ? 'النص' : 'Ink'} {textContrast}:1)
            </span>
          </div>
        </div>

        <div className="admin-603010-bar" aria-label={isAr ? 'توزيع 60-30-10 الفعلي' : 'Live 60-30-10 split'}>
          <div className="admin-603010-seg is-60">
            <SwatchDot hex={activeTokens.bgDark} className="admin-603010-dot" />
            <div>
              <strong>60% · {isAr ? 'الأساس' : 'Dominant'}</strong>
              <code dir="ltr">{activeTokens.bgDark.toUpperCase()}</code>
            </div>
          </div>
          <div className="admin-603010-seg is-30">
            <SwatchDot hex={activeTokens.bgCard} className="admin-603010-dot" />
            <div>
              <strong>30% · {isAr ? 'البطاقات' : 'Secondary'}</strong>
              <code dir="ltr">{activeTokens.bgCard.toUpperCase()}</code>
            </div>
          </div>
          <div className="admin-603010-seg is-10">
            <SwatchDot hex={effectiveAccent} className="admin-603010-dot" />
            <div>
              <strong>10% · {isAr ? 'التمييز' : 'Accent CTA'}</strong>
              <code dir="ltr">{effectiveAccent.toUpperCase()}</code>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="admin-pill-strip">
          {(
            [
              { id: 'all', ar: `كل اللوحات (${COLOR_PALETTE_PRESETS.length})`, en: `All Palettes (${COLOR_PALETTE_PRESETS.length})` },
              { id: 'dark', ar: 'لوحات داكنة (Darkroom)', en: 'Darkroom Themes' },
              { id: 'light', ar: 'لوحات نهارية (Daylight)', en: 'Daylight Editorial' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              className={`admin-sub-pill ${modeFilter === f.id ? 'active' : ''}`}
              onClick={() => setModeFilter(f.id)}
            >
              {isAr ? f.ar : f.en}
            </button>
          ))}
        </div>

        <div className="admin-palette-grid">
          {visiblePresets.map((preset) => {
            const isSelected = draft.paletteId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className={`admin-palette-card ${isSelected ? 'active' : ''}`}
                onClick={() =>
                  applyDraftLive({
                    ...draft,
                    paletteId: preset.id,
                    customAccent: undefined,
                    customPalette: undefined,
                  })
                }
              >
                <div className="admin-swatch-row">
                  {preset.swatches.map((hex, i) => (
                    <SwatchDot key={i} hex={hex} />
                  ))}
                  <span className="admin-mode-chip">
                    {preset.mode === 'dark'
                      ? isAr
                        ? 'داكن'
                        : 'Dark'
                      : isAr
                      ? 'نهاري'
                      : 'Daylight'}
                  </span>
                </div>
                <strong className="admin-palette-name">
                  {isAr ? preset.nameAr : preset.nameEn}
                </strong>
              </button>
            );
          })}
        </div>

        {/* Fine-Tune Accent Override */}
        <div className="admin-custom-accent-row">
          <label className="admin-accent-label" htmlFor="customAccentPicker">
            <span>{isAr ? 'ضبط دقيق للون الـ 10% (Accent):' : 'Fine-Tune 10% Brand Accent:'}</span>
            <input
              id="customAccentPicker"
              type="color"
              value={effectiveAccent}
              onChange={(e) => applyDraftLive({ ...draft, customAccent: e.target.value })}
              className="admin-color-input"
            />
            <code dir="ltr">{effectiveAccent.toUpperCase()}</code>
          </label>

          {draft.customAccent && (
            <button
              type="button"
              className="admin-btn-ghost admin-btn-sm"
              onClick={() => applyDraftLive({ ...draft, customAccent: undefined })}
            >
              {isAr ? 'استعادة لون اللوحة' : 'Reset Accent'}
            </button>
          )}
        </div>

        {contrastGrade === 'LOW' && (
          <div className="admin-alert-warn" role="alert">
            <i className="fas fa-exclamation-circle" aria-hidden="true"></i>
            <span>
              {isAr
                ? 'تحذير التباين (WCAG): اللون المختار منخفض التباين مقابل خلفية البطاقة. يُنصح بتفتيحه أو تغميقه.'
                : 'WCAG Contrast Warning: Selected accent has low contrast against the card surface.'}
            </span>
          </div>
        )}
      </section>

      {/* Single-Color Algorithmic 60-30-10 Palette Generator */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'مولّد المنظومة اللونية من لون واحد (Smart 60-30-10 Generator)'
                : 'Single-Color 60-30-10 Algorithmic Generator'}
            </h3>
            <p>
              {isAr
                ? 'اختر لون الهوية الأساسي فقط، وسيقوم المحرك ببناء لوحة ألوان متكاملة تلقائياً بنسبة 60-30-10 متوافقة مع التباين القياسي.'
                : 'Pick a single brand seed color and let the color engine derive balanced dark/light surfaces and WCAG-safe accents.'}
            </p>
          </div>
          {isCustomPaletteActive && (
            <span className="admin-wcag-pill grade-aa">
              <i className="fas fa-magic" aria-hidden="true"></i>
              <span>{isAr ? 'لوحة مولّدة نشطة' : 'Generated Palette Active'}</span>
            </span>
          )}
        </div>

        <div className="admin-form-grid">
          <div className="admin-field">
            <label htmlFor="seedColorInput">
              {isAr ? 'لون البذرة الأساسي (Seed Color)' : 'Brand Seed Color'}
            </label>
            <div className="admin-input-with-action">
              <input
                id="seedColorInput"
                type="color"
                value={seedHex}
                onChange={(e) => setSeedHex(e.target.value)}
                className="admin-color-input"
              />
              <input
                type="text"
                dir="ltr"
                maxLength={7}
                value={seedHex.toUpperCase()}
                onChange={(e) => setSeedHex(e.target.value)}
                aria-label="Seed color hex"
              />
            </div>
          </div>

          <div className="admin-field">
            <label htmlFor="genModeSelect">
              {isAr ? 'وضع الإضاءة (Surface Mode)' : 'Surface Luminance Mode'}
            </label>
            <select
              id="genModeSelect"
              value={genMode}
              onChange={(e) => setGenMode(e.target.value as 'dark' | 'light')}
            >
              <option value="dark">{isAr ? 'غرفة داكنة متحفية (Dark)' : 'Museum Dark'}</option>
              <option value="light">{isAr ? 'نهاري مشرق (Daylight)' : 'Editorial Daylight'}</option>
            </select>
          </div>

          <div className="admin-field">
            <label htmlFor="genHarmonySelect">
              {isAr ? 'نظرية التناغم اللوني' : 'Color Harmony Algorithm'}
            </label>
            <select
              id="genHarmonySelect"
              value={genHarmony}
              onChange={(e) => setGenHarmony(e.target.value as HarmonyStrategy)}
            >
              <option value="analogous">
                {isAr ? 'تناغم متجاور هادئ (Analogous)' : 'Analogous Soft Shift'}
              </option>
              <option value="monochromatic">
                {isAr ? 'أحادي متناغم (Monochromatic)' : 'Monochromatic Tonal'}
              </option>
              <option value="complementary">
                {isAr ? 'تباين متكامل (Complementary)' : 'Complementary Contrast'}
              </option>
            </select>
          </div>

          <div className="admin-field">
            <label>{isAr ? 'تطبيق فوري للمعاينة' : 'Live Generation'}</label>
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={() => handleGeneratePalette(seedHex, genMode, genHarmony)}
            >
              <i className="fas fa-wand-magic-sparkles" aria-hidden="true"></i>
              <span>{isAr ? 'توليد وتطبيق منظومة 60-30-10' : 'Generate & Apply 60-30-10'}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
