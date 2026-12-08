import { Language } from '../types';
import { SiteThemeConfig } from '../data/themePresets';

export type SiteSectionId =
  | 'hero'
  | 'about'
  | 'cv'
  | 'portfolio'
  | 'mission'
  | 'services'
  | 'contact';

export interface LoaderSettings {
  enabled: boolean;
  kickerText: string;
  showFStop: boolean;
  speed: 'fast' | 'normal' | 'cinematic';
  frequency: 'always' | 'once_per_session';
}

export interface FeatureVisibilitySwitches {
  showHeaderThemeToggle: boolean;
  showHeroPrimaryBtn: boolean;
  showHeroSecondaryBtn: boolean;
  showHeroScrollCue: boolean;
  showAboutLensFocus: boolean;
  showAboutFilmSwitch: boolean;
  showAboutStats: boolean;
  showCvPdfBtn: boolean;
  showWallArtSimulator: boolean;
  showExifMetadata: boolean;
  showPortfolioShareBtn: boolean;
  lockLightboxDarkMode: boolean;
  lockWallArtDarkMode: boolean;
  showBookingWhatsappBtn: boolean;
  showBookingEmailBtn: boolean;
  showPortalDemoSample: boolean;
  showFooterSocials: boolean;
  showFooterBackToTop: boolean;
}

export interface SiteUiCustomization {
  cvCardIcons: [string, string, string, string];
  heroPrimaryBtnIcon: string;
  heroSecondaryBtnIcon: string;
  footerPortalBtnIcon: string;
  portalDemoPin: string;
  portalDemoLabelAr: string;
  portalDemoLabelEn: string;
  wallartSmallSpec: string;
  wallartLargeSpec: string;
  wallartPaperSpec: string;
}

export interface SiteLayoutConfig {
  sectionOrder: SiteSectionId[];
  hiddenSections: SiteSectionId[];
  defaultLang: Language;
  showCvButton: boolean;
  showClientPortalButton: boolean;
  brandNameAr: string;
  brandNameEn: string;
  portraitUrl: string;
  portraitFocusY: number;
  portraitZoom: number;
  portraitDefaultMode: 'color' | 'mono';
  heroBgUrl?: string;
  heroBgOpacity?: number;
  availabilityEnabled?: boolean;
  availabilityTextEn?: string;
  availabilityTextAr?: string;
  loaderConfig?: LoaderSettings;
  featureSwitches?: FeatureVisibilitySwitches;
  uiCustomization?: SiteUiCustomization;
}

export interface SiteSeoConfig {
  siteTitleEn: string;
  siteTitleAr: string;
  metaDescriptionEn: string;
  metaDescriptionAr: string;
  ogImageUrl: string;
  whatsappNumber: string;
  contactEmail: string;
  instagramUrl: string;
  facebookUrl?: string;
  linkedinUrl: string;
}

export interface SiteContentOverrides {
  ar: Record<string, string>;
  en: Record<string, string>;
}

export interface CatalogCategoryItem {
  id: string;
  labelAr: string;
  labelEn: string;
  visible?: boolean;
}

export interface CatalogOptionItem {
  id: string;
  labelAr: string;
  labelEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  priceTagAr?: string;
  priceTagEn?: string;
  visible?: boolean;
}

export interface AboutStatItem {
  id: string;
  valueAr: string;
  valueEn: string;
  labelAr: string;
  labelEn: string;
  visible?: boolean;
}

export interface MissionCardItem {
  id: string;
  numberBadge: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  visible?: boolean;
}

export interface ServiceCardItem {
  id: string;
  icon: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  genreId: string;
  visible?: boolean;
}

export interface SiteCatalogConfig {
  portfolioCategories: CatalogCategoryItem[];
  coverageGenres: CatalogOptionItem[];
  budgetTiers: CatalogOptionItem[];
  aboutStats?: AboutStatItem[];
  missionCards?: MissionCardItem[];
  serviceCards?: ServiceCardItem[];
}

export interface ThemeBackupRecord {
  id: string;
  label: string;
  note?: string;
  theme: SiteThemeConfig;
  layout: SiteLayoutConfig;
  seo: SiteSeoConfig;
  content: SiteContentOverrides;
  createdBy: string;
  createdAtIso: string;
}

