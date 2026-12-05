import React, { useState } from 'react';
import { Language } from '../../types';
import { useSiteCMS } from '../../context/SiteCMSContext';
import { COLOR_PALETTE_PRESETS } from '../../data/themePresets';
import { FALLBACK_IMAGE_URL, resolveAssetUrl } from '../../utils/assets';
import { LanguageDualLabel } from '../LanguageDualLabel';

interface AdminAuthGateProps {
  currentLang: Language;
  onToggleLang: () => void;
  onClose: () => void;
  onShowToast: (message: string) => void;
}

const resolveAuthErrorMessage = (err: unknown, isAr: boolean): string => {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  if (code.includes('popup-blocked')) {
    return isAr
      ? 'حظر المتصفح نافذة Google المنبثقة — اسمح بالنوافذ المنبثقة ثم أعد المحاولة.'
      : 'Browser blocked the Google sign-in popup — allow popups and try again.';
  }
  if (code.includes('popup-closed-by-user') || code.includes('cancelled-popup-request')) {
    return isAr
      ? 'تم إغلاق نافذة تسجيل الدخول قبل إتمام التحقق.'
      : 'Sign-in window closed before completing verification.';
  }
  if (code.includes('network-request-failed')) {
    return isAr
      ? 'تعذّر الاتصال بخدمة المصادقة — تحقق من اتصال الإنترنت.'
      : 'Network error reaching authentication service — check your connection.';
  }

  const rawMsg = err instanceof Error ? err.message : String(err);
  return isAr ? `تعذّر تسجيل الدخول: ${rawMsg}` : `Sign-in failed: ${rawMsg}`;
};

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({
  currentLang,
  onToggleLang,
  onClose,
  onShowToast,
}) => {
  const { user, isAdmin, authReady, layout, theme, previewTheme, signInAdmin, signOutAdmin } =
    useSiteCMS();
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const isAr = currentLang === 'ar';
  const studioBrand = isAr
    ? layout.brandNameAr || 'إنعام علي عثمان'
    : layout.brandNameEn || 'ENAAM ALI OSMAN';

  const currentPalette =
    COLOR_PALETTE_PRESETS.find((p) => p.id === theme.paletteId) || COLOR_PALETTE_PRESETS[0];
  const isLightMode = currentPalette.mode === 'light';

  const portraitSrc = layout.portraitUrl?.trim()
    ? resolveAssetUrl(layout.portraitUrl.trim())
    : FALLBACK_IMAGE_URL;

  const focusY =
    typeof layout.portraitFocusY === 'number'
      ? Math.min(100, Math.max(0, layout.portraitFocusY))
      : 38;

  const handleToggleThemeMode = () => {
    previewTheme({
      ...theme,
      paletteId: isLightMode ? 'obsidian-gold' : 'editorial-ivory',
    });
  };

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const granted = await signInAdmin();
      if (granted) {
        onShowToast(
          isAr
            ? 'مرحباً بك في لوحة تحكم Luxe Studio OS.'
            : 'Welcome to Luxe Studio OS.'
        );
      } else {
        setAuthError(
          isAr
            ? 'هذا الحساب غير مصرح له بالإدارة — سجّل بحساب المالك المعتمد.'
            : 'Unauthorized account — please sign in with the owner Google account.'
        );
      }
    } catch (err) {
      setAuthError(resolveAuthErrorMessage(err, isAr));
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="admin-auth-gate">
      {/* Editorial Darkroom Showcase Panel (Desktop Split / Mobile Compact Identity Strip) */}
      <aside className="admin-auth-showcase" aria-label={studioBrand}>
        <div className="admin-auth-showcase-inner">
          <div className="admin-auth-showcase-head">
            <span className="admin-os-badge">LUXE STUDIO OS</span>
          </div>

          <figure className="admin-auth-portrait-plate">
            <img
              src={portraitSrc}
              alt={studioBrand}
              className="admin-auth-portrait-img"
              style={{ objectPosition: `50% ${focusY}%` }}
              referrerPolicy="no-referrer"
              onError={(e) => {
                const target = e.currentTarget;
                if (target.src !== FALLBACK_IMAGE_URL) {
                  target.onerror = null;
                  target.src = FALLBACK_IMAGE_URL;
                }
              }}
            />
            <figcaption className="admin-auth-portrait-caption">
              <span className="admin-auth-studio-name">{studioBrand}</span>
              <span className="admin-auth-studio-sub">
                {isAr ? 'الأرشيف الوثائقي' : 'Documentary Archive'}
              </span>
            </figcaption>
          </figure>

          <ul className="admin-auth-specs" aria-hidden="true">
            <li>
              <i className="fas fa-database"></i>
              <span>{isAr ? 'محتوى سحابي' : 'Cloud CMS'}</span>
            </li>
            <li>
              <i className="fas fa-user-shield"></i>
              <span>{isAr ? 'بوابة العملاء' : 'Client Proofing'}</span>
            </li>
            <li>
              <i className="fas fa-inbox"></i>
              <span>{isAr ? 'الحجوزات' : 'Booking CRM'}</span>
            </li>
          </ul>
        </div>
      </aside>

      {/* Secure Auth Gateway Panel */}
      <section className="admin-auth-panel">
        <div className="admin-auth-topbar">
          <div className="admin-auth-topbar-tools">
            <button
              type="button"
              className="admin-btn-ghost admin-btn-sm"
              onClick={onToggleLang}
              aria-label={isAr ? 'Switch to English' : 'التبديل إلى العربية'}
              title={isAr ? 'Switch to English' : 'التبديل إلى العربية'}
            >
              <LanguageDualLabel currentLang={currentLang} />
            </button>

            <button
              type="button"
              className="admin-icon-btn"
              onClick={handleToggleThemeMode}
              title={
                isLightMode
                  ? isAr
                    ? 'التبديل للوضع الداكن'
                    : 'Switch to Dark Mode'
                  : isAr
                  ? 'التبديل للوضع النهاري'
                  : 'Switch to Light Mode'
              }
              aria-label={isLightMode ? 'Dark Mode' : 'Light Mode'}
            >
              <i className={`fas ${isLightMode ? 'fa-moon' : 'fa-sun'}`} aria-hidden="true"></i>
            </button>
          </div>

          <button type="button" className="admin-return-site-btn" onClick={onClose}>
            <i className="fas fa-home" aria-hidden="true"></i>
            <span>{isAr ? 'الموقع العام' : 'Public Site'}</span>
          </button>
        </div>

        <div className="admin-auth-panel-body">
          <div className="admin-auth-card-frame">
            <div className="admin-auth-badge-row">
              <div className="admin-auth-badge">
                <i className="fas fa-shield-alt" aria-hidden="true"></i>
                <span>{isAr ? 'دخول المالك' : 'Owner Access'}</span>
              </div>
              <span className={`admin-auth-live-pill ${authReady ? 'is-ready' : ''}`}>
                <span className="admin-auth-live-dot" aria-hidden="true"></span>
                <span>
                  {authReady
                    ? isAr
                      ? 'جاهز'
                      : 'Ready'
                    : isAr
                    ? 'جاري الفحص...'
                    : 'Checking...'}
                </span>
              </span>
            </div>

            <h1 className="admin-auth-title">Luxe Studio OS</h1>

            <p className="admin-auth-desc">
              {isAr
                ? 'دخول المالك لإدارة المحتوى والمعارض وبوابة العملاء.'
                : 'Owner access for site content, galleries, and client proofing.'}
            </p>

            <div className="admin-auth-trust-strip" aria-hidden="true">
              <span>
                <i className="fas fa-key"></i> OAuth 2.0
              </span>
              <span>
                <i className="fas fa-user-check"></i> {isAr ? 'تحقق المالك' : 'UID Verified'}
              </span>
              <span>
                <i className="fas fa-lock"></i> {isAr ? 'اتصال مشفّر' : 'Encrypted'}
              </span>
            </div>

            {!authReady ? (
              <div className="admin-skeleton-bar" aria-busy="true"></div>
            ) : user && !isAdmin ? (
              <div className="admin-auth-denied">
                <p>
                  {isAr
                    ? `الحساب (${user.email || 'غير معروف'}) لا يملك صلاحية الإدارة.`
                    : `${user.email || 'Unknown account'} lacks owner permissions.`}
                </p>
                <div className="admin-auth-actions">
                  <button
                    type="button"
                    className="admin-btn-secondary"
                    onClick={() => void signOutAdmin()}
                  >
                    <i className="fas fa-sign-out-alt" aria-hidden="true"></i>
                    <span>{isAr ? 'تبديل الحساب' : 'Switch Account'}</span>
                  </button>
                  <button type="button" className="admin-btn-ghost" onClick={onClose}>
                    <span>{isAr ? 'الموقع العام' : 'Public Site'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="admin-auth-actions">
                <button
                  type="button"
                  className="admin-btn-primary admin-auth-submit"
                  onClick={handleGoogleLogin}
                  disabled={signingIn}
                >
                  <svg
                    className="admin-google-mark"
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    aria-hidden="true"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.08.72-2.46 1.15-4.23 1.15-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.03 21.15 7.19 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.02 14c-.25-.72-.39-1.5-.39-2.3s.14-1.58.39-2.3V6.26H1.01A11.98 11.98 0 0 0 0 11.7c0 1.94.46 3.77 1.01 5.44l4.01-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.19 0 3.03 2.85 1.01 6.86l4.01 3.14C6 6.94 8.75 4.75 12 4.75Z"
                    />
                  </svg>
                  <span>
                    {signingIn
                      ? isAr
                        ? 'جاري التحقق...'
                        : 'Verifying...'
                      : isAr
                      ? 'متابعة عبر Google'
                      : 'Continue with Google'}
                  </span>
                </button>
              </div>
            )}

            {authError && (
              <div className="admin-alert-error" role="alert">
                <i className="fas fa-exclamation-triangle" aria-hidden="true"></i>
                <span>{authError}</span>
              </div>
            )}

            <p className="admin-auth-security-note">
              <i className="fas fa-lock" aria-hidden="true"></i>
              <span>
                {isAr
                  ? 'دخول محمي عبر Firebase · للمالك فقط'
                  : 'Firebase Protected · Owner Access Only'}
              </span>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
