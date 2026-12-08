import {
  ARABIC_FONTS,
  COLOR_PALETTE_PRESETS,
  DEFAULT_THEME_CONFIG,
  ENGLISH_FONTS,
  RHYTHM_PRESETS,
  SiteThemeConfig,
  TYPOGRAPHY_PAIRING_PRESETS,
} from '../data/themePresets';
import { buildFluidClampFromPx, findFontEntry } from './designEngine';
import { safeRun } from './errorDiagnostics';

/**
 * Converts a 6-digit hex color (#e2b170) to an "r, g, b" tuple string
 * so rgba(var(--accent-rgb), alpha) scales seamlessly with any theme accent.
 */
export function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '226, 177, 112';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

/**
 * Computes WCAG 2.1 contrast ratio between two hex colors (1.0 - 21.0).
 * Used by the Theme Studio to guard against unreadable text/surface pairs.
 */
export function getContrastRatio(hexA: string, hexB: string): number {
  const luminance = (hex: string): number => {
    const clean = hex.replace('#', '').trim();
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 0;
    const channels = [0, 2, 4].map((offset) => {
      const srgb = parseInt(clean.slice(offset, offset + 2), 16) / 255;
      return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };

  const lumA = luminance(hexA);
  const lumB = luminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

function ensureGoogleFontLoaded(query: string, id: string): void {
  if (typeof document === 'undefined' || !query) return;
  const linkId = `dynamic-font-${id}`;
  if (document.getElementById(linkId)) return;

  const link = document.createElement('link');
  link.id = linkId;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${query}&display=swap`;
  document.head.appendChild(link);
}

const BLUEPRINT_TEXT_PROPS = [
  '--text-hero',
  '--text-section',
  '--text-h2',
  '--text-h3',
  '--text-h4',
  '--text-body-lg',
  '--text-body',
  '--text-caption',
  '--text-micro',
];

/**
 * Applies a complete harmonized SiteThemeConfig (60-30-10 colors, typography or custom font pair,
 * and optional Geometric Blueprint px scales & clearances) onto :root with zero-crash protection.
 */
export function applySiteTheme(config: SiteThemeConfig = DEFAULT_THEME_CONFIG): void {
  safeRun(
    'themeEngine',
    'applySiteTheme',
    () => {
      if (typeof document === 'undefined') return;
      const root = document.documentElement;

      const presetPalette =
        COLOR_PALETTE_PRESETS.find((p) => p.id === config.paletteId) || COLOR_PALETTE_PRESETS[0];
      const useGeneratedPalette =
        config.paletteId === 'custom-603010' && Boolean(config.customPalette?.tokens);

      const activeTokens = useGeneratedPalette
        ? config.customPalette!.tokens
        : presetPalette.tokens;
      const activeMode = useGeneratedPalette
        ? config.customPalette!.mode
        : presetPalette.mode;

      const effectiveAccent = config.customAccent || activeTokens.accent;
      const effectiveAccentRgb = config.customAccent
        ? hexToRgbTuple(config.customAccent)
        : activeTokens.accentRgb;

      // 1. Color Tokens (60-30-10)
      root.dataset.themeMode = activeMode;
      root.dataset.paletteId = config.paletteId || presetPalette.id;
      root.style.setProperty('--primary', activeTokens.primary);
      root.style.setProperty('--secondary', activeTokens.secondary);
      root.style.setProperty('--bg-dark', activeTokens.bgDark);
      root.style.setProperty('--bg-card', activeTokens.bgCard);
      root.style.setProperty('--bg-elevated', activeTokens.bgElevated);
      root.style.setProperty('--accent', effectiveAccent);
      root.style.setProperty('--accent-light', activeTokens.accentLight);
      root.style.setProperty('--accent-rgb', effectiveAccentRgb);
      root.style.setProperty('--text-primary', activeTokens.textPrimary);
      root.style.setProperty('--text-secondary', activeTokens.textSecondary);
      root.style.setProperty('--text-muted', activeTokens.textMuted);
      root.style.setProperty('--border', activeTokens.border);
      root.style.setProperty('--gradient-1', activeTokens.gradient1);
      root.style.setProperty(
        '--gradient-2',
        `linear-gradient(180deg, rgba(${effectiveAccentRgb}, 0.08) 0%, transparent 100%)`
      );
      root.style.setProperty(
        '--shadow-accent',
        `0 8px 30px rgba(${effectiveAccentRgb}, 0.22)`
      );

      // 2. Typography Pairing Tokens (Preset OR Custom Library Pair)
      if (config.customFonts) {
        const dispAr = findFontEntry(config.customFonts.displayAr) || ARABIC_FONTS[0];
        const bodyAr = findFontEntry(config.customFonts.bodyAr) || ARABIC_FONTS[0];
        const dispEn = findFontEntry(config.customFonts.displayEn) || ENGLISH_FONTS[0];
        const bodyEn = findFontEntry(config.customFonts.bodyEn) || ENGLISH_FONTS[1];

        [dispAr, bodyAr, dispEn, bodyEn].forEach((font) => {
          ensureGoogleFontLoaded(font.googleQuery, font.id);
        });

        root.style.setProperty('--font-display-en', dispEn.cssFamily);
        root.style.setProperty('--font-display-ar', dispAr.cssFamily);
        root.style.setProperty('--font-body-en', bodyEn.cssFamily);
        root.style.setProperty('--font-body-ar', bodyAr.cssFamily);
      } else {
        const typography =
          TYPOGRAPHY_PAIRING_PRESETS.find((t) => t.id === config.typographyId) ||
          TYPOGRAPHY_PAIRING_PRESETS[0];
        ensureGoogleFontLoaded(typography.googleFontsQuery, typography.id);
        root.style.setProperty('--font-display-en', typography.tokens.fontDisplayEn);
        root.style.setProperty('--font-display-ar', typography.tokens.fontDisplayAr);
        root.style.setProperty('--font-body-en', typography.tokens.fontBodyEn);
        root.style.setProperty('--font-body-ar', typography.tokens.fontBodyAr);
      }

      // 3. Geometric Blueprint Typography Scale & Safe Vertical Rhythm
      const bp = config.blueprint;
      if (bp?.enabled) {
        root.style.setProperty('--text-hero', buildFluidClampFromPx(bp.heroDisplayPx, 0.5, 34));
        root.style.setProperty('--text-section', buildFluidClampFromPx(bp.sectionHeadingPx, 0.56, 28));
        root.style.setProperty('--text-h2', buildFluidClampFromPx(Math.round(bp.cardHeadingPx * 1.32), 0.72, 21));
        root.style.setProperty('--text-h3', buildFluidClampFromPx(bp.cardHeadingPx, 0.82, 18));
        root.style.setProperty('--text-h4', buildFluidClampFromPx(Math.max(16, bp.cardHeadingPx - 4), 0.88, 16));
        root.style.setProperty('--text-body-lg', buildFluidClampFromPx(bp.bodyPx + 2, 0.92, 15));
        root.style.setProperty('--text-body', buildFluidClampFromPx(bp.bodyPx, 0.92, 14));
        root.style.setProperty('--text-caption', buildFluidClampFromPx(bp.captionPx, 0.92, 12));
        root.style.setProperty('--text-micro', buildFluidClampFromPx(Math.max(12, bp.captionPx - 1), 0.95, 11));

        root.style.setProperty('--leading-ar', String(bp.leadingAr));
        root.style.setProperty('--leading-en', String(bp.leadingEn));
        root.style.setProperty('--space-heading-body', buildFluidClampFromPx(bp.headingToBodyPx, 0.72, 10));
        root.style.setProperty('--space-paragraph-gap', buildFluidClampFromPx(bp.paragraphGapPx, 0.78, 12));
        root.style.setProperty('--space-card-padding', buildFluidClampFromPx(bp.cardPaddingPx, 0.72, 16));
        root.style.setProperty('--space-section-block', buildFluidClampFromPx(bp.sectionBlockPx, 0.65, 28));
      } else {
        BLUEPRINT_TEXT_PROPS.forEach((prop) => root.style.removeProperty(prop));
        const rhythm =
          RHYTHM_PRESETS.find((r) => r.id === config.rhythmId) || RHYTHM_PRESETS[1];
        root.style.setProperty('--leading-ar', rhythm.tokens.leadingAr);
        root.style.setProperty('--leading-en', rhythm.tokens.leadingEn);
        root.style.setProperty('--space-heading-body', rhythm.tokens.headingToBody);
        root.style.setProperty('--space-paragraph-gap', rhythm.tokens.paragraphGap);
        root.style.setProperty('--space-card-padding', rhythm.tokens.cardPadding);
        root.style.setProperty('--space-section-block', rhythm.tokens.sectionBlock);
      }
    },
    undefined,
    'warning'
  );
}
