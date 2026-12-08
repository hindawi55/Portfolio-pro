/**
 * Harmonized Design System Presets & Blueprint Schema
 * Provides 10 museum-grade 60-30-10 color palettes, bilingual font library,
 * smart pairing presets, and geometric px typography/spacing blueprint types.
 */

export type ThemeSurfaceTokens = {
  primary: string;
  secondary: string;
  bgDark: string;
  bgCard: string;
  bgElevated: string;
  accent: string;
  accentLight: string;
  accentRgb: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  gradient1: string;
};

export interface ColorPalettePreset {
  id: string;
  nameAr: string;
  nameEn: string;
  mode: 'dark' | 'light';
  swatches: [string, string, string];
  tokens: ThemeSurfaceTokens;
}

export type HarmonyStrategy = 'analogous' | 'complementary' | 'monochromatic';

export interface CustomPaletteConfig {
  seedHex: string;
  mode: 'dark' | 'light';
  harmony: HarmonyStrategy;
  swatches: [string, string, string];
  tokens: ThemeSurfaceTokens;
}

export type FontPersonality = 'editorial' | 'geometric' | 'classic' | 'modern';

export interface FontCatalogEntry {
  id: string;
  name: string;
  nameAr: string;
  lang: 'ar' | 'en';
  personality: FontPersonality;
  role: 'display' | 'body' | 'both';
  cssFamily: string;
  googleQuery: string;
  recommendedPartners: string[];
  crossLangPartners: string[];
}

export interface CustomFontSelection {
  displayAr: string;
  bodyAr: string;
  displayEn: string;
  bodyEn: string;
}

export interface TypographyPairingPreset {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  googleFontsQuery: string;
  tokens: {
    fontDisplayEn: string;
    fontDisplayAr: string;
    fontBodyEn: string;
    fontBodyAr: string;
  };
}

export interface RhythmPreset {
  id: 'compact' | 'balanced' | 'airy';
  nameAr: string;
  nameEn: string;
  tokens: {
    leadingAr: string;
    leadingEn: string;
    headingToBody: string;
    paragraphGap: string;
    cardPadding: string;
    sectionBlock: string;
  };
}

export type BlueprintRatioId = 'major-third' | 'perfect-fourth' | 'golden-ratio' | 'custom';

export interface GeometricBlueprint {
  enabled: boolean;
  ratioId: BlueprintRatioId;
  heroDisplayPx: number;
  sectionHeadingPx: number;
  cardHeadingPx: number;
  bodyPx: number;
  captionPx: number;
  headingToBodyPx: number;
  paragraphGapPx: number;
  cardPaddingPx: number;
  sectionBlockPx: number;
  leadingAr: number;
  leadingEn: number;
}

export interface SiteThemeConfig {
  paletteId: string;
  typographyId: string;
  rhythmId: 'compact' | 'balanced' | 'airy';
  customAccent?: string;
  customPalette?: CustomPaletteConfig;
  customFonts?: CustomFontSelection;
  blueprint?: GeometricBlueprint;
}

