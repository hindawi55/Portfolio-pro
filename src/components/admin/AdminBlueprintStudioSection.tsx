import React, { useEffect, useRef, useState } from 'react';
import { Language } from '../../types';
import {
  BlueprintRatioId,
  DEFAULT_GEOMETRIC_BLUEPRINT,
  GeometricBlueprint,
  RHYTHM_PRESETS,
  SiteThemeConfig,
} from '../../data/themePresets';
import { computeBlueprintFromScale, normalizeSiteTheme } from '../../utils/designEngine';

interface AdminBlueprintStudioSectionProps {
  currentLang: Language;
  draft: SiteThemeConfig;
  applyDraftLive: (next: SiteThemeConfig) => void;
  onShowToast: (message: string) => void;
}

interface BlueprintBundleFile {
  version: '2.0-blueprint';
  exportedAt: string;
  theme: SiteThemeConfig;
}

export const AdminBlueprintStudioSection: React.FC<AdminBlueprintStudioSectionProps> = ({
  currentLang,
  draft,
  applyDraftLive,
  onShowToast,
}) => {
  const isAr = currentLang === 'ar';
  const [previewLang, setPreviewLang] = useState<Language>(currentLang);
  const [showRulers, setShowRulers] = useState(true);
  const [selectedRatio, setSelectedRatio] = useState<Exclude<BlueprintRatioId, 'custom'>>(
    draft.blueprint?.ratioId && draft.blueprint.ratioId !== 'custom'
      ? draft.blueprint.ratioId
      : 'perfect-fourth'
  );
  const [baseBodyInput, setBaseBodyInput] = useState<number>(
    draft.blueprint?.bodyPx || DEFAULT_GEOMETRIC_BLUEPRINT.bodyPx
  );

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  const bp: GeometricBlueprint = {
    ...DEFAULT_GEOMETRIC_BLUEPRINT,
    ...(draft.blueprint || {}),
  };

  // Sync numeric CSS variables onto the Blueprint Canvas without JSX inline styles
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    el.style.setProperty('--bp-hero-px', `${Math.min(48, Math.round(bp.heroDisplayPx * 0.54))}px`);
    el.style.setProperty('--bp-section-px', `${Math.min(36, Math.round(bp.sectionHeadingPx * 0.62))}px`);
    el.style.setProperty('--bp-card-px', `${bp.cardHeadingPx}px`);
    el.style.setProperty('--bp-body-px', `${bp.bodyPx}px`);
    el.style.setProperty('--bp-caption-px', `${bp.captionPx}px`);
    el.style.setProperty('--bp-head-body-px', `${bp.headingToBodyPx}px`);
    el.style.setProperty('--bp-para-gap-px', `${bp.paragraphGapPx}px`);
    el.style.setProperty('--bp-card-pad-px', `${bp.cardPaddingPx}px`);
    el.style.setProperty('--bp-section-block-px', `${bp.sectionBlockPx}px`);
    el.style.setProperty('--bp-leading-ar', String(bp.leadingAr));
    el.style.setProperty('--bp-leading-en', String(bp.leadingEn));
  }, [bp]);

  const patchBlueprint = (patch: Partial<GeometricBlueprint>, markCustom = true) => {
    applyDraftLive({
      ...draft,
      blueprint: {
        ...bp,
        enabled: true,
        ...(markCustom ? { ratioId: 'custom' as const } : {}),
        ...patch,
      },
    });
  };

  const handleAutoCompute = (
    bodySize = baseBodyInput,
    ratio: Exclude<BlueprintRatioId, 'custom'> = selectedRatio
  ) => {
    const computed = computeBlueprintFromScale(bodySize, ratio);
    setBaseBodyInput(computed.bodyPx);
    applyDraftLive({
      ...draft,
      blueprint: computed,
    });
    onShowToast(
      isAr
        ? `تم حساب المخطط الهندسي بنسبة ${ratio} انطلاقاً من ${computed.bodyPx}px.`
        : `Blueprint recalculated using ${ratio} ratio from ${computed.bodyPx}px base.`
    );
  };

  const handleExportBlueprint = () => {
    const bundle: BlueprintBundleFile = {
      version: '2.0-blueprint',
      exportedAt: new Date().toISOString(),
      theme: draft,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `luxe-design-blueprint-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onShowToast(
      isAr
        ? 'تم تصدير ملف المخطط الهندسي والهوية البصرية (JSON).'
        : 'Design & geometric blueprint exported as JSON.'
    );
  };

  const handleImportBlueprint = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<BlueprintBundleFile> & {
        blueprint?: GeometricBlueprint;
      };
      let nextTheme: SiteThemeConfig | null = null;

      if (parsed.theme && typeof parsed.theme === 'object') {
        nextTheme = normalizeSiteTheme(parsed.theme);
      } else if (parsed.blueprint && typeof parsed.blueprint === 'object') {
        nextTheme = normalizeSiteTheme({ ...draft, blueprint: parsed.blueprint });
      }

      if (!nextTheme) {
        throw new Error('Invalid blueprint JSON');
      }

      applyDraftLive(nextTheme);
      if (nextTheme.blueprint?.bodyPx) {
        setBaseBodyInput(nextTheme.blueprint.bodyPx);
      }
      onShowToast(
        isAr
          ? 'تم استيراد المخطط الهندسي ومعاينته فورياً. اضغط «حفظ واعتماد» لتثبيته سحابياً.'
          : 'Blueprint imported and previewed live. Click Publish to save to cloud.'
      );
    } catch {
      onShowToast(
        isAr
          ? 'ملف المخطط الهندسي غير صالح؛ لم يتم تطبيق أي تغيير.'
          : 'Invalid blueprint JSON file; no changes applied.'
      );
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  };

  const headingContrastRatio = (bp.cardHeadingPx / Math.max(1, bp.bodyPx)).toFixed(2);

  return (
    <div className="admin-panel-stack">
      {/* 1. Mode Switcher: Quick Rhythm Presets vs Custom Geometric Blueprint */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'المحرك الهندسي لتوزيع مقاسات الخطوط والمسافات الآمنة (Blueprint Engine)'
                : 'Geometric Typography & Safe Spacing Blueprint Engine'}
            </h3>
            <p>
              {isAr
                ? 'صمّم التدرج الهرمي بالبكسل (px) بين العناوين ونصوص القراءة والمسافات بين الفقرات والأقسام، مع معاينة هندسية مباشرة.'
                : 'Calibrate exact pixel typography hierarchy and safe spatial clearances with real-time architectural rulers.'}
            </p>
          </div>
          <div className="admin-inline-actions">
            <button
              type="button"
              className="admin-btn-secondary admin-btn-sm"
              onClick={handleExportBlueprint}
            >
              <i className="fas fa-file-export" aria-hidden="true"></i>
              <span>{isAr ? 'تصدير المخطط' : 'Export Blueprint'}</span>
            </button>
            <button
              type="button"
              className="admin-btn-secondary admin-btn-sm"
              onClick={() => importRef.current?.click()}
            >
              <i className="fas fa-file-import" aria-hidden="true"></i>
              <span>{isAr ? 'استيراد مخطط' : 'Import Blueprint'}</span>
            </button>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportBlueprint}
              className="sr-hidden-file-input"
            />
          </div>
        </div>

        {/* Toggle Active Blueprint vs Quick Presets */}
        <div className="admin-switches-row">
          <label className="admin-switch-item">
            <input
              type="checkbox"
              checked={bp.enabled}
              onChange={(e) =>
                applyDraftLive({
                  ...draft,
                  blueprint: { ...bp, enabled: e.target.checked },
                })
              }
            />
            <span>
              {isAr
                ? 'اعتماد مقاسات المحرك الهندسي المخصصة (px) بدلاً من الأوضاع الجاهزة'
                : 'Use custom Geometric Blueprint (px) overrides across the live site'}
            </span>
          </label>
        </div>

        {!bp.enabled && (
          <div className="admin-rhythm-row">
            {RHYTHM_PRESETS.map((rhythm) => {
              const isSelected = draft.rhythmId === rhythm.id;
              return (
                <button
                  key={rhythm.id}
                  type="button"
                  className={`admin-rhythm-card ${isSelected ? 'active' : ''}`}
                  onClick={() => applyDraftLive({ ...draft, rhythmId: rhythm.id })}
                >
                  <strong>{isAr ? rhythm.nameAr : rhythm.nameEn}</strong>
                  <span className="admin-rhythm-meta" dir="ltr">
                    AR Line: {rhythm.tokens.leadingAr} · EN Line: {rhythm.tokens.leadingEn}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Algorithmic Scale Generator Toolbar */}
        <div className="admin-bp-toolbar">
          <div className="admin-field">
            <label htmlFor="bpBaseBody">
              {isAr ? 'خط القراءة الأساسي (Body px)' : 'Base Body Size (px)'}
            </label>
            <input
              id="bpBaseBody"
              type="number"
              min={14}
              max={21}
              value={baseBodyInput}
              onChange={(e) => setBaseBodyInput(Number(e.target.value) || 16)}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="bpRatioSelect">
              {isAr ? 'النسبة الهندسية للتباين' : 'Modular Scale Ratio'}
            </label>
            <select
              id="bpRatioSelect"
              value={selectedRatio}
              onChange={(e) =>
                setSelectedRatio(e.target.value as Exclude<BlueprintRatioId, 'custom'>)
              }
            >
              <option value="major-third">
                {isAr ? '1.250 — تباين هادئ متقارب' : '1.250 — Major Third (Calm)'}
              </option>
              <option value="perfect-fourth">
                {isAr ? '1.333 — تباين تحريري قياسي (موصى به)' : '1.333 — Perfect Fourth (Editorial)'}
              </option>
              <option value="golden-ratio">
                {isAr ? '1.414 — تباين متحفي دراماتيكي' : '1.414 — Augmented Fourth (Dramatic)'}
              </option>
            </select>
          </div>
          <div className="admin-field">
            <label>{isAr ? 'إعادة الحساب والتطبيق' : 'Auto-Compute Scale'}</label>
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={() => handleAutoCompute(baseBodyInput, selectedRatio)}
            >
              <i className="fas fa-drafting-compass" aria-hidden="true"></i>
              <span>{isAr ? 'توليد / إعادة المحاولة الهندسية' : 'Compute Blueprint'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Interactive CAD/Blueprint Live Preview Canvas */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'لوحة المعاينة الهندسية الحية (Live Blueprint Wireframe)'
                : 'Live Geometric Blueprint Canvas'}
            </h3>
            <p>
              {isAr
                ? `نسبة التباين الخطي الحالية (عنوان البطاقة إلى المتن): ${bp.cardHeadingPx}px / ${bp.bodyPx}px = ${headingContrastRatio}×`
                : `Current Card-to-Body optical contrast: ${bp.cardHeadingPx}px / ${bp.bodyPx}px = ${headingContrastRatio}×`}
            </p>
          </div>
          <div className="admin-inline-actions">
            <button
              type="button"
              className={`admin-sub-pill ${previewLang === 'ar' ? 'active' : ''}`}
              onClick={() => setPreviewLang('ar')}
            >
              العربية
            </button>
            <button
              type="button"
              className={`admin-sub-pill ${previewLang === 'en' ? 'active' : ''}`}
              onClick={() => setPreviewLang('en')}
            >
              English
            </button>
            <button
              type="button"
              className={`admin-btn-ghost admin-btn-sm ${showRulers ? 'is-active' : ''}`}
              onClick={() => setShowRulers((v) => !v)}
            >
              <i className="fas fa-ruler-combined" aria-hidden="true"></i>
              <span>{isAr ? 'خطوط الأبعاد' : 'Rulers'}</span>
            </button>
          </div>
        </div>

        <div
          ref={canvasRef}
          dir={previewLang === 'ar' ? 'rtl' : 'ltr'}
          className={`admin-bp-canvas ${showRulers ? 'show-rulers' : ''}`}
        >
          {/* Tier 1: Hero & Section Scale Badges */}
          <div className="admin-bp-hero-band">
            <div className="admin-bp-meta-tag" dir="ltr">
              HERO DISPLAY · {bp.heroDisplayPx}px
            </div>
            <div className="admin-bp-hero-title">
              {previewLang === 'ar' ? 'السرد البصري الوثائقي' : 'VISUAL STORYTELLING'}
            </div>
          </div>

          {showRulers && (
            <div className="admin-bp-ruler-band is-section" dir="ltr">
              <span>↕ Section Clearance: {bp.sectionBlockPx}px</span>
            </div>
          )}

          {/* Tier 2: Editorial Card with live Padding, Heading, Distances, and Body */}
          <div className="admin-bp-section-block">
            <div className="admin-bp-meta-tag" dir="ltr">
              SECTION TITLE · {bp.sectionHeadingPx}px
            </div>
            <div className="admin-bp-section-title">
              {previewLang === 'ar' ? 'أعمال توثيقية مختارة' : 'SELECTED WORKS'}
            </div>

            <div className="admin-bp-card">
              {showRulers && (
                <div className="admin-bp-pad-badge" dir="ltr">
                  Card Padding: {bp.cardPaddingPx}px
                </div>
              )}

              <div className="admin-bp-meta-tag" dir="ltr">
                H3 CARD TITLE · {bp.cardHeadingPx}px
              </div>
              <h4 className="admin-bp-card-title">
                {previewLang === 'ar'
                  ? 'مبادرات الصمود الإنساني في الخرطوم'
                  : 'Resilience Field Essay · Khartoum'}
              </h4>

              {showRulers && (
                <div className="admin-bp-ruler-band is-heading-gap" dir="ltr">
                  <span>↕ Heading → Body Safe Gap: {bp.headingToBodyPx}px</span>
                </div>
              )}

              <p className="admin-bp-body-text" data-bp-lang={previewLang}>
                {previewLang === 'ar'
                  ? `نص القراءة الأساسي بمقاس ${bp.bodyPx}px وارتفاع سطر ${bp.leadingAr} لضمان عدم تداخل التشكيل وسلاسة القراءة الميدانية.`
                  : `Primary reading paragraph calibrated at ${bp.bodyPx}px with ${bp.leadingEn} line-height for effortless editorial scanning.`}
              </p>

              {showRulers && (
                <div className="admin-bp-ruler-band is-para-gap" dir="ltr">
                  <span>↕ Paragraph → Paragraph Gap: {bp.paragraphGapPx}px</span>
                </div>
              )}

              <p className="admin-bp-body-text" data-bp-lang={previewLang}>
                {previewLang === 'ar'
                  ? 'فقرة ثانية توضّح المسافة الآمنة الفاصلة بين الفقرات داخل نفس البطاقة أو المقال.'
                  : 'Second paragraph demonstrating vertical paragraph clearance inside editorial blocks.'}
              </p>

              <div className="admin-bp-caption-text" dir="ltr">
                CAPTION / META · {bp.captionPx}px · 1/250s · f/1.4 · ISO 400
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Manual Pixel Sliders & Direct Numeric Inputs */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'المعايرة اليدوية الدقيقة للمقاسات والمسافات (px)'
                : 'Manual Precision Typography & Spacing Controls'}
            </h3>
            <p>
              {isAr
                ? 'اضبط أي مقاس خط أو مسافة أمان يدوياً وشاهد النتيجة فوراً على لوحة المعاينة وعلى الموقع الحي.'
                : 'Fine-tune every pixel font size, vertical gap, and line-height directly.'}
            </p>
          </div>
          <button
            type="button"
            className="admin-btn-ghost admin-btn-sm"
            onClick={() => {
              setBaseBodyInput(DEFAULT_GEOMETRIC_BLUEPRINT.bodyPx);
              applyDraftLive({
                ...draft,
                blueprint: { ...DEFAULT_GEOMETRIC_BLUEPRINT, enabled: bp.enabled },
              });
            }}
          >
            <i className="fas fa-undo" aria-hidden="true"></i>
            <span>{isAr ? 'استعادة القياسات الافتراضية' : 'Reset Metrics'}</span>
          </button>
        </div>

        <div className="admin-bp-sliders-grid">
          {(
            [
              { key: 'heroDisplayPx', ar: 'عنوان الهيرو الرئيسي (Hero)', en: 'Hero Display Size', min: 44, max: 108, unit: 'px' },
              { key: 'sectionHeadingPx', ar: 'عناوين الأقسام الكبرى (Section)', en: 'Section Heading Size', min: 32, max: 76, unit: 'px' },
              { key: 'cardHeadingPx', ar: 'عناوين البطاقات (H3)', en: 'Card Heading Size', min: 18, max: 36, unit: 'px' },
              { key: 'bodyPx', ar: 'خط القراءة الأساسي (Body)', en: 'Reading Body Size', min: 14, max: 21, unit: 'px' },
              { key: 'captionPx', ar: 'التعليقات والبيانات الدقيقة (Caption)', en: 'Caption / Meta Size', min: 12, max: 17, unit: 'px' },
              { key: 'headingToBodyPx', ar: 'المسافة بين العنوان والنص', en: 'Heading → Body Gap', min: 8, max: 40, unit: 'px' },
              { key: 'paragraphGapPx', ar: 'المسافة بين الفقرات', en: 'Paragraph Gap', min: 10, max: 44, unit: 'px' },
              { key: 'cardPaddingPx', ar: 'الهوامش الداخلية للبطاقات', en: 'Card Inner Padding', min: 14, max: 48, unit: 'px' },
              { key: 'sectionBlockPx', ar: 'المسافة الآمنة بين الأقسام', en: 'Section Vertical Block', min: 28, max: 96, unit: 'px' },
            ] as const
          ).map((ctrl) => (
            <div key={ctrl.key} className="admin-bp-slider-card">
              <div className="admin-slider-head">
                <label htmlFor={`bp-${ctrl.key}`}>{isAr ? ctrl.ar : ctrl.en}</label>
                <strong className="admin-tabular" dir="ltr">
                  {bp[ctrl.key]}
                  {ctrl.unit}
                </strong>
              </div>
              <input
                id={`bp-${ctrl.key}`}
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                step={1}
                value={bp[ctrl.key]}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (ctrl.key === 'bodyPx') setBaseBodyInput(val);
                  patchBlueprint({ [ctrl.key]: val });
                }}
              />
            </div>
          ))}

          {/* Line Heights AR & EN */}
          <div className="admin-bp-slider-card">
            <div className="admin-slider-head">
              <label htmlFor="bp-leadingAr">
                {isAr ? 'ارتفاع السطر العربي (لحماية التشكيل)' : 'Arabic Line-Height'}
              </label>
              <strong className="admin-tabular" dir="ltr">
                {bp.leadingAr.toFixed(2)}
              </strong>
            </div>
            <input
              id="bp-leadingAr"
              type="range"
              min={1.5}
              max={2.2}
              step={0.02}
              value={bp.leadingAr}
              onChange={(e) => patchBlueprint({ leadingAr: Number(e.target.value) })}
            />
          </div>

          <div className="admin-bp-slider-card">
            <div className="admin-slider-head">
              <label htmlFor="bp-leadingEn">
                {isAr ? 'ارتفاع السطر الإنجليزي' : 'English Line-Height'}
              </label>
              <strong className="admin-tabular" dir="ltr">
                {bp.leadingEn.toFixed(2)}
              </strong>
            </div>
            <input
              id="bp-leadingEn"
              type="range"
              min={1.35}
              max={2.0}
              step={0.02}
              value={bp.leadingEn}
              onChange={(e) => patchBlueprint({ leadingEn: Number(e.target.value) })}
            />
          </div>
        </div>
      </section>
    </div>
  );
};
