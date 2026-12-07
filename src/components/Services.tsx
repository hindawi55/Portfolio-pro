import React from 'react';
import { Language } from '../types';
import { useSiteCMS } from '../context/SiteCMSContext';
import { DEFAULT_CATALOG_CONFIG } from '../types/cms';

interface ServicesProps {
  currentLang: Language;
  onSelectService?: (genreId: string, serviceTitle: string) => void;
}

const LEGACY_SERVICE_KEYS: Record<
  string,
  {
    title:
      | 'service_1_title'
      | 'service_2_title'
      | 'service_3_title'
      | 'service_4_title'
      | 'service_5_title'
      | 'service_6_title';
    desc:
      | 'service_1_desc'
      | 'service_2_desc'
      | 'service_3_desc'
      | 'service_4_desc'
      | 'service_5_desc'
      | 'service_6_desc';
  }
> = {
  'service-1': { title: 'service_1_title', desc: 'service_1_desc' },
  'service-2': { title: 'service_2_title', desc: 'service_2_desc' },
  'service-3': { title: 'service_3_title', desc: 'service_3_desc' },
  'service-4': { title: 'service_4_title', desc: 'service_4_desc' },
  'service-5': { title: 'service_5_title', desc: 'service_5_desc' },
  'service-6': { title: 'service_6_title', desc: 'service_6_desc' },
};

export const Services: React.FC<ServicesProps> = ({ currentLang, onSelectService }) => {
  const { getTranslation, catalog, content } = useSiteCMS();
  const t = getTranslation(currentLang);
  const isAr = currentLang === 'ar';
  const langOverrides = content[currentLang] || {};

  const rawServices = catalog.serviceCards ?? DEFAULT_CATALOG_CONFIG.serviceCards ?? [];
  const serviceItems = rawServices.filter((item) => item.visible !== false);

  const handleCardActivate = (genreId: string, title: string) => {
    if (onSelectService) {
      onSelectService(genreId, title);
    } else {
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="section services" id="services">
      <div className="section-header reveal active">
        <div className="section-label">{t.services_label}</div>
        <h2 className="section-title">{t.services_title}</h2>
        <p className="section-desc">{t.services_desc}</p>
      </div>

      <div className="services-grid">
        {serviceItems.map((item) => {
          const defaultMatch = DEFAULT_CATALOG_CONFIG.serviceCards?.find((d) => d.id === item.id);
          const legacy = LEGACY_SERVICE_KEYS[item.id];

          const title =
            legacy &&
            defaultMatch &&
            (isAr ? item.titleAr === defaultMatch.titleAr : item.titleEn === defaultMatch.titleEn) &&
            langOverrides[legacy.title]
              ? langOverrides[legacy.title]
              : isAr
              ? item.titleAr
              : item.titleEn;

          const desc =
            legacy &&
            defaultMatch &&
            (isAr ? item.descAr === defaultMatch.descAr : item.descEn === defaultMatch.descEn) &&
            langOverrides[legacy.desc]
              ? langOverrides[legacy.desc]
              : isAr
              ? item.descAr
              : item.descEn;

          const iconClass = item.icon?.trim() || 'fa-camera';

          return (
            <div
              key={item.id}
              className="service-card reveal active"
              role="button"
              tabIndex={0}
              aria-label={`${title} — ${t.service_request_cta}`}
              onClick={() => handleCardActivate(item.genreId || 'humanitarian', title)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleCardActivate(item.genreId || 'humanitarian', title);
                }
              }}
            >
              <div className="service-icon">
                <i className={`fas ${iconClass}`} aria-hidden="true"></i>
              </div>
              <h4>{title}</h4>
              <p>{desc}</p>
              <span className="service-book-cue">
                <span>{t.service_request_cta}</span>
                <i className="fas fa-arrow-right" aria-hidden="true"></i>
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
};
