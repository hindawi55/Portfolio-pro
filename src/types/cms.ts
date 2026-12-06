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
  availabilityEnabled?: boolean;
  availabilityTextEn?: string;
  availabilityTextAr?: string;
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

export interface SiteCatalogConfig {
  portfolioCategories: CatalogCategoryItem[];
  coverageGenres: CatalogOptionItem[];
  budgetTiers: CatalogOptionItem[];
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
  availabilityEnabled: true,
  availabilityTextEn: 'Available for Field Missions · Sudan & Regional · Response < 24h',
  availabilityTextAr: 'متاحة للمهمات الميدانية · السودان والإقليم · الرد خلال 24 ساعة',
};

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
};