export const COLOR_PALETTE_PRESETS: ColorPalettePreset[] = [
  {
    id: 'obsidian-gold',
    nameAr: 'السبج المتحفي والذهب الدافئ',
    nameEn: 'Obsidian & Champagne Gold',
    mode: 'dark',
    swatches: ['#090a0d', '#161920', '#e2b170'],
    tokens: {
      primary: '#0c0e12',
      secondary: '#161920',
      bgDark: '#090a0d',
      bgCard: '#12151b',
      bgElevated: '#191d26',
      accent: '#e2b170',
      accentLight: '#f5cf96',
      accentRgb: '226, 177, 112',
      textPrimary: '#f8fafc',
      textSecondary: '#cbd5e1',
      textMuted: '#8a95a8',
      border: '#252b37',
      gradient1: 'linear-gradient(135deg, #e2b170 0%, #f7d6a5 50%, #d49c55 100%)',
    },
  },
  {
    id: 'midnight-sapphire',
    nameAr: 'الياقوت الليلي والعنبر',
    nameEn: 'Midnight Sapphire & Amber',
    mode: 'dark',
    swatches: ['#070b14', '#111a2e', '#eab308'],
    tokens: {
      primary: '#0a101d',
      secondary: '#111a2e',
      bgDark: '#070b14',
      bgCard: '#0f172a',
      bgElevated: '#18243f',
      accent: '#eab308',
      accentLight: '#fde047',
      accentRgb: '234, 179, 8',
      textPrimary: '#f8fafc',
      textSecondary: '#cbd5e1',
      textMuted: '#94a3b8',
      border: '#23314f',
      gradient1: 'linear-gradient(135deg, #eab308 0%, #fde047 50%, #ca8a04 100%)',
    },
  },
  {
    id: 'warm-espresso',
    nameAr: 'الإسبريسو الدافئ والنحاس',
    nameEn: 'Warm Espresso & Copper',
    mode: 'dark',
    swatches: ['#100c0a', '#1d1613', '#d99163'],
    tokens: {
      primary: '#140f0d',
      secondary: '#1d1613',
      bgDark: '#100c0a',
      bgCard: '#191310',
      bgElevated: '#241b17',
      accent: '#d99163',
      accentLight: '#f0b892',
      accentRgb: '217, 145, 99',
      textPrimary: '#faf5f0',
      textSecondary: '#d6cbc2',
      textMuted: '#9e8f84',
      border: '#332721',
      gradient1: 'linear-gradient(135deg, #d99163 0%, #f0b892 50%, #b86f44 100%)',
    },
  },
  {
    id: 'emerald-noir',
    nameAr: 'الزمرد الداكن والشامبانيا',
    nameEn: 'Emerald Noir & Soft Gold',
    mode: 'dark',
    swatches: ['#070f0c', '#0f1e18', '#d6b87c'],
    tokens: {
      primary: '#0a1410',
      secondary: '#0f1e18',
      bgDark: '#070f0c',
      bgCard: '#0e1b16',
      bgElevated: '#152922',
      accent: '#d6b87c',
      accentLight: '#eed6a5',
      accentRgb: '214, 184, 124',
      textPrimary: '#f4f8f6',
      textSecondary: '#c7d7d0',
      textMuted: '#849c92',
      border: '#1f362d',
      gradient1: 'linear-gradient(135deg, #d6b87c 0%, #eed6a5 50%, #b89658 100%)',
    },
  },
  {
    id: 'burgundy-velvet',
    nameAr: 'الخمري المخملي والذهب الوردي',
    nameEn: 'Velvet Burgundy & Rose Gold',
    mode: 'dark',
    swatches: ['#12080c', '#211017', '#e5a49c'],
    tokens: {
      primary: '#170a0f',
      secondary: '#211017',
      bgDark: '#12080c',
      bgCard: '#1b0d13',
      bgElevated: '#28141d',
      accent: '#e5a49c',
      accentLight: '#f6cbc5',
      accentRgb: '229, 164, 156',
      textPrimary: '#fdf7f7',
      textSecondary: '#dfd0d2',
      textMuted: '#a68c91',
      border: '#3a1f2a',
      gradient1: 'linear-gradient(135deg, #e5a49c 0%, #f6cbc5 50%, #c98077 100%)',
    },
  },
  {
    id: 'nordic-slate',
    nameAr: 'الأردواز الاسكندنافي والثلج الدافئ',
    nameEn: 'Nordic Slate & Warm Ice',
    mode: 'dark',
    swatches: ['#0c1015', '#17202b', '#8ecae6'],
    tokens: {
      primary: '#0f151c',
      secondary: '#17202b',
      bgDark: '#0c1015',
      bgCard: '#131a23',
      bgElevated: '#1c2633',
      accent: '#8ecae6',
      accentLight: '#bce3f5',
      accentRgb: '142, 202, 230',
      textPrimary: '#f8fafc',
      textSecondary: '#cbd5e1',
      textMuted: '#8d9cb0',
      border: '#263445',
      gradient1: 'linear-gradient(135deg, #8ecae6 0%, #bce3f5 50%, #5da8cc 100%)',
    },
  },
  {
    id: 'monochrome-leica',
    nameAr: 'اللايكا الفضي الكلاسيكي',
    nameEn: 'Leica Graphite & Silver',
    mode: 'dark',
    swatches: ['#0a0a0b', '#17171a', '#e4e4e7'],
    tokens: {
      primary: '#0e0e10',
      secondary: '#17171a',
      bgDark: '#0a0a0b',
      bgCard: '#141417',
      bgElevated: '#1f1f24',
      accent: '#e4e4e7',
      accentLight: '#ffffff',
      accentRgb: '228, 228, 231',
      textPrimary: '#fafafa',
      textSecondary: '#d4d4d8',
      textMuted: '#9ca3af',
      border: '#2c2c33',
      gradient1: 'linear-gradient(135deg, #e4e4e7 0%, #ffffff 50%, #a1a1aa 100%)',
    },
  },
  {
    id: 'editorial-ivory',
    nameAr: 'العاجي النهاري الفاخر',
    nameEn: 'Editorial Ivory & Bronze',
    mode: 'light',
    swatches: ['#f8f6f2', '#ffffff', '#9a6b2f'],
    tokens: {
      primary: '#f1ede6',
      secondary: '#e8e2d8',
      bgDark: '#f8f6f2',
      bgCard: '#ffffff',
      bgElevated: '#f3efe8',
      accent: '#9a6b2f',
      accentLight: '#b9833d',
      accentRgb: '154, 107, 47',
      textPrimary: '#0f172a',
      textSecondary: '#475569',
      textMuted: '#64748b',
      border: '#dfd7ca',
      gradient1: 'linear-gradient(135deg, #9a6b2f 0%, #c08a42 50%, #7c5422 100%)',
    },
  },
  {
    id: 'alabaster-ink',
    nameAr: 'المرمر الدافئ والحبر الصحفي',
    nameEn: 'Alabaster & Editorial Ink',
    mode: 'light',
    swatches: ['#f6f7f9', '#ffffff', '#1e3a5f'],
    tokens: {
      primary: '#eef0f4',
      secondary: '#e4e8ef',
      bgDark: '#f6f7f9',
      bgCard: '#ffffff',
      bgElevated: '#eff2f6',
      accent: '#1e3a5f',
      accentLight: '#2f5485',
      accentRgb: '30, 58, 95',
      textPrimary: '#0f172a',
      textSecondary: '#334155',
      textMuted: '#64748b',
      border: '#d5dde7',
      gradient1: 'linear-gradient(135deg, #1e3a5f 0%, #2f5485 50%, #152944 100%)',
    },
  },
  {
    id: 'desert-sandstone',
    nameAr: 'الرمال الدافئة والزيتون الداكن',
    nameEn: 'Desert Sandstone & Deep Olive',
    mode: 'light',
    swatches: ['#f5f1e8', '#fcfaf5', '#4b5e3c'],
    tokens: {
      primary: '#ede7da',
      secondary: '#e2dac9',
      bgDark: '#f5f1e8',
      bgCard: '#fcfaf5',
      bgElevated: '#efe9dc',
      accent: '#4b5e3c',
      accentLight: '#647c51',
      accentRgb: '75, 94, 60',
      textPrimary: '#1c1917',
      textSecondary: '#44403c',
      textMuted: '#78716c',
      border: '#dcd3c0',
      gradient1: 'linear-gradient(135deg, #4b5e3c 0%, #647c51 50%, #37462b 100%)',
    },
  },
];

