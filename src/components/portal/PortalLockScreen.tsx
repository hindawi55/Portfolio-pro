import React, { useState } from 'react';
import { Language } from '../../types';
import { useSiteCMS } from '../../context/SiteCMSContext';
import { SegmentedPinVault } from './SegmentedPinVault';
import { PinRecoveryPanel } from './PinRecoveryPanel';

interface PortalLockScreenProps {
  currentLang: Language;
  pinInput: string;
  pinError: boolean;
  expiredError?: string | null;
  cooldownSeconds?: number;
  failedAttempts?: number;
  unlocking?: boolean;
  onPinChange: (value: string) => void;
  onUnlock: (e: React.FormEvent) => void;
  onAutofillPin: (pin: string) => void;
  onShowToast?: (message: string) => void;
}

export const PortalLockScreen: React.FC<PortalLockScreenProps> = ({
  currentLang,
  pinInput,
  pinError,
  expiredError = null,
  cooldownSeconds = 0,
  failedAttempts = 0,
  unlocking = false,
  onPinChange,
  onUnlock,
  onAutofillPin,
  onShowToast,
}) => {
  const { getTranslation, layout } = useSiteCMS();
  const t = getTranslation(currentLang);
  const isAr = currentLang === 'ar';
  const showDemoSample = layout.featureSwitches?.showPortalDemoSample !== false;
  const demoPin = (layout.uiCustomization?.portalDemoPin || '202601').trim();
  const demoLabel = isAr
    ? layout.uiCustomization?.portalDemoLabelAr || 'جلسة تجريبية'
    : layout.uiCustomization?.portalDemoLabelEn || 'UNICEF Demo';

  const [showRecovery, setShowRecovery] = useState(false);
  const [showDemoPreview, setShowDemoPreview] = useState(false);

  const isLockedOut = cooldownSeconds > 0;
  const remainingAttempts = Math.max(0, 5 - failedAttempts);
  const isPinComplete = pinInput.trim().length >= 6;

  return (
    <div className="portal-lock-card">
      {showRecovery ? (
        <PinRecoveryPanel
          currentLang={currentLang}
          onBackToLock={() => setShowRecovery(false)}
          onShowToast={onShowToast}
        />
      ) : (
        <>
          <div className="portal-lock-icon">
            <i className={`fas ${isLockedOut ? 'fa-shield-alt' : 'fa-lock'}`}></i>
          </div>

          <h3>{isAr ? 'دخول العملاء' : 'Client Access'}</h3>
          <p>
            {isAr
              ? 'أدخل الرمز السري من 6 أرقام لفتح جلستك.'
              : 'Enter your 6-digit PIN to access your gallery.'}
          </p>

          <form onSubmit={onUnlock} className="portal-pin-form">
            <SegmentedPinVault
              currentLang={currentLang}
              value={pinInput}
              onChange={onPinChange}
              hasError={pinError || Boolean(expiredError)}
              disabled={unlocking || isLockedOut}
              onSubmitReady={() => {
                if (!unlocking && !isLockedOut && isPinComplete) {
                  const syntheticEvent = { preventDefault: () => {} } as React.FormEvent;
                  onUnlock(syntheticEvent);
                }
              }}
            />

            {isLockedOut && (
              <div className="portal-cooldown-banner" role="alert">
                <i className="fas fa-hourglass-half"></i>
                <span>
                  {isAr
                    ? `تم إيقاف المحاولات مؤقتاً — يرجى الانتظار ${cooldownSeconds} ثانية`
                    : `Too many attempts — wait ${cooldownSeconds}s`}
                </span>
              </div>
            )}

            {!isLockedOut && expiredError && (
              <div className="portal-error-msg" role="alert">
                <i className="fas fa-calendar-times"></i>{' '}
                <span>{expiredError}</span>
              </div>
            )}

            {!isLockedOut && !expiredError && pinError && (
              <div className="portal-error-msg" role="alert">
                <span>{t.portal_invalid_pin}</span>
                {failedAttempts >= 2 && remainingAttempts > 0 && (
                  <small className="portal-attempts-note">
                    {isAr
                      ? ` (${remainingAttempts} محاولات متبقية)`
                      : ` (${remainingAttempts} attempts left)`}
                  </small>
                )}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary portal-submit-btn"
              disabled={unlocking || isLockedOut || !isPinComplete}
            >
              <i
                className={`fas ${
                  unlocking
                    ? 'fa-spinner fa-spin'
                    : isLockedOut
                    ? 'fa-clock'
                    : 'fa-unlock-alt'
                }`}
              ></i>
              <span>
                {unlocking
                  ? isAr
                    ? 'جاري التحقق...'
                    : 'Verifying...'
                  : isLockedOut
                  ? isAr
                    ? `مقفل (${cooldownSeconds}ث)`
                    : `Locked (${cooldownSeconds}s)`
                  : t.portal_unlock_btn}
              </span>
            </button>

            <div className="portal-lock-links">
              <button
                type="button"
                className="portal-recovery-trigger"
                onClick={() => setShowRecovery(true)}
              >
                <i className="fas fa-life-ring"></i>
                <span>{isAr ? 'نسيت الرمز؟' : 'Forgot PIN?'}</span>
              </button>
            </div>
          </form>

          {/* Optional Sample Preview Drawer controlled from Studio OS */}
          {showDemoSample && demoPin && (
            <div className="portal-demo-bar">
              <button
                type="button"
                className="portal-demo-toggle"
                onClick={() => setShowDemoPreview((prev) => !prev)}
                aria-expanded={showDemoPreview}
              >
                <i className={`fas ${showDemoPreview ? 'fa-chevron-up' : 'fa-eye'}`}></i>
                <span>
                  {isAr
                    ? showDemoPreview
                      ? 'إخفاء المعاينة'
                      : 'معاينة تجريبية'
                    : showDemoPreview
                    ? 'Hide Preview'
                    : 'Sample Preview'}
                </span>
              </button>

              {showDemoPreview && (
                <div className="portal-demo-drawer">
                  <span className="demo-label">{t.portal_demo_hint}</span>
                  <div className="demo-chips">
                    <button
                      type="button"
                      className="demo-chip"
                      disabled={isLockedOut || unlocking}
                      onClick={() => onAutofillPin(demoPin)}
                    >
                      <i className="fas fa-hand-holding-heart"></i>
                      <span>
                        {demoPin} · {demoLabel}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
