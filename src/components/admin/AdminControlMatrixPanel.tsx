import React from 'react';
import { Language } from '../../types';
import {
  DEFAULT_LAYOUT_CONFIG,
  FeatureVisibilitySwitches,
  LoaderSettings,
  SiteLayoutConfig,
  SiteUiCustomization,
} from '../../types/cms';

export type ControlMatrixSection = 'loader' | 'switches' | 'icons';

interface AdminControlMatrixPanelProps {
  section: ControlMatrixSection;
  currentLang: Language;
  layoutDraft: SiteLayoutConfig;
  setLayoutDraft: React.Dispatch<React.SetStateAction<SiteLayoutConfig>>;
}

interface SwitchDefinition {
  key: keyof FeatureVisibilitySwitches;
  labelAr: string;
  labelEn: string;
  hintAr: string;
  hintEn: string;
}

interface SwitchGroup {
  id: string;
  icon: string;
  titleAr: string;
  titleEn: string;
  items: SwitchDefinition[];
}

const SWITCH_GROUPS: SwitchGroup[] = [
  {
    id: 'navigation',
    icon: 'fa-sun',
    titleAr: 'الشريط العلوي والمظهر النهاري',
    titleEn: 'Header & Display Appearance',
    items: [
      {
        key: 'showHeaderThemeToggle',
        labelAr: 'زر التبديل بين الوضع النهاري والداكن بالهيدر',
        labelEn: 'Header Light / Dark Mode Switch',
        hintAr: 'يسمح للزوار بتبديل الوضع النهاري والليلي مع حفظ التفضيل تلقائياً',
        hintEn: 'Lets visitors switch Daylight/Dark mode from the header with saved preference',
      },
    ],
  },
  {
    id: 'hero',
    icon: 'fa-star',
    titleAr: 'القسم الافتتاحي (Hero)',
    titleEn: 'Hero Showcase',
    items: [
      {
        key: 'showHeroPrimaryBtn',
        labelAr: 'زر التصفح الرئيسي (عرض الأعمال)',
        labelEn: 'Primary Hero CTA Button',
        hintAr: 'إظهار أو إخفاء زر الدخول السريع إلى المعرض',
        hintEn: 'Toggle main portfolio call-to-action button',
      },
      {
        key: 'showHeroSecondaryBtn',
        labelAr: 'زر التواصل الثانوي (تواصل معي)',
        labelEn: 'Secondary Hero CTA Button',
        hintAr: 'إظهار أو إخفاء زر الانتقال السريع لنموذج الحجز',
        hintEn: 'Toggle secondary contact button',
      },
      {
        key: 'showHeroScrollCue',
        labelAr: 'مؤشر التمرير السفلي (Scroll Cue)',
        labelEn: 'Scroll Indicator Cue',
        hintAr: 'مؤشر السهم/النقطة المتحركة أسفل الشاشة الافتتاحية',
        hintEn: 'Animated scroll anchor at bottom of Hero',
      },
    ],
  },
  {
    id: 'about',
    icon: 'fa-user-tie',
    titleAr: 'قسم النبذة والبورتريه',
    titleEn: 'About & Portrait Studio',
    items: [
      {
        key: 'showAboutLensFocus',
        labelAr: 'مؤشر تركيز العدسة التفاعلي (f/1.4)',
        labelEn: 'Lens Aperture Focus Control',
        hintAr: 'زر ضبط وضوح وعمق العدسة أسفل البورتريه',
        hintEn: 'Interactive aperture focus toggle below portrait',
      },
      {
        key: 'showAboutFilmSwitch',
        labelAr: 'مبدّل الفيلم (ملون / أبيض وأسود)',
        labelEn: 'Film Color / Monochrome Switch',
        hintAr: 'زر معاينة البورتريه بالنمط الكلاسيكي الأحادي',
        hintEn: 'Color vs. B&W darkroom toggle pill',
      },
      {
        key: 'showAboutStats',
        labelAr: 'شريط عدّادات الإنجاز والأثر',
        labelEn: 'Impact Milestones Counter Strip',
        hintAr: 'إظهار أو إخفاء أرقام الخبرة والمشاريع والورش',
        hintEn: 'Show or hide numerical achievement counters',
      },
    ],
  },
  {
    id: 'cv',
    icon: 'fa-id-card',
    titleAr: 'السيرة الذاتية والاعتمادات',
    titleEn: 'CV & Credentials',
    items: [
      {
        key: 'showCvPdfBtn',
        labelAr: 'زر تحميل السيرة الذاتية (PDF)',
        labelEn: 'Download CV (PDF) Button',
        hintAr: 'إظهار أو إخفاء زر تنزيل وطباعة ملف PDF',
        hintEn: 'Toggle printable PDF dossier download button',
      },
    ],
  },
  {
    id: 'portfolio',
    icon: 'fa-images',
    titleAr: 'المعرض والعارض السينمائي (Lightbox)',
    titleEn: 'Portfolio & Cinema Lightbox',
    items: [
      {
        key: 'showWallArtSimulator',
        labelAr: 'محاكي الجداريات واللوحات المتحفية (Wall Art)',
        labelEn: 'Museum Wall Art Simulator',
        hintAr: 'إظهار أو إخفاء زر معاينة الصورة داخل غرفة عرض',
        hintEn: 'Toggle framed fine-art room preview simulator',
      },
      {
        key: 'showExifMetadata',
        labelAr: 'بيانات الكاميرا والعدسة (EXIF Info)',
        labelEn: 'Camera & Lens EXIF Drawer',
        hintAr: 'إظهار أو إخفاء شريط تفاصيل الإضاءة والعدسة والسرعة',
        hintEn: 'Toggle camera/ISO/aperture technical metadata drawer',
      },
      {
        key: 'showPortfolioShareBtn',
        labelAr: 'زر نسخ رابط السلسلة للمشاركة',
        labelEn: 'Series Share Link Button',
        hintAr: 'إظهار أو إخفاء زر مشاركة رابط العمل المحدد',
        hintEn: 'Toggle quick deep-link share action on cards',
      },
      {
        key: 'lockLightboxDarkMode',
        labelAr: 'تثبيت التوسع الكامل للصور بالوضع الداكن دائماً',
        labelEn: 'Lock Cinema Lightbox to Darkroom Mode',
        hintAr: 'عند التفعيل يبقى العارض داكناً دائماً ويُخفى زر تبديل الإضاءة داخله',
        hintEn: 'Forces darkroom backdrop inside fullscreen viewer and hides its light switch',
      },
      {
        key: 'lockWallArtDarkMode',
        labelAr: 'تثبيت محاكي الجداريات بالوضع الداكن دائماً',
        labelEn: 'Lock Wall Art Simulator to Darkroom Wall',
        hintAr: 'عند التفعيل تبقى صالة الجداريات داكنة دائماً ويُخفى زر إضاءة الصالة',
        hintEn: 'Forces dark gallery wall inside Wall Art Simulator and hides its lighting switch',
      },
    ],
  },
  {
    id: 'portal-booking',
    icon: 'fa-user-shield',
    titleAr: 'بوابة العملاء والحجز المباشر',
    titleEn: 'Client Portal & Booking Dispatch',
    items: [
      {
        key: 'showPortalDemoSample',
        labelAr: 'زر المعاينة التجريبية (202601) ببوابة العملاء',
        labelEn: 'Portal Demo Sample Quick Button',
        hintAr: 'يُفضّل إخفاؤه عند التسليم النهائي للعملاء الحقيقيين',
        hintEn: 'Hide in production if clients should only use private PINs',
      },
      {
        key: 'showBookingWhatsappBtn',
        labelAr: 'زر الإرسال الفوري عبر واتساب',
        labelEn: 'WhatsApp Dispatch Action Button',
        hintAr: 'زر إرسال تفاصيل الحجز مباشرة إلى واتساب الاستوديو',
        hintEn: 'Toggle WhatsApp direct dispatch button in contact form',
      },
      {
        key: 'showBookingEmailBtn',
        labelAr: 'زر المراسلة عبر البريد الإلكتروني',
        labelEn: 'Direct Email Dispatch Button',
        hintAr: 'زر فتح رسالة البريد المنسقة في نموذج التواصل',
        hintEn: 'Toggle mailto email dispatch button in contact form',
      },
    ],
  },
  {
    id: 'footer',
    icon: 'fa-shoe-prints',
    titleAr: 'التذييل والروابط السفلية',
    titleEn: 'Footer & Navigation Anchors',
    items: [
      {
        key: 'showFooterSocials',
        labelAr: 'أيقونات الشبكات الاجتماعية والتواصل بالتذييل',
        labelEn: 'Footer Social Media Links',
        hintAr: 'إظهار أو إخفاء شريط إنستغرام وفيسبوك ولينكدإن',
        hintEn: 'Toggle Instagram, Facebook & LinkedIn social icons',
      },
      {
        key: 'showFooterBackToTop',
        labelAr: 'زر العودة لأعلى الصفحة بالتذييل',
        labelEn: 'Footer Back-to-Top Button',
        hintAr: 'السهم الموجود بجانب حقوق الملكية للعودة للأعلى',
        hintEn: 'Toggle smooth scroll-to-top anchor in footer',
      },
    ],
  },
];