export const ARABIC_FONTS: FontCatalogEntry[] = [
  {
    id: 'cairo',
    name: 'Cairo',
    nameAr: 'كايرو (Cairo)',
    lang: 'ar',
    personality: 'editorial',
    role: 'both',
    cssFamily: "'Cairo', 'IBM Plex Sans Arabic', sans-serif",
    googleQuery: 'Cairo:wght@400;500;600;700;800',
    recommendedPartners: ['cairo', 'ibm-plex-arabic', 'almarai'],
    crossLangPartners: ['inter', 'bebas-neue', 'plus-jakarta'],
  },
  {
    id: 'ibm-plex-arabic',
    name: 'IBM Plex Sans Arabic',
    nameAr: 'آي بي إم بليكس عربي',
    lang: 'ar',
    personality: 'editorial',
    role: 'both',
    cssFamily: "'IBM Plex Sans Arabic', 'Cairo', sans-serif",
    googleQuery: 'IBM+Plex+Sans+Arabic:wght@300;400;500;600;700',
    recommendedPartners: ['ibm-plex-arabic', 'cairo'],
    crossLangPartners: ['plus-jakarta', 'inter', 'space-grotesk'],
  },
  {
    id: 'tajawal',
    name: 'Tajawal',
    nameAr: 'تجوّل (Tajawal)',
    lang: 'ar',
    personality: 'modern',
    role: 'both',
    cssFamily: "'Tajawal', 'Cairo', sans-serif",
    googleQuery: 'Tajawal:wght@400;500;700;800',
    recommendedPartners: ['tajawal', 'almarai'],
    crossLangPartners: ['playfair', 'inter', 'outfit'],
  },
  {
    id: 'readex-pro',
    name: 'Readex Pro',
    nameAr: 'ريدكس برو (Readex Pro)',
    lang: 'ar',
    personality: 'geometric',
    role: 'both',
    cssFamily: "'Readex Pro', 'Cairo', sans-serif",
    googleQuery: 'Readex+Pro:wght@400;500;600;700',
    recommendedPartners: ['readex-pro', 'cairo'],
    crossLangPartners: ['outfit', 'space-grotesk', 'inter'],
  },
  {
    id: 'amiri',
    name: 'Amiri',
    nameAr: 'أميري الكلاسيكي (Amiri)',
    lang: 'ar',
    personality: 'classic',
    role: 'display',
    cssFamily: "'Amiri', 'Cairo', serif",
    googleQuery: 'Amiri:wght@400;700',
    recommendedPartners: ['ibm-plex-arabic', 'tajawal', 'cairo'],
    crossLangPartners: ['playfair', 'cormorant'],
  },
  {
    id: 'almarai',
    name: 'Almarai',
    nameAr: 'المراعي الواضح (Almarai)',
    lang: 'ar',
    personality: 'modern',
    role: 'body',
    cssFamily: "'Almarai', 'Cairo', sans-serif",
    googleQuery: 'Almarai:wght@400;700;800',
    recommendedPartners: ['cairo', 'tajawal', 'changa'],
    crossLangPartners: ['inter', 'plus-jakarta'],
  },
  {
    id: 'changa',
    name: 'Changa',
    nameAr: 'تشانغا العريض (Changa)',
    lang: 'ar',
    personality: 'geometric',
    role: 'display',
    cssFamily: "'Changa', 'Cairo', sans-serif",
    googleQuery: 'Changa:wght@500;600;700;800',
    recommendedPartners: ['almarai', 'cairo', 'ibm-plex-arabic'],
    crossLangPartners: ['bebas-neue', 'space-grotesk', 'outfit'],
  },
];