export interface FullTemplateExportBundle {
  version: '2.0';
  exportedAt: string;
  theme: SiteThemeConfig;
  layout: SiteLayoutConfig;
  seo: SiteSeoConfig;
  content: SiteContentOverrides;
  catalog?: SiteCatalogConfig;
}

export type BookingStatus = 'new' | 'reviewed' | 'booked' | 'archived';

export interface BookingInquiryInput {
  name: string;
  organization?: string;
  email: string;
  phone?: string;
  serviceType: string;
  eventDate?: string;
  location?: string;
  budget?: string;
  message: string;
}

export interface BookingInquiryRecord extends BookingInquiryInput {
  id: string;
  status: BookingStatus;
  adminNotes?: string;
  createdAtIso: string;
}

export interface ProofFeedbackRecord {
  sessionId: string;
  photoId: string;
  isFavorite: boolean;
  rating?: number;
  note: string;
}

export const DEFAULT_LAYOUT_CONFIG: SiteLayoutConfig = {
  sectionOrder: ['hero', 'about', 'cv', 'portfolio', 'services', 'mission', 'contact'],
  hiddenSections: [],
  defaultLang: 'en',
  showCvButton: true,
  showClientPortalButton: true,
  brandNameAr: 'إنعام عثمان',
  brandNameEn: 'ENAAM OSMAN',
  portraitUrl: '',
  portraitFocusY: 38,
  portraitZoom: 1.06,
  portraitDefaultMode: 'color',
  heroBgUrl: '',
  heroBgOpacity: 0.36,
  availabilityEnabled: true,
  availabilityTextEn: 'Available for Field Missions · Sudan & Regional · Response < 24h',
  availabilityTextAr: 'متاحة للمهمات الميدانية · السودان والإقليم · الرد خلال 24 ساعة',
  loaderConfig: {
    enabled: true,
    kickerText: '35MM',
    showFStop: true,
    speed: 'normal',
    frequency: 'always',
  },
  featureSwitches: {
    showHeaderThemeToggle: true,
    showHeroPrimaryBtn: true,
    showHeroSecondaryBtn: true,
    showHeroScrollCue: true,
    showAboutLensFocus: true,
    showAboutFilmSwitch: true,
    showAboutStats: true,
    showCvPdfBtn: true,
    showWallArtSimulator: true,
    showExifMetadata: true,
    showPortfolioShareBtn: true,
    lockLightboxDarkMode: false,
    lockWallArtDarkMode: false,
    showBookingWhatsappBtn: true,
    showBookingEmailBtn: true,
    showPortalDemoSample: true,
    showFooterSocials: true,
    showFooterBackToTop: true,
  },
  uiCustomization: {
    cvCardIcons: ['fa-graduation-cap', 'fa-award', 'fa-camera', 'fa-handshake'],
    heroPrimaryBtnIcon: 'fa-images',
    heroSecondaryBtnIcon: 'fa-envelope',
    footerPortalBtnIcon: 'fa-key',
    portalDemoPin: '202601',
    portalDemoLabelAr: 'جلسة تجريبية',
    portalDemoLabelEn: 'UNICEF Demo',
    wallartSmallSpec: '50 × 70 cm (A2 Exhibition Print)',
    wallartLargeSpec: '70 × 100 cm (Grand Collector Edition)',
    wallartPaperSpec: 'Hahnemühle 308gsm Cotton Rag',
  },
};