const CV_ICON_PRESETS = [
  'fa-graduation-cap',
  'fa-award',
  'fa-camera',
  'fa-handshake',
  'fa-certificate',
  'fa-medal',
  'fa-globe',
  'fa-briefcase',
  'fa-users',
  'fa-landmark',
  'fa-book-open',
  'fa-shield-alt',
];

const CTA_ICON_PRESETS = [
  'fa-images',
  'fa-camera-retro',
  'fa-eye',
  'fa-compass',
  'fa-envelope',
  'fa-paper-plane',
  'fa-calendar-check',
  'fa-comments',
  'fa-key',
  'fa-lock',
  'fa-folder-open',
  'fa-user-shield',
];

const LOADER_KICKER_PRESETS = ['35MM', 'RAW', 'STUDIO', 'DOCU', ''];

export const AdminControlMatrixPanel: React.FC<AdminControlMatrixPanelProps> = ({
  section,
  currentLang,
  layoutDraft,
  setLayoutDraft,
}) => {
  const isAr = currentLang === 'ar';

  const loaderCfg: LoaderSettings = {
    ...DEFAULT_LAYOUT_CONFIG.loaderConfig!,
    ...(layoutDraft.loaderConfig || {}),
  };

  const switchesCfg: FeatureVisibilitySwitches = {
    ...DEFAULT_LAYOUT_CONFIG.featureSwitches!,
    ...(layoutDraft.featureSwitches || {}),
  };

  const uiCfg: SiteUiCustomization = {
    ...DEFAULT_LAYOUT_CONFIG.uiCustomization!,
    ...(layoutDraft.uiCustomization || {}),
    cvCardIcons:
      Array.isArray(layoutDraft.uiCustomization?.cvCardIcons) &&
      layoutDraft.uiCustomization.cvCardIcons.length === 4
        ? layoutDraft.uiCustomization.cvCardIcons
        : [...DEFAULT_LAYOUT_CONFIG.uiCustomization!.cvCardIcons],
  };

  const patchLoader = (patch: Partial<LoaderSettings>) => {
    setLayoutDraft((prev) => ({
      ...prev,
      loaderConfig: {
        ...DEFAULT_LAYOUT_CONFIG.loaderConfig!,
        ...(prev.loaderConfig || {}),
        ...patch,
      },
    }));
  };

  const patchSwitches = (patch: Partial<FeatureVisibilitySwitches>) => {
    setLayoutDraft((prev) => ({
      ...prev,
      featureSwitches: {
        ...DEFAULT_LAYOUT_CONFIG.featureSwitches!,
        ...(prev.featureSwitches || {}),
        ...patch,
      },
    }));
  };

  const patchUi = (patch: Partial<SiteUiCustomization>) => {
    setLayoutDraft((prev) => ({
      ...prev,
      uiCustomization: {
        ...DEFAULT_LAYOUT_CONFIG.uiCustomization!,
        ...(prev.uiCustomization || {}),
        ...patch,
      },
    }));
  };

  const updateCvCardIcon = (index: 0 | 1 | 2 | 3, iconClass: string) => {
    const nextIcons: [string, string, string, string] = [...uiCfg.cvCardIcons] as [
      string,
      string,
      string,
      string
    ];
    nextIcons[index] = iconClass.trim();
    patchUi({ cvCardIcons: nextIcons });
  };

  if (section === 'loader') {
    const brandPreview = isAr
      ? layoutDraft.brandNameAr || 'إنعام عثمان'
      : (layoutDraft.brandNameEn || 'ENAAM OSMAN').toUpperCase();
    const kickerDisplay = (loaderCfg.kickerText ?? '').trim();

    return (
      <div className="admin-panel-stack">
        <section className="admin-card-group">
          <div className="admin-card-group-head">
            <div>
              <h3>
                {isAr
                  ? 'استوديو الشاشة الافتتاحية (Splash Aperture Loader)'
                  : 'Splash Aperture Loader Studio'}
              </h3>
              <p>
                {isAr
                  ? 'تحكم كامل في تفعيل شاشة العدسة الافتتاحية، سرعتها، وتكرار ظهورها، مع تعديل النص التقني بدل الرقم الثابت 35MM.'
                  : 'Full control over the opening camera-iris intro, playback frequency, speed, and optical badge text.'}
              </p>
            </div>
            <button
              type="button"
              className="admin-btn-ghost admin-btn-sm"
              onClick={() => patchLoader(DEFAULT_LAYOUT_CONFIG.loaderConfig!)}
            >
              <i className="fas fa-undo" aria-hidden="true"></i>
              <span>{isAr ? 'استعادة الافتراضي' : 'Reset Loader'}</span>
            </button>
          </div>

          {/* Live Mini Preview */}
          <div className={`admin-loader-preview ${loaderCfg.enabled ? 'is-active' : 'is-disabled'}`}>
            <div className="admin-loader-preview-ring" aria-hidden="true"></div>
            <div className="admin-loader-preview-core">
              {(kickerDisplay || loaderCfg.showFStop) && (
                <div className="admin-loader-preview-kicker" dir="ltr">
                  {kickerDisplay && <span>{kickerDisplay}</span>}
                  {kickerDisplay && loaderCfg.showFStop && <span>·</span>}
                  {loaderCfg.showFStop && <span>f/1.4</span>}
                </div>
              )}
              <strong className="admin-loader-preview-brand">{brandPreview}</strong>
              <div className="admin-loader-preview-bar">
                <span className="admin-loader-preview-fill"></span>
              </div>
              <small className="admin-loader-preview-meta">
                {loaderCfg.enabled
                  ? `${
                      loaderCfg.speed === 'fast'
                        ? isAr
                          ? 'سريع'
                          : 'Fast'
                        : loaderCfg.speed === 'cinematic'
                        ? isAr
                          ? 'سينمائي'
                          : 'Cinematic'
                        : isAr
                        ? 'متوازن'
                        : 'Normal'
                    } · ${
                      loaderCfg.frequency === 'once_per_session'
                        ? isAr
                          ? 'مرة بالجلسة'
                          : 'Once / session'
                        : isAr
                        ? 'كل زيارة'
                        : 'Every visit'
                    }`
                  : isAr
                  ? 'الشاشة الافتتاحية معطّلة — يدخل الزائر للموقع مباشرة'
                  : 'Splash loader disabled — visitors enter site immediately'}
              </small>
            </div>
          </div>

          <div className="admin-switches-row">
            <label className="admin-switch-item">
              <input
                type="checkbox"
                checked={loaderCfg.enabled}
                onChange={(e) => patchLoader({ enabled: e.target.checked })}
              />
              <span>
                {isAr
                  ? 'تفعيل الشاشة الافتتاحية المتحركة عند فتح الموقع'
                  : 'Enable animated aperture splash loader on entry'}
              </span>
            </label>
            <label className="admin-switch-item">
              <input
                type="checkbox"
                checked={loaderCfg.showFStop}
                onChange={(e) => patchLoader({ showFStop: e.target.checked })}
              />
              <span>
                {isAr
                  ? 'إظهار مؤشر فتحة العدسة المتغير (f/2.8 → f/1.4)'
                  : 'Show live aperture stop readout (f/2.8 → f/1.4)'}
              </span>
            </label>
          </div>

          <div className="admin-form-grid">
            <div className="admin-field">
              <label htmlFor="loaderKickerInput">
                {isAr
                  ? 'الشارة التقنية (اتركه فارغاً للإخفاء)'
                  : 'Optical Badge Label (leave empty to hide)'}
              </label>
              <input
                id="loaderKickerInput"
                type="text"
                dir="ltr"
                maxLength={24}
                placeholder="35MM"
                value={loaderCfg.kickerText}
                onChange={(e) => patchLoader({ kickerText: e.target.value })}
              />
              <div className="admin-preset-row">
                {LOADER_KICKER_PRESETS.map((preset) => (
                  <button
                    key={preset || 'empty'}
                    type="button"
                    className={`admin-preset-chip ${
                      loaderCfg.kickerText === preset ? 'is-active' : ''
                    }`}
                    onClick={() => patchLoader({ kickerText: preset })}
                  >
                    {preset || (isAr ? 'إخفاء' : 'Hide')}
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-field">
              <label htmlFor="loaderSpeedSelect">
                {isAr ? 'سرعة حركة القزحية والإغلاق' : 'Iris Animation Speed'}
              </label>
              <select
                id="loaderSpeedSelect"
                value={loaderCfg.speed}
                onChange={(e) =>
                  patchLoader({ speed: e.target.value as LoaderSettings['speed'] })
                }
              >
                <option value="fast">
                  {isAr ? 'سريع وخاطف (~0.9 ثانية)' : 'Fast (~0.9s)'}
                </option>
                <option value="normal">
                  {isAr ? 'متوازن قياسي (~1.9 ثانية)' : 'Normal Editorial (~1.9s)'}
                </option>
                <option value="cinematic">
                  {isAr ? 'سينمائي فخم (~2.9 ثانية)' : 'Cinematic Slow (~2.9s)'}
                </option>
              </select>
            </div>

            <div className="admin-field admin-field-full">
              <label htmlFor="loaderFrequencySelect">
                {isAr ? 'معدل تكرار الظهور للزائر' : 'Playback Frequency'}
              </label>
              <select
                id="loaderFrequencySelect"
                value={loaderCfg.frequency}
                onChange={(e) =>
                  patchLoader({ frequency: e.target.value as LoaderSettings['frequency'] })
                }
              >
                <option value="always">
                  {isAr
                    ? 'يظهر عند كل تحديث أو فتح جديد للموقع'
                    : 'Show on every page load'}
                </option>
                <option value="once_per_session">
                  {isAr
                    ? 'يظهر مرة واحدة فقط في الجلسة الواحدة (ممتاز للسرعة)'
                    : 'Show once per browser session (instant reload)'}
                </option>
              </select>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (section === 'switches') {
    const allKeys = Object.keys(
      DEFAULT_LAYOUT_CONFIG.featureSwitches!
    ) as (keyof FeatureVisibilitySwitches)[];
    const activeCount = allKeys.filter((k) => Boolean(switchesCfg[k])).length;

    return (
      <div className="admin-panel-stack">
        <section className="admin-card-group">
          <div className="admin-card-group-head">
            <div>
              <h3>
                {isAr
                  ? 'مصفوفة إظهار وإخفاء الأزرار والميزات الدقيقة'
                  : 'Granular Feature & Button Visibility Matrix'}
              </h3>
              <p>
                {isAr
                  ? `تحكم فوري في كل زر وميزة تفاعلية دون حذفها — ${activeCount} من ${allKeys.length} خيار مفعّل حالياً.`
                  : `Toggle individual buttons, locks, and interactive widgets live (${activeCount}/${allKeys.length} active).`}
              </p>
            </div>
            <button
              type="button"
              className="admin-btn-secondary admin-btn-sm"
              onClick={() => patchSwitches(DEFAULT_LAYOUT_CONFIG.featureSwitches!)}
            >
              <i className="fas fa-undo" aria-hidden="true"></i>
              <span>{isAr ? 'استعادة الإعدادات القياسية' : 'Restore Defaults'}</span>
            </button>
          </div>

          <div className="admin-switch-groups">
            {SWITCH_GROUPS.map((group) => (
              <div key={group.id} className="admin-switch-group-card">
                <div className="admin-switch-group-head">
                  <i className={`fas ${group.icon}`} aria-hidden="true"></i>
                  <strong>{isAr ? group.titleAr : group.titleEn}</strong>
                </div>
                <div className="admin-grouped-list">
                  {group.items.map((item) => {
                    const checked = Boolean(switchesCfg[item.key]);
                    return (
                      <label
                        key={item.key}
                        className={`admin-grouped-row admin-switch-row ${
                          !checked ? 'is-muted' : ''
                        }`}
                      >
                        <div className="admin-row-info">
                          <strong>{isAr ? item.labelAr : item.labelEn}</strong>
                          <span className="admin-row-meta">
                            {isAr ? item.hintAr : item.hintEn}
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          className="admin-switch-checkbox"
                          checked={checked}
                          onChange={(e) => patchSwitches({ [item.key]: e.target.checked })}
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  /* section === 'icons' */
  const cvSlotLabels: { ar: string; en: string }[] = [
    { ar: 'بطاقة 1: المؤهل العلمي', en: 'Card 1: Education' },
    { ar: 'بطاقة 2: الجوائز والمنح', en: 'Card 2: Honors & Grants' },
    { ar: 'بطاقة 3: العتاد والكاميرات', en: 'Card 3: Camera & Gear' },
    { ar: 'بطاقة 4: الشراكات الأممية', en: 'Card 4: UN & NGO Partners' },
  ];

  const ctaIconSlots: {
    key: 'heroPrimaryBtnIcon' | 'heroSecondaryBtnIcon' | 'footerPortalBtnIcon';
    labelAr: string;
    labelEn: string;
  }[] = [
    {
      key: 'heroPrimaryBtnIcon',
      labelAr: 'أيقونة زر الهيرو الرئيسي (المعرض)',
      labelEn: 'Hero Primary CTA Icon',
    },
    {
      key: 'heroSecondaryBtnIcon',
      labelAr: 'أيقونة زر الهيرو الثانوي (التواصل)',
      labelEn: 'Hero Secondary CTA Icon',
    },
    {
      key: 'footerPortalBtnIcon',
      labelAr: 'أيقونة زر بوابة العملاء بالتذييل',
      labelEn: 'Footer Client Portal Icon',
    },
  ];

  return (
    <div className="admin-panel-stack">
      {/* 1. CV 4 Summary Card Icons */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'أيقونات بطاقات السيرة الذاتية المختصرة (4 بطاقات)'
                : 'CV Summary Card Icons (4 Cards)'}
            </h3>
            <p>
              {isAr
                ? 'بدّل أي أيقونة من الأيقونات الأربع بالاختيار المباشر أو بإدخال رمز FontAwesome المخصص.'
                : 'Customize any of the 4 CV credential card icons via quick pickers or custom FontAwesome classes.'}
            </p>
          </div>
          <button
            type="button"
            className="admin-btn-ghost admin-btn-sm"
            onClick={() =>
              patchUi({
                cvCardIcons: [...DEFAULT_LAYOUT_CONFIG.uiCustomization!.cvCardIcons],
              })
            }
          >
            <i className="fas fa-undo" aria-hidden="true"></i>
            <span>{isAr ? 'استعادة الأيقونات' : 'Reset Icons'}</span>
          </button>
        </div>

        <div className="admin-icon-slots-grid">
          {([0, 1, 2, 3] as const).map((idx) => {
            const currentIcon = uiCfg.cvCardIcons[idx] || 'fa-star';
            const slot = cvSlotLabels[idx];
            return (
              <div key={idx} className="admin-icon-slot-card">
                <div className="admin-icon-slot-head">
                  <span className="admin-icon-slot-preview" aria-hidden="true">
                    <i className={`fas ${currentIcon}`}></i>
                  </span>
                  <div>
                    <strong>{isAr ? slot.ar : slot.en}</strong>
                    <small dir="ltr">{currentIcon}</small>
                  </div>
                </div>
                <div className="admin-icon-picker-grid">
                  {CV_ICON_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`admin-icon-chip ${currentIcon === preset ? 'active' : ''}`}
                      onClick={() => updateCvCardIcon(idx, preset)}
                      aria-label={preset}
                    >
                      <i className={`fas ${preset}`} aria-hidden="true"></i>
                    </button>
                  ))}
                </div>
                <div className="admin-field">
                  <label htmlFor={`cv-icon-${idx}`}>
                    {isAr ? 'رمز مخصص' : 'Custom Class'}
                  </label>
                  <input
                    id={`cv-icon-${idx}`}
                    type="text"
                    dir="ltr"
                    maxLength={40}
                    placeholder="fa-graduation-cap"
                    value={currentIcon}
                    onChange={(e) => updateCvCardIcon(idx, e.target.value)}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Hero & Footer Button Icons */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'أيقونات أزرار الهيرو والتذييل'
                : 'Hero & Footer Action Button Icons'}
            </h3>
            <p>
              {isAr
                ? 'خصّص أيقونات أزرار الدعوة للإجراء في الواجهة الافتتاحية وزر بوابة العملاء في التذييل.'
                : 'Customize decorative icons inside Hero CTA buttons and the Footer Client Portal link.'}
            </p>
          </div>
        </div>

        <div className="admin-icon-slots-grid">
          {ctaIconSlots.map((slot) => {
            const val = uiCfg[slot.key];
            return (
              <div key={slot.key} className="admin-icon-slot-card">
                <div className="admin-icon-slot-head">
                  <span className="admin-icon-slot-preview" aria-hidden="true">
                    <i className={`fas ${val || 'fa-star'}`}></i>
                  </span>
                  <div>
                    <strong>{isAr ? slot.labelAr : slot.labelEn}</strong>
                    <small dir="ltr">{val}</small>
                  </div>
                </div>
                <div className="admin-icon-picker-grid">
                  {CTA_ICON_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`admin-icon-chip ${val === preset ? 'active' : ''}`}
                      onClick={() => patchUi({ [slot.key]: preset })}
                      aria-label={preset}
                    >
                      <i className={`fas ${preset}`} aria-hidden="true"></i>
                    </button>
                  ))}
                </div>
                <div className="admin-field">
                  <label htmlFor={`cta-${slot.key}`}>
                    {isAr ? 'رمز مخصص' : 'Custom Class'}
                  </label>
                  <input
                    id={`cta-${slot.key}`}
                    type="text"
                    dir="ltr"
                    maxLength={40}
                    value={val}
                    onChange={(e) => patchUi({ [slot.key]: e.target.value })}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Wall Art Plaque Specs & Client Portal Demo Customization */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'مواصفات محاكي الجداريات وبيانات العينة التجريبية لبوابة العملاء'
                : 'Wall Art Plaque Specs & Client Portal Sample Settings'}
            </h3>
            <p>
              {isAr
                ? 'عدّل نصوص المقاسات ونوع الورق داخل اللوحة المتحفية، وخصص رمز PIN وعنوان المعاينة التجريبية ببوابة العملاء.'
                : 'Customize museum print dimensions/paper labels and configure the Client Portal quick-demo PIN and labels.'}
            </p>
          </div>
          <button
            type="button"
            className="admin-btn-ghost admin-btn-sm"
            onClick={() =>
              patchUi({
                wallartSmallSpec: DEFAULT_LAYOUT_CONFIG.uiCustomization!.wallartSmallSpec,
                wallartLargeSpec: DEFAULT_LAYOUT_CONFIG.uiCustomization!.wallartLargeSpec,
                wallartPaperSpec: DEFAULT_LAYOUT_CONFIG.uiCustomization!.wallartPaperSpec,
                portalDemoPin: DEFAULT_LAYOUT_CONFIG.uiCustomization!.portalDemoPin,
                portalDemoLabelAr: DEFAULT_LAYOUT_CONFIG.uiCustomization!.portalDemoLabelAr,
                portalDemoLabelEn: DEFAULT_LAYOUT_CONFIG.uiCustomization!.portalDemoLabelEn,
              })
            }
          >
            <i className="fas fa-undo" aria-hidden="true"></i>
            <span>{isAr ? 'استعادة النصوص القياسية' : 'Reset Specs & Demo'}</span>
          </button>
        </div>

        <div className="admin-form-grid">
          <div className="admin-field">
            <label htmlFor="wallartSmallSpec">
              {isAr ? 'مواصفات المقاس القياسي (Wall Art)' : 'Small Print Spec (Wall Art)'}
            </label>
            <input
              id="wallartSmallSpec"
              type="text"
              dir="ltr"
              maxLength={80}
              value={uiCfg.wallartSmallSpec}
              onChange={(e) => patchUi({ wallartSmallSpec: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="wallartLargeSpec">
              {isAr ? 'مواصفات المقاس الكبير (Wall Art)' : 'Large Print Spec (Wall Art)'}
            </label>
            <input
              id="wallartLargeSpec"
              type="text"
              dir="ltr"
              maxLength={80}
              value={uiCfg.wallartLargeSpec}
              onChange={(e) => patchUi({ wallartLargeSpec: e.target.value })}
            />
          </div>
          <div className="admin-field admin-field-full">
            <label htmlFor="wallartPaperSpec">
              {isAr ? 'نوع الورق والخامة المتحفية' : 'Archival Paper & Medium Spec'}
            </label>
            <input
              id="wallartPaperSpec"
              type="text"
              dir="ltr"
              maxLength={100}
              value={uiCfg.wallartPaperSpec}
              onChange={(e) => patchUi({ wallartPaperSpec: e.target.value })}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="portalDemoPin">
              {isAr ? 'رمز PIN للجلسة التجريبية ببوابة العملاء' : 'Client Portal Demo PIN'}
            </label>
            <input
              id="portalDemoPin"
              type="text"
              dir="ltr"
              maxLength={12}
              value={uiCfg.portalDemoPin}
              onChange={(e) => patchUi({ portalDemoPin: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="portalDemoLabelEn">
              {isAr ? 'اسم زر التجربة (إنجليزي)' : 'Demo Button Label (English)'}
            </label>
            <input
              id="portalDemoLabelEn"
              type="text"
              dir="ltr"
              maxLength={40}
              value={uiCfg.portalDemoLabelEn}
              onChange={(e) => patchUi({ portalDemoLabelEn: e.target.value })}
            />
          </div>
          <div className="admin-field admin-field-full">
            <label htmlFor="portalDemoLabelAr">
              {isAr ? 'اسم زر التجربة (عربي)' : 'Demo Button Label (Arabic)'}
            </label>
            <input
              id="portalDemoLabelAr"
              type="text"
              dir="rtl"
              maxLength={40}
              value={uiCfg.portalDemoLabelAr}
              onChange={(e) => patchUi({ portalDemoLabelAr: e.target.value })}
            />
          </div>
        </div>
      </section>
    </div>
  );
};