export const ENGLISH_FONTS: FontCatalogEntry[] = [
  {
    id: 'bebas-neue',
    name: 'Bebas Neue',
    nameAr: 'بيباس نوي (Display)',
    lang: 'en',
    personality: 'editorial',
    role: 'display',
    cssFamily: "'Bebas Neue', 'Inter', sans-serif",
    googleQuery: 'Bebas+Neue',
    recommendedPartners: ['inter', 'plus-jakarta'],
    crossLangPartners: ['cairo', 'changa'],
  },
  {
    id: 'inter',
    name: 'Inter',
    nameAr: 'إنتر (Inter)',
    lang: 'en',
    personality: 'editorial',
    role: 'both',
    cssFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    googleQuery: 'Inter:wght@400;500;600;700',
    recommendedPartners: ['inter', 'bebas-neue', 'playfair'],
    crossLangPartners: ['cairo', 'ibm-plex-arabic'],
  },
  {
    id: 'plus-jakarta',
    name: 'Plus Jakarta Sans',
    nameAr: 'بلس جاكارتا (Jakarta)',
    lang: 'en',
    personality: 'modern',
    role: 'both',
    cssFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    googleQuery: 'Plus+Jakarta+Sans:wght@400;500;600;700;800',
    recommendedPartners: ['plus-jakarta', 'bebas-neue'],
    crossLangPartners: ['ibm-plex-arabic', 'cairo'],
  },
  {
    id: 'playfair',
    name: 'Playfair Display',
    nameAr: 'بلايفير المتحفي (Serif)',
    lang: 'en',
    personality: 'classic',
    role: 'display',
    cssFamily: "'Playfair Display', Georgia, serif",
    googleQuery: 'Playfair+Display:wght@500;600;700',
    recommendedPartners: ['inter', 'plus-jakarta'],
    crossLangPartners: ['amiri', 'tajawal'],
  },
  {
    id: 'cormorant',
    name: 'Cormorant Garamond',
    nameAr: 'كورمورانت الكلاسيكي (Serif)',
    lang: 'en',
    personality: 'classic',
    role: 'display',
    cssFamily: "'Cormorant Garamond', Georgia, serif",
    googleQuery: 'Cormorant+Garamond:wght@500;600;700',
    recommendedPartners: ['inter', 'outfit'],
    crossLangPartners: ['amiri', 'tajawal'],
  },
  {
    id: 'outfit',
    name: 'Outfit',
    nameAr: 'أوتفيت الهندسي (Outfit)',
    lang: 'en',
    personality: 'geometric',
    role: 'both',
    cssFamily: "'Outfit', 'Inter', sans-serif",
    googleQuery: 'Outfit:wght@400;500;600;700',
    recommendedPartners: ['outfit', 'space-grotesk'],
    crossLangPartners: ['readex-pro', 'tajawal'],
  },
  {
    id: 'space-grotesk',
    name: 'Space Grotesk',
    nameAr: 'سبيس جروتيسك (Modern)',
    lang: 'en',
    personality: 'geometric',
    role: 'display',
    cssFamily: "'Space Grotesk', 'Inter', sans-serif",
    googleQuery: 'Space+Grotesk:wght@500;600;700',
    recommendedPartners: ['inter', 'plus-jakarta'],
    crossLangPartners: ['ibm-plex-arabic', 'readex-pro'],
  },
];