export function normalizeSiteLayout(raw?: Partial<SiteLayoutConfig> | null): SiteLayoutConfig {
  const source = raw || {};
  const rawIcons = source.uiCustomization?.cvCardIcons;
  const cvCardIcons: [string, string, string, string] =
    Array.isArray(rawIcons) && rawIcons.length === 4
      ? [
          rawIcons[0] || DEFAULT_LAYOUT_CONFIG.uiCustomization!.cvCardIcons[0],
          rawIcons[1] || DEFAULT_LAYOUT_CONFIG.uiCustomization!.cvCardIcons[1],
          rawIcons[2] || DEFAULT_LAYOUT_CONFIG.uiCustomization!.cvCardIcons[2],
          rawIcons[3] || DEFAULT_LAYOUT_CONFIG.uiCustomization!.cvCardIcons[3],
        ]
      : [...DEFAULT_LAYOUT_CONFIG.uiCustomization!.cvCardIcons];

  const validSections = new Set<SiteSectionId>([
    'hero',
    'about',
    'cv',
    'portfolio',
    'mission',
    'services',
    'contact',
  ]);
  const safeOrder = Array.isArray(source.sectionOrder)
    ? source.sectionOrder.filter((id): id is SiteSectionId => validSections.has(id))
    : [];
  const safeHidden = Array.isArray(source.hiddenSections)
    ? source.hiddenSections.filter((id): id is SiteSectionId => validSections.has(id))
    : [...DEFAULT_LAYOUT_CONFIG.hiddenSections];

  const rawLoader = source.loaderConfig;
  const loaderSpeed =
    rawLoader?.speed === 'fast' || rawLoader?.speed === 'cinematic' ? rawLoader.speed : 'normal';
  const loaderFrequency =
    rawLoader?.frequency === 'once_per_session' ? 'once_per_session' : 'always';

  return {
    ...DEFAULT_LAYOUT_CONFIG,
    ...source,
    brandNameAr:
      typeof source.brandNameAr === 'string' && source.brandNameAr.trim()
        ? source.brandNameAr
        : DEFAULT_LAYOUT_CONFIG.brandNameAr,
    brandNameEn:
      typeof source.brandNameEn === 'string' && source.brandNameEn.trim()
        ? source.brandNameEn
        : DEFAULT_LAYOUT_CONFIG.brandNameEn,
    defaultLang: source.defaultLang === 'ar' ? 'ar' : 'en',
    showCvButton:
      typeof source.showCvButton === 'boolean'
        ? source.showCvButton
        : DEFAULT_LAYOUT_CONFIG.showCvButton,
    showClientPortalButton:
      typeof source.showClientPortalButton === 'boolean'
        ? source.showClientPortalButton
        : DEFAULT_LAYOUT_CONFIG.showClientPortalButton,
    sectionOrder: safeOrder.length > 0 ? safeOrder : [...DEFAULT_LAYOUT_CONFIG.sectionOrder],
    hiddenSections: safeHidden,
    loaderConfig: {
      enabled:
        typeof rawLoader?.enabled === 'boolean'
          ? rawLoader.enabled
          : DEFAULT_LAYOUT_CONFIG.loaderConfig!.enabled,
      kickerText:
        typeof rawLoader?.kickerText === 'string'
          ? rawLoader.kickerText
          : DEFAULT_LAYOUT_CONFIG.loaderConfig!.kickerText,
      showFStop:
        typeof rawLoader?.showFStop === 'boolean'
          ? rawLoader.showFStop
          : DEFAULT_LAYOUT_CONFIG.loaderConfig!.showFStop,
      speed: loaderSpeed,
      frequency: loaderFrequency,
    },
    featureSwitches: {
      ...DEFAULT_LAYOUT_CONFIG.featureSwitches!,
      ...(source.featureSwitches && typeof source.featureSwitches === 'object'
        ? source.featureSwitches
        : {}),
    },
    uiCustomization: {
      ...DEFAULT_LAYOUT_CONFIG.uiCustomization!,
      ...(source.uiCustomization && typeof source.uiCustomization === 'object'
        ? source.uiCustomization
        : {}),
      cvCardIcons,
    },
  };
}

export const DEFAULT_SEO_CONFIG: SiteSeoConfig = {
  siteTitleEn: 'Enaam Ali Osman | Documentary Photographer',
  siteTitleAr: 'إنعام علي عثمان | مصورة وثائقية وقصص بصرية',
  metaDescriptionEn:
    'Portfolio website of Enaam Ali Osman, a documentary photographer and visual storyteller documenting humanitarian and community initiatives.',
  metaDescriptionAr:
    'الموقع الرسمي للمصورة الوثائقية إنعام علي عثمان — توثيق بصري للمبادرات الإنسانية والمجتمعية والورش الميدانية.',
  ogImageUrl: '',
  whatsappNumber: '249117789498',
  contactEmail: 'enaam.osman@documentary.studio',
  instagramUrl: 'https://www.instagram.com/enaam_creation?igsh=azVxMWZveDJlOTFz',
  facebookUrl: 'https://www.facebook.com/share/1HD2tAfyVD/',
  linkedinUrl:
    'https://www.linkedin.com/in/enaam-ali-6a482a306?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app',
};

