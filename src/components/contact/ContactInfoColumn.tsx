import React, { useEffect, useRef, useState } from 'react';
import { Language } from '../../types';
import { useSiteCMS } from '../../context/SiteCMSContext';
import { DEFAULT_SEO_CONFIG } from '../../types/cms';
import { copyTextSafely } from '../../utils/errorDiagnostics';

interface ContactInfoColumnProps {
  currentLang: Language;
  onShowToast?: (message: string) => void;
}

export const ContactInfoColumn: React.FC<ContactInfoColumnProps> = ({
  currentLang,
  onShowToast,
}) => {
  const { seo, getTranslation } = useSiteCMS();
  const t = getTranslation(currentLang);
  const isAr = currentLang === 'ar';
  const email = seo.contactEmail || DEFAULT_SEO_CONFIG.contactEmail;
  const waDigits = (seo.whatsappNumber || DEFAULT_SEO_CONFIG.whatsappNumber).replace(/[^\d]/g, '');

  const [copiedEmail, setCopiedEmail] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = async () => {
    const ok = await copyTextSafely('ContactInfoColumn', email);
    if (ok) {
      setCopiedEmail(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedEmail(false), 2400);
      onShowToast?.(
        isAr ? `تم نسخ البريد الإلكتروني: ${email}` : `Copied email address: ${email}`
      );
    } else {
      onShowToast?.(
        isAr ? 'تعذّر النسخ تلقائياً؛ يمكنك نسخ البريد يدوياً' : 'Could not copy automatically'
      );
    }
  };

  return (
    <div className="contact-info contact-info-card reveal active">
      <div className="contact-info-head">
        <div className="contact-info-badge">
          <i className="fas fa-camera" aria-hidden="true"></i>
          <span>{t.contact_badge}</span>
        </div>

        <h3>{t.contact_heading}</h3>
        <p className="contact-info-lead">{t.contact_p}</p>
      </div>

      <div className="contact-details">
        {/* WhatsApp Direct Interactive Card */}
        <a
          href={`https://wa.me/${waDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          className="contact-channel-card"
        >
          <div className="contact-item-icon">
            <i className="fab fa-whatsapp" aria-hidden="true"></i>
          </div>
          <div className="contact-item-info">
            <h5>{t.contact_phone_label}</h5>
            <span dir="ltr">+{waDigits}</span>
          </div>
          <span className="contact-channel-arrow" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M4.5 11.5L11.5 4.5M11.5 4.5H5.5M11.5 4.5V10.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </a>

        {/* Official Email Card with 1-Click Copy Button */}
        <div className="contact-channel-card contact-email-card">
          <div className="contact-item-icon">
            <i className="fas fa-envelope" aria-hidden="true"></i>
          </div>
          <div className="contact-item-info">
            <h5>{t.contact_email_label}</h5>
            <a href={`mailto:${email}`} className="contact-email-link" dir="ltr">
              {email}
            </a>
          </div>
          <button
            type="button"
            className={`contact-copy-btn ${copiedEmail ? 'is-copied' : ''}`}
            onClick={() => void handleCopyEmail()}
            aria-label={isAr ? 'نسخ البريد الإلكتروني' : 'Copy email address'}
          >
            <i
              className={`fas ${copiedEmail ? 'fa-check' : 'fa-copy'}`}
              aria-hidden="true"
            ></i>
            <span>{copiedEmail ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}</span>
          </button>
        </div>

        {/* Base Location & Availability Card */}
        <div className="contact-channel-card is-static">
          <div className="contact-item-icon">
            <i className="fas fa-map-marker-alt" aria-hidden="true"></i>
          </div>
          <div className="contact-item-info">
            <h5>{t.contact_location_label}</h5>
            <span>{t.contact_location}</span>
          </div>
        </div>
      </div>

      {/* Institutional Trust Commitment */}
      <div className="contact-trust-card">
        <div className="trust-card-icon">
          <i className="fas fa-shield-alt" aria-hidden="true"></i>
        </div>
        <div className="trust-card-text">
          <h6>{t.contact_trust_title}</h6>
          <p>{t.contact_trust_desc}</p>
        </div>
      </div>
    </div>
  );
};