export const TYPOGRAPHY_PAIRING_PRESETS: TypographyPairingPreset[] = [
  {
    id: 'luxe-cairo-inter',
    nameAr: 'كايرو + إنتر (هوية Luxe Pro المعتمدة)',
    nameEn: 'Cairo + Inter (Luxe Pro Editorial)',
    descriptionAr: 'توازن بصري مثالي للعناوين والنصوص الطويلة مع وضوح فائق للتشكيل العربي',
    descriptionEn: 'Crisp editorial clarity pairing Cairo for Arabic with Inter & Bebas Neue for English',
    googleFontsQuery:
      'Cairo:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&family=Bebas+Neue',
    tokens: {
      fontDisplayEn: "'Bebas Neue', 'Inter', sans-serif",
      fontDisplayAr: "'Cairo', 'IBM Plex Sans Arabic', sans-serif",
      fontBodyEn: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      fontBodyAr: "'Cairo', 'IBM Plex Sans Arabic', sans-serif",
    },
  },
  {
    id: 'editorial-plex',
    nameAr: 'آي بي إم بليكس + جاكارتا (توثيقي صحفي)',
    nameEn: 'IBM Plex Arabic + Plus Jakarta (Journalistic)',
    descriptionAr: 'طابع صحفي دولي رصين مناسب للمنظمات الدولية والتقارير الوثائقية',
    descriptionEn: 'Authoritative photojournalism pairing built for international editorial desks',
    googleFontsQuery:
      'IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Bebas+Neue',
    tokens: {
      fontDisplayEn: "'Bebas Neue', 'Plus Jakarta Sans', sans-serif",
      fontDisplayAr: "'IBM Plex Sans Arabic', 'Cairo', sans-serif",
      fontBodyEn: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      fontBodyAr: "'IBM Plex Sans Arabic', 'Cairo', sans-serif",
    },
  },
  {
    id: 'museum-tajawal',
    nameAr: 'تجوّل + بلايفير (معرض فني فاخر)',
    nameEn: 'Tajawal + Playfair Display (Fine Art Museum)',
    descriptionAr: 'أناقة كلاسيكية فنية تبرز المعارض المتحفية والأعمال المطبوعة',
    descriptionEn: 'Refined serif gallery elegance suited for fine-art monographs and exhibitions',
    googleFontsQuery:
      'Tajawal:wght@400;500;700;800&family=Playfair+Display:wght@500;600;700&family=Inter:wght@400;500;600',
    tokens: {
      fontDisplayEn: "'Playfair Display', Georgia, serif",
      fontDisplayAr: "'Tajawal', 'Cairo', sans-serif",
      fontBodyEn: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      fontBodyAr: "'Tajawal', 'Cairo', sans-serif",
    },
  },
  {
    id: 'modern-readex',
    nameAr: 'ريدكس برو + أوتفيت (معاصر حداثي)',
    nameEn: 'Readex Pro + Outfit (Contemporary Studio)',
    descriptionAr: 'خطوط هندسية ناعمة ومقروئية عالية جداً على الهواتف الذكية',
    descriptionEn: 'Geometric contemporary pairing engineered for effortless mobile reading',
    googleFontsQuery:
      'Readex+Pro:wght@400;500;600;700&family=Outfit:wght@400;500;600;700&family=Bebas+Neue',
    tokens: {
      fontDisplayEn: "'Outfit', 'Bebas Neue', sans-serif",
      fontDisplayAr: "'Readex Pro', 'Cairo', sans-serif",
      fontBodyEn: "'Outfit', -apple-system, BlinkMacSystemFont, sans-serif",
      fontBodyAr: "'Readex Pro', 'Cairo', sans-serif",
    },
  },
];