export const DEFAULT_CONTENT_OVERRIDES: SiteContentOverrides = {
  ar: {},
  en: {},
};

export const DEFAULT_CATALOG_CONFIG: SiteCatalogConfig = {
  portfolioCategories: [
    { id: 'humanitarian', labelAr: 'إنساني', labelEn: 'Humanitarian', visible: true },
    { id: 'community', labelAr: 'مجتمعي', labelEn: 'Community', visible: true },
    { id: 'documentary', labelAr: 'وثائقي', labelEn: 'Documentary', visible: true },
    { id: 'workshops', labelAr: 'ورش عمل', labelEn: 'Workshops', visible: true },
  ],
  coverageGenres: [
    {
      id: 'humanitarian',
      labelAr: 'توثيق إنساني وتنموي للمنظمات',
      labelEn: 'Humanitarian & Development Documentation',
      descriptionAr: 'تغطية ميدانية شاملة لبرامج الإغاثة والمناصرة والتقارير السنوية',
      descriptionEn: 'Field missions for UN agencies, NGOs & annual impact reports',
      visible: true,
    },
    {
      id: 'workshops',
      labelAr: 'ورش تدريب وبناء قدرات الشباب',
      labelEn: 'Storytelling & Youth Capacity Building',
      descriptionAr: 'تدريب عملي على التصوير الوثائقي والسرد البصري للفرق المحلية',
      descriptionEn: 'Hands-on visual journalism & community storytelling training',
      visible: true,
    },
    {
      id: 'event',
      labelAr: 'تغطية مؤتمرات ومبادرات مجتمعية',
      labelEn: 'Conferences & Community Initiatives',
      descriptionAr: 'توثيق احترافي للندوات والمنتديات والفعاليات الميدانية',
      descriptionEn: 'Editorial coverage of forums, summits & civic campaigns',
      visible: true,
    },
    {
      id: 'editorial',
      labelAr: 'سرد بصري وبورتريه ميداني مخصص',
      labelEn: 'Custom Editorial Portraiture & Field Stories',
      descriptionAr: 'قصص إنسانية مطوّلة وبورتريهات وثائقية للصحافة والمعارض',
      descriptionEn: 'Long-form visual essays & documentary portraits for press',
      visible: true,
    },
  ],
  budgetTiers: [
    {
      id: '300-800',
      labelAr: 'مبادرات ومشاريع محلية',
      labelEn: 'Local Initiative',
      priceTagAr: '$300 - $800',
      priceTagEn: '$300 - $800',
      descriptionAr: 'جلسة ليوم واحد أو تغطية ميدانية مركّزة مع تسليم مختار',
      descriptionEn: 'Single-day assignment or focused local community documentation',
      visible: true,
    },
    {
      id: '800-2000',
      labelAr: 'تغطية قياسية متكاملة',
      labelEn: 'Standard Coverage',
      priceTagAr: '$800 - $2,000',
      priceTagEn: '$800 - $2,000',
      descriptionAr: 'توثيق 2-3 أيام مع معرض عملاء خاص وملفات جاهزة للنشر',
      descriptionEn: '2-3 day field coverage with private proofing & press deliverables',
      visible: true,
    },
    {
      id: '2000-5000',
      labelAr: 'حملة ميدانية متعددة الأيام',
      labelEn: 'Multi-Day Campaign',
      priceTagAr: '$2,000 - $5,000',
      priceTagEn: '$2,000 - $5,000',
      descriptionAr: 'تغطية إقليمية متكاملة مع قصص فيديو قصيرة وأرشيف RAW',
      descriptionEn: 'Multi-location campaign, curated essay set & licensing kit',
      visible: true,
    },
    {
      id: '5000+',
      labelAr: 'مشروع توثيقي استراتيجي',
      labelEn: 'Strategic Longitudinal Mission',
      priceTagAr: '$5,000+',
      priceTagEn: '$5,000+',
      descriptionAr: 'شراكة توثيقية ممتدة لتقارير الأمم المتحدة والمعارض الدولية',
      descriptionEn: 'Extended regional documentation for UN reports & exhibitions',
      visible: true,
    },
  ],
  aboutStats: [
    {
      id: 'stat-years',
      valueAr: '2+',
      valueEn: '2+',
      labelAr: 'سنوات خبرة',
      labelEn: 'Years Experience',
      visible: true,
    },
    {
      id: 'stat-projects',
      valueAr: '57+',
      valueEn: '57+',
      labelAr: 'مشروع منجز',
      labelEn: 'Projects Done',
      visible: true,
    },
    {
      id: 'stat-workshops',
      valueAr: '7+',
      valueEn: '7+',
      labelAr: 'ورشة تدريبية',
      labelEn: 'Workshops Held',
      visible: true,
    },
  ],
  missionCards: [
    {
      id: 'mission-1',
      numberBadge: '01',
      titleAr: 'التقاط الجوهر',
      titleEn: 'Capture the Essence',
      descAr: 'توثيق الأثر الحقيقي للمبادرات الإنسانية والتنموية ميدانياً.',
      descEn: 'Documenting real progress in humanitarian and development initiatives.',
      visible: true,
    },
    {
      id: 'mission-2',
      numberBadge: '02',
      titleAr: 'الكرامة الإنسانية',
      titleEn: 'Human Dignity',
      descAr: 'رواية كل قصة إنسانية باحترام وأمانة وحفظ للكرامة.',
      descEn: 'Telling every story with respect, ethics, and compassion.',
      visible: true,
    },
    {
      id: 'mission-3',
      numberBadge: '03',
      titleAr: 'تضخيم الأصوات',
      titleEn: 'Amplify Voices',
      descAr: 'إيصال أصوات النساء والشباب والمجتمعات المحلية بصرياً.',
      descEn: 'Elevating voices of women, youth, and local communities.',
      visible: true,
    },
    {
      id: 'mission-4',
      numberBadge: '04',
      titleAr: 'محتوى احترافي',
      titleEn: 'Professional Content',
      descAr: 'محتوى بصري مؤثر مخصص للتقارير وحملات المناصرة.',
      descEn: 'High-impact photography crafted for reports and advocacy.',
      visible: true,
    },
  ],
  serviceCards: [
    {
      id: 'service-1',
      icon: 'fa-camera',
      titleAr: 'التصوير الوثائقي',
      titleEn: 'Documentary Photography',
      descAr: 'تغطية ميدانية أصيلة تعكس الأثر الإنساني والمجتمعي.',
      descEn: 'Authentic field coverage showing real community impact.',
      genreId: 'humanitarian',
      visible: true,
    },
    {
      id: 'service-2',
      icon: 'fa-video',
      titleAr: 'الإنتاج المرئي',
      titleEn: 'Visual Production',
      descAr: 'إنتاج محتوى مرئي احترافي للتقارير والحملات التوعوية.',
      descEn: 'Publication-ready multimedia stories for reports and campaigns.',
      genreId: 'editorial',
      visible: true,
    },
    {
      id: 'service-3',
      icon: 'fa-chalkboard-teacher',
      titleAr: 'التدريب والتأهيل',
      titleEn: 'Training & Capacity Building',
      descAr: 'ورش عملية في التصوير الوثائقي والسرد البصري للفرق.',
      descEn: 'Hands-on visual storytelling workshops for teams and NGOs.',
      genreId: 'workshops',
      visible: true,
    },
    {
      id: 'service-4',
      icon: 'fa-pen-nib',
      titleAr: 'السرد البصري',
      titleEn: 'Visual Storytelling',
      descAr: 'بناء استراتيجيات سرد بصري توصل رسالتك بفعالية.',
      descEn: 'Strategic visual narratives crafted to move your audience.',
      genreId: 'editorial',
      visible: true,
    },
    {
      id: 'service-5',
      icon: 'fa-users',
      titleAr: 'تغطية الفعاليات',
      titleEn: 'Event Coverage',
      descAr: 'تغطية احترافية شاملة للمؤتمرات والورش والمنتديات.',
      descEn: 'Editorial coverage of conferences, workshops, and forums.',
      genreId: 'event',
      visible: true,
    },
    {
      id: 'service-6',
      icon: 'fa-globe',
      titleAr: 'الاستشارات',
      titleEn: 'Consultations',
      descAr: 'استشارات متخصصة في الاتصال البصري للمنظمات.',
      descEn: 'Visual communication advisory tailored for civil society.',
      genreId: 'humanitarian',
      visible: true,
    },
  ],
};
