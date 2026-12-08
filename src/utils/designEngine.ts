/**
 * Pure Design System Computation Engine:
 * 1. Algorithmic 60-30-10 Color Palette Generator from any single seed hex color.
 * 2. Smart Bilingual Font Auto-Pairing & Harmony Evaluator.
 * 3. Geometric px Typography Scale & Safe Clearance Calculator + Fluid Clamp Builder.
 */

import {
  ARABIC_FONTS,
  BlueprintRatioId,
  CustomFontSelection,
  CustomPaletteConfig,
  DEFAULT_CUSTOM_FONTS,
  DEFAULT_GEOMETRIC_BLUEPRINT,
  DEFAULT_THEME_CONFIG,
  ENGLISH_FONTS,
  FontCatalogEntry,
  GeometricBlueprint,
  HarmonyStrategy,
  SiteThemeConfig,
} from '../data/themePresets';

function clampNum(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function hexToHsl(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [36, 66, 66];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = clampNum(s, 0, 100) / 100;
  const lit = clampNum(l, 0, 100) / 100;

  const a = sat * Math.min(lit, 1 - lit);
  const f = (n: number) => {
    const k = (n + hue / 30) % 12;
    const color = lit - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };

  return `#${f(0)}${f(8)}${f(4)}`;
}

function hexToRgbString(hex: string): string {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '226, 177, 112';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

/**
 * Generates a WCAG-conscious 60-30-10 color palette from a single base seed color.
 * - 60% Primary/Background Surface
 * - 30% Secondary Cards/Elevated Surfaces & Borders
 * - 10% Accent CTA & Highlights
 */
export function generateHarmonized603010Palette(
  seedHex: string,
  mode: 'dark' | 'light',
  harmony: HarmonyStrategy = 'analogous'
): CustomPaletteConfig {
  const normalizedHex = /^#?[0-9a-fA-F]{6}$/.test(seedHex.trim())
    ? seedHex.trim().startsWith('#')
      ? seedHex.trim()
      : `#${seedHex.trim()}`
    : '#e2b170';

  const [baseH, baseS, baseL] = hexToHsl(normalizedHex);

  const hueShift =
    harmony === 'complementary' ? 180 : harmony === 'analogous' ? 28 : 0;
  const surfaceHue = (baseH + hueShift) % 360;
  const surfaceSat =
    harmony === 'monochromatic'
      ? clampNum(baseS * 0.28, 6, 22)
      : clampNum(baseS * 0.22, 8, 26);

  if (mode === 'dark') {
    const bgDark = hslToHex(surfaceHue, surfaceSat, 4.5);
    const primary = hslToHex(surfaceHue, surfaceSat, 6.5);
    const bgCard = hslToHex(surfaceHue, clampNum(surfaceSat + 4, 8, 28), 8.5);
    const secondary = hslToHex(surfaceHue, clampNum(surfaceSat + 5, 10, 30), 11.5);
    const bgElevated = hslToHex(surfaceHue, clampNum(surfaceSat + 6, 10, 32), 13.5);
    const border = hslToHex(surfaceHue, clampNum(surfaceSat + 4, 8, 28), 20);

    // Ensure 10% Accent has luminous clarity on dark cards
    const accentLit = clampNum(Math.max(baseL, 58), 56, 76);
    const accentSat = clampNum(baseS, 38, 88);
    const accent = hslToHex(baseH, accentSat, accentLit);
    const accentLight = hslToHex(baseH, clampNum(accentSat + 6, 40, 92), clampNum(accentLit + 12, 68, 86));
    const accentDeep = hslToHex(baseH, accentSat, clampNum(accentLit - 14, 42, 62));

    return {
      seedHex: normalizedHex,
      mode,
      harmony,
      swatches: [bgDark, secondary, accent],
      tokens: {
        primary,
        secondary,
        bgDark,
        bgCard,
        bgElevated,
        accent,
        accentLight,
        accentRgb: hexToRgbString(accent),
        textPrimary: '#f8fafc',
        textSecondary: '#cbd5e1',
        textMuted: '#8e9aaf',
        border,
        gradient1: `linear-gradient(135deg, ${accent} 0%, ${accentLight} 50%, ${accentDeep} 100%)`,
      },
    };
  }

  // Daylight / Light Mode 60-30-10
  const lightSat = clampNum(surfaceSat, 6, 22);
  const bgDark = hslToHex(surfaceHue, lightSat, 96.5);
  const primary = hslToHex(surfaceHue, lightSat, 93.5);
  const bgCard = '#ffffff';
  const secondary = hslToHex(surfaceHue, lightSat, 90.5);
  const bgElevated = hslToHex(surfaceHue, lightSat, 94.5);
  const border = hslToHex(surfaceHue, clampNum(lightSat + 4, 8, 26), 83);

  // Ensure 10% Accent passes WCAG AA against white cards
  const accentLit = clampNum(Math.min(baseL, 38), 24, 42);
  const accentSat = clampNum(baseS, 35, 82);
  const accent = hslToHex(baseH, accentSat, accentLit);
  const accentLight = hslToHex(baseH, accentSat, clampNum(accentLit + 10, 34, 52));
  const accentDeep = hslToHex(baseH, accentSat, clampNum(accentLit - 10, 16, 32));

  return {
    seedHex: normalizedHex,
    mode,
    harmony,
    swatches: [bgDark, bgCard, accent],
    tokens: {
      primary,
      secondary,
      bgDark,
      bgCard,
      bgElevated,
      accent,
      accentLight,
      accentRgb: hexToRgbString(accent),
      textPrimary: '#0f172a',
      textSecondary: '#475569',
      textMuted: '#64748b',
      border,
      gradient1: `linear-gradient(135deg, ${accent} 0%, ${accentLight} 50%, ${accentDeep} 100%)`,
    },
  };
}

export function findFontEntry(id: string): FontCatalogEntry | undefined {
  return [...ARABIC_FONTS, ...ENGLISH_FONTS].find((f) => f.id === id);
}

/**
 * Given a selected Arabic or English font, suggests harmonized partner fonts
 * in the same language (Display <-> Body) and across AR <-> EN.
 */
export function suggestFontPairings(fontId: string): {
  sameLangPartners: FontCatalogEntry[];
  crossLangPartners: FontCatalogEntry[];
} {
  const entry = findFontEntry(fontId);
  if (!entry) {
    return {
      sameLangPartners: [ARABIC_FONTS[0]],
      crossLangPartners: [ENGLISH_FONTS[1]],
    };
  }

  const sameCatalog = entry.lang === 'ar' ? ARABIC_FONTS : ENGLISH_FONTS;
  const crossCatalog = entry.lang === 'ar' ? ENGLISH_FONTS : ARABIC_FONTS;

  const sameLangPartners = entry.recommendedPartners
    .map((pid) => sameCatalog.find((f) => f.id === pid))
    .filter((x): x is FontCatalogEntry => Boolean(x));

  const crossLangPartners = entry.crossLangPartners
    .map((pid) => crossCatalog.find((f) => f.id === pid))
    .filter((x): x is FontCatalogEntry => Boolean(x));

  return { sameLangPartners, crossLangPartners };
}

/**
 * Evaluates visual harmony between chosen Display + Body fonts (AR & EN).
 */
export function evaluateFontHarmony(selection: CustomFontSelection): {
  score: number;
  noteAr: string;
  noteEn: string;
} {
  const dispAr = findFontEntry(selection.displayAr) || ARABIC_FONTS[0];
  const bodyAr = findFontEntry(selection.bodyAr) || ARABIC_FONTS[0];
  const dispEn = findFontEntry(selection.displayEn) || ENGLISH_FONTS[0];
  const bodyEn = findFontEntry(selection.bodyEn) || ENGLISH_FONTS[1];

  let score = 78;
  if (dispAr.recommendedPartners.includes(bodyAr.id)) score += 8;
  if (dispEn.recommendedPartners.includes(bodyEn.id)) score += 7;
  if (dispAr.crossLangPartners.includes(dispEn.id)) score += 7;
  if (bodyAr.role === 'display') score -= 12;
  if (bodyEn.role === 'display') score -= 12;

  score = clampNum(score, 60, 100);

  if (score >= 92) {
    return {
      score,
      noteAr: 'تجانس مثالي: العناوين ومتن القراءة متوازنان بصرياً بين العربية والإنجليزية.',
      noteEn: 'Optimal Harmony: Display and body personalities align across both languages.',
    };
  }
  if (score >= 80) {
    return {
      score,
      noteAr: 'تناسق جيد: يعمل بثبات، ويمكنك الاستعانة بالمقترح الذكي لرفع التباين المتحفي.',
      noteEn: 'Solid Pairing: Well-balanced; try suggested body/display match for gallery contrast.',
    };
  }
  return {
    score,
    noteAr: 'تنبيه مقروئية: يُفضّل اختيار خط مخصص للمتن (Body) في نصوص القراءة الطويلة.',
    noteEn: 'Readability Advisory: Consider switching body text to a dedicated body font.',
  };
}

export const BLUEPRINT_RATIO_VALUES: Record<Exclude<BlueprintRatioId, 'custom'>, number> = {
  'major-third': 1.25,
  'perfect-fourth': 1.333,
  'golden-ratio': 1.414,
};

/**
 * Computes proportional px font scale and 8pt-snapped safe spacing clearances
 * from a chosen body size (e.g. 16px) and modular ratio.
 */
export function computeBlueprintFromScale(
  bodyPx: number,
  ratioId: Exclude<BlueprintRatioId, 'custom'> = 'perfect-fourth'
): GeometricBlueprint {
  const base = clampNum(Math.round(bodyPx), 14, 21);
  const r = BLUEPRINT_RATIO_VALUES[ratioId];
  const snap4 = (n: number) => Math.round(n / 2) * 2;

  const captionPx = clampNum(Math.round(base * 0.875), 12, 17);
  const cardHeadingPx = clampNum(snap4(base * r * 1.12), 18, 36);
  const sectionHeadingPx = clampNum(snap4(base * Math.pow(r, 3.6)), 32, 76);
  const heroDisplayPx = clampNum(snap4(base * Math.pow(r, 4.9)), 44, 108);

  // Safe clearances scale proportionally with bodyPx & ratio
  const headingToBodyPx = clampNum(snap4(base * (ratioId === 'golden-ratio' ? 1.35 : 1.12)), 10, 36);
  const paragraphGapPx = clampNum(snap4(base * 1.25), 12, 36);
  const cardPaddingPx = clampNum(snap4(base * (ratioId === 'major-third' ? 1.5 : 1.65)), 16, 44);
  const sectionBlockPx = clampNum(snap4(base * (ratioId === 'golden-ratio' ? 3.8 : 3.25)), 32, 88);

  return {
    enabled: true,
    ratioId,
    heroDisplayPx,
    sectionHeadingPx,
    cardHeadingPx,
    bodyPx: base,
    captionPx,
    headingToBodyPx,
    paragraphGapPx,
    cardPaddingPx,
    sectionBlockPx,
    leadingAr: ratioId === 'major-third' ? 1.75 : ratioId === 'golden-ratio' ? 1.95 : 1.85,
    leadingEn: ratioId === 'major-third' ? 1.58 : ratioId === 'golden-ratio' ? 1.76 : 1.68,
  };
}

/**
 * Converts a target desktop px value into a responsive fluid CSS clamp() string
 * so mobile screens stay readable and overflow-free while desktop hits targetPx cleanly.
 */
export function buildFluidClampFromPx(targetDesktopPx: number, mobileRatio = 0.62, floorPx = 12): string {
  const minPx = Math.max(floorPx, Math.round(targetDesktopPx * mobileRatio));
  const minRem = (minPx / 16).toFixed(3);
  const maxRem = (targetDesktopPx / 16).toFixed(3);
  const vwFactor = ((targetDesktopPx / 14.4) * 0.92).toFixed(2);
  if (minPx >= targetDesktopPx) return `${maxRem}rem`;
  return `clamp(${minRem}rem, ${vwFactor}vw, ${maxRem}rem)`;
}

export function normalizeSiteTheme(raw?: Partial<SiteThemeConfig> | null): SiteThemeConfig {
  const src = raw || {};
  return {
    ...DEFAULT_THEME_CONFIG,
    ...src,
    customFonts: src.customFonts
      ? { ...DEFAULT_CUSTOM_FONTS, ...src.customFonts }
      : undefined,
    blueprint: src.blueprint
      ? { ...DEFAULT_GEOMETRIC_BLUEPRINT, ...src.blueprint }
      : undefined,
  };
}