export const RHYTHM_PRESETS: RhythmPreset[] = [
  {
    id: 'compact',
    nameAr: 'مكثّف أنيق',
    nameEn: 'Editorial Compact',
    tokens: {
      leadingAr: '1.72',
      leadingEn: '1.58',
      headingToBody: 'clamp(0.75rem, 1.4vw, 1rem)',
      paragraphGap: 'clamp(0.85rem, 1.6vw, 1.15rem)',
      cardPadding: 'clamp(1rem, 2.2vw, 1.5rem)',
      sectionBlock: 'clamp(2.25rem, 3.8vw, 3.5rem)',
    },
  },
  {
    id: 'balanced',
    nameAr: 'متوازن آمن (موصى به)',
    nameEn: 'Safe Balanced (Recommended)',
    tokens: {
      leadingAr: '1.85',
      leadingEn: '1.68',
      headingToBody: 'clamp(0.9rem, 1.8vw, 1.25rem)',
      paragraphGap: 'clamp(1.05rem, 2vw, 1.4rem)',
      cardPadding: 'clamp(1.25rem, 2.8vw, 1.85rem)',
      sectionBlock: 'clamp(2.75rem, 4.8vw, 4.25rem)',
    },
  },
  {
    id: 'airy',
    nameAr: 'متحفي واسع',
    nameEn: 'Museum Airy',
    tokens: {
      leadingAr: '1.98',
      leadingEn: '1.78',
      headingToBody: 'clamp(1.1rem, 2.2vw, 1.5rem)',
      paragraphGap: 'clamp(1.25rem, 2.4vw, 1.7rem)',
      cardPadding: 'clamp(1.5rem, 3.2vw, 2.25rem)',
      sectionBlock: 'clamp(3.25rem, 5.8vw, 5.25rem)',
    },
  },
];

export const DEFAULT_CUSTOM_FONTS: CustomFontSelection = {
  displayAr: 'cairo',
  bodyAr: 'cairo',
  displayEn: 'bebas-neue',
  bodyEn: 'inter',
};

export const DEFAULT_GEOMETRIC_BLUEPRINT: GeometricBlueprint = {
  enabled: false,
  ratioId: 'perfect-fourth',
  heroDisplayPx: 78,
  sectionHeadingPx: 54,
  cardHeadingPx: 24,
  bodyPx: 16,
  captionPx: 14,
  headingToBodyPx: 18,
  paragraphGapPx: 20,
  cardPaddingPx: 26,
  sectionBlockPx: 52,
  leadingAr: 1.85,
  leadingEn: 1.68,
};

export const DEFAULT_THEME_CONFIG: SiteThemeConfig = {
  paletteId: 'obsidian-gold',
  typographyId: 'luxe-cairo-inter',
  rhythmId: 'balanced',
};
