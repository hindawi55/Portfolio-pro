import React from 'react';
import { Language } from '../types';
import { useSiteCMS } from '../context/SiteCMSContext';
import { ContactInfoColumn } from './contact/ContactInfoColumn';
import { BookingInquiryForm, PreselectedGenrePayload } from './contact/BookingInquiryForm';

interface ContactProps {
  currentLang: Language;
  onShowToast: (message: string) => void;
  preselectedGenre?: PreselectedGenrePayload | null;
}

export const Contact: React.FC<ContactProps> = ({
  currentLang,
  onShowToast,
  preselectedGenre,
}) => {
  const { getTranslation } = useSiteCMS();
  const t = getTranslation(currentLang);

  return (
    <section className="section contact" id="contact">
      <div className="section-header reveal active">
        <div className="section-label">{t.contact_label}</div>
        <h2 className="section-title">{t.contact_title}</h2>
        <p className="section-desc">{t.contact_desc}</p>
      </div>

      <div className="contact-grid">
        <ContactInfoColumn currentLang={currentLang} onShowToast={onShowToast} />
        <BookingInquiryForm
          currentLang={currentLang}
          onShowToast={onShowToast}
          preselectedGenre={preselectedGenre}
        />
      </div>
    </section>
  );
};
