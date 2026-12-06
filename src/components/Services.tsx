import React from 'react';
import { Language } from '../types';
import { useSiteCMS } from '../context/SiteCMSContext';

interface ServicesProps {
  currentLang: Language;
  onSelectService?: (genreId: string, serviceTitle: string) => void;
}

export const Services: React.FC<ServicesProps> = ({ currentLang, onSelectService }) => {
  const { getTranslation } = useSiteCMS();
  const t = getTranslation(currentLang);

  const serviceItems = [
    {
      id: 'service-1',
      icon: 'fa-camera',
      title: t.service_1_title,
      desc: t.service_1_desc,
      genreId: 'humanitarian',
    },
    {
      id: 'service-2',
      icon: 'fa-video',
      title: t.service_2_title,
      desc: t.service_2_desc,
      genreId: 'editorial',
    },
    {
      id: 'service-3',
      icon: 'fa-chalkboard-teacher',
      title: t.service_3_title,
      desc: t.service_3_desc,
      genreId: 'workshops',
    },
    {
      id: 'service-4',
      icon: 'fa-pen-nib',
      title: t.service_4_title,
      desc: t.service_4_desc,
      genreId: 'editorial',
    },
    {
      id: 'service-5',
      icon: 'fa-users',
      title: t.service_5_title,
      desc: t.service_5_desc,
      genreId: 'event',
    },
    {
      id: 'service-6',
      icon: 'fa-globe',
      title: t.service_6_title,
      desc: t.service_6_desc,
      genreId: 'humanitarian',
    },
  ];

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
        {serviceItems.map((item) => (
          <div
            key={item.id}
            className="service-card reveal active"
            role="button"
            tabIndex={0}
            aria-label={`${item.title} — ${t.service_request_cta}`}
            onClick={() => handleCardActivate(item.genreId, item.title)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleCardActivate(item.genreId, item.title);
              }
            }}
          >
            <div className="service-icon">
              <i className={`fas ${item.icon}`} aria-hidden="true"></i>
            </div>
            <h4>{item.title}</h4>
            <p>{item.desc}</p>
            <span className="service-book-cue">
              <span>{t.service_request_cta}</span>
              <i className="fas fa-arrow-right" aria-hidden="true"></i>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
