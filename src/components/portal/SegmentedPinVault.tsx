import React, { useEffect, useRef, useState } from 'react';
import { Language } from '../../types';

interface SegmentedPinVaultProps {
  currentLang: Language;
  value: string;
  onChange: (nextPin: string) => void;
  hasError?: boolean;
  disabled?: boolean;
  onSubmitReady?: () => void;
}

const PIN_LENGTH = 6;

const buildSlotsFromValue = (val: string): string[] => {
  const digits = val.replace(/\D/g, '').slice(0, PIN_LENGTH);
  return Array.from({ length: PIN_LENGTH }, (_, i) => digits[i] || '');
};

export const SegmentedPinVault: React.FC<SegmentedPinVaultProps> = ({
  currentLang,
  value,
  onChange,
  hasError = false,
  disabled = false,
  onSubmitReady,
}) => {
  const isAr = currentLang === 'ar';
  // Show digits visibly as the user types by default (no annoying dots/zeros); user can optionally hide
  const [showPin, setShowPin] = useState(true);
  const [slots, setSlots] = useState<string[]>(() => buildSlotsFromValue(value));
  const cellRefs = useRef<Array<HTMLInputElement | null>>([]);
  const lastEmittedRef = useRef<string>(value);

  // Sync local positional slots only when parent value changes externally (e.g., reset or autofill)
  useEffect(() => {
    if (value !== lastEmittedRef.current) {
      lastEmittedRef.current = value;
      setSlots(buildSlotsFromValue(value));
    }
  }, [value]);

  const commitSlots = (nextSlots: string[]) => {
    const compacted = nextSlots.join('');
    lastEmittedRef.current = compacted;
    setSlots(nextSlots);
    onChange(compacted);
  };

  const sanitizeDigits = (raw: string) => raw.replace(/\D/g, '');

  const handleBulkFill = (rawText: string) => {
    const cleaned = sanitizeDigits(rawText).slice(0, PIN_LENGTH);
    if (!cleaned) return;
    const nextSlots = buildSlotsFromValue(cleaned);
    commitSlots(nextSlots);
    const focusIdx = Math.min(cleaned.length - 1, PIN_LENGTH - 1);
    window.setTimeout(() => cellRefs.current[focusIdx]?.focus(), 10);
  };

  const handleCellChange = (idx: number, rawInput: string) => {
    if (disabled) return;
    const cleaned = sanitizeDigits(rawInput);
    const prevChar = slots[idx] || '';

    // Handle paste or multi-digit OTP autofill into a cell
    if (cleaned.length >= 3) {
      handleBulkFill(cleaned);
      return;
    }

    const nextSingle =
      cleaned.length === 2 && prevChar
        ? cleaned.startsWith(prevChar)
          ? cleaned.slice(1)
          : cleaned.slice(0, 1)
        : cleaned.slice(-1);

    const nextSlots = [...slots];
    nextSlots[idx] = nextSingle;
    commitSlots(nextSlots);

    if (nextSingle && idx + 1 < PIN_LENGTH) {
      cellRefs.current[idx + 1]?.focus();
    }
  };

  const handleCellKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      const nextSlots = [...slots];
      if (nextSlots[idx]) {
        nextSlots[idx] = '';
        commitSlots(nextSlots);
      } else if (idx > 0) {
        nextSlots[idx - 1] = '';
        commitSlots(nextSlots);
        cellRefs.current[idx - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      cellRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx + 1 < PIN_LENGTH) {
      e.preventDefault();
      cellRefs.current[idx + 1]?.focus();
    } else if (e.key === 'Enter' && slots.every((c) => /^\d$/.test(c)) && onSubmitReady) {
      e.preventDefault();
      onSubmitReady();
    }
  };

  return (
    <div className="portal-pin-vault">
      <div className="pin-vault-controls">
        <span className="pin-vault-label">
          <i className="fas fa-key"></i>
          <span>{isAr ? 'رمز الدخول (6 أرقام)' : '6-Digit Access PIN'}</span>
        </span>
        <button
          type="button"
          className="pin-eye-btn"
          onClick={() => setShowPin((prev) => !prev)}
          aria-pressed={!showPin}
          aria-label={
            showPin
              ? isAr
                ? 'إخفاء الأرقام'
                : 'Hide Digits'
              : isAr
              ? 'إظهار الأرقام'
              : 'Show Digits'
          }
          disabled={disabled}
        >
          <i className={`fas ${showPin ? 'fa-eye-slash' : 'fa-eye'}`}></i>
          <span>
            {showPin
              ? isAr
                ? 'إخفاء'
                : 'Hide'
              : isAr
              ? 'إظهار'
              : 'Show'}
          </span>
        </button>
      </div>

      <div
        className={`pin-vault-grid is-six ${hasError ? 'is-error' : ''}`}
        dir="ltr"
        role="group"
        aria-label={isAr ? 'خانات الرمز السري المكون من 6 أرقام' : '6-digit access PIN cells'}
      >
        {Array.from({ length: PIN_LENGTH }).map((_, idx) => {
          const char = slots[idx] || '';
          const displayVal = char ? (showPin ? char : '•') : '';

          return (
            <div
              key={idx}
              className={`pin-vault-cell ${char ? 'is-filled' : ''} ${
                showPin && char ? 'is-revealed' : ''
              }`}
            >
              <input
                ref={(el) => {
                  cellRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                maxLength={PIN_LENGTH}
                disabled={disabled}
                value={displayVal}
                aria-label={`${isAr ? 'الرقم' : 'PIN digit'} ${idx + 1}`}
                autoFocus={idx === 0}
                onFocus={(e) => e.currentTarget.select()}
                onPaste={(e) => {
                  e.preventDefault();
                  handleBulkFill(e.clipboardData.getData('text'));
                }}
                onChange={(e) => {
                  const stripped = e.target.value.replace(/•/g, '');
                  handleCellChange(idx, stripped);
                }}
                onKeyDown={(e) => handleCellKeyDown(idx, e)}
                className="pin-cell-input"
              />
              <span className="pin-cell-underline" aria-hidden="true"></span>
            </div>
          );
        })}
      </div>

      <p className="pin-vault-hint">
        <i className="fas fa-shield-alt"></i>
        <span>
          {isAr
            ? 'أدخل الأرقام الستة ثم اضغط زر فتح المعرض.'
            : 'Enter all 6 digits, then press Unlock Gallery.'}
        </span>
      </p>
    </div>
  );
};
