import React from 'react';
import { Language } from '../types';

interface LanguageDualLabelProps {
  currentLang: Language;
  className?: string;
}

/**
 * International dual language indicator (En / Ar) with fixed LTR token order,
 * locked width, and gold highlight on the active locale.
 */
export const LanguageDualLabel: React.FC<LanguageDualLabelProps> = ({
  currentLang,
  className = '',
}) => {
  return (
    <span className={`lang-dual-indicator ${className}`.trim()} dir="ltr">
      <span className={`lang-dual-token ${currentLang === 'en' ? 'is-active' : 'is-inactive'}`}>
        En
      </span>
      <span className="lang-dual-sep" aria-hidden="true">
        /
      </span>
      <span className={`lang-dual-token ${currentLang === 'ar' ? 'is-active' : 'is-inactive'}`}>
        Ar
      </span>
    </span>
  );
};
