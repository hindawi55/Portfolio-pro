import React from 'react';
import { Language } from '../types';
import { useSiteCMS } from '../context/SiteCMSContext';
import { DEFAULT_CATALOG_CONFIG } from '../types/cms';

interface MissionProps {
  currentLang: Language;
}

const LEGACY_MISSION_KEYS: Record<
  string,
  { title: 'mission_1_title' | 'mission_2_title' | 'mission_3_title' | 'mission_4_title'; desc: 'mission_1_desc' | 'mission_2_desc' | 'mission_3_desc' | 'mission_4_desc' }
> = {
  'mission-1': { title: 'mission_1_title', desc: 'mission_1_desc' },
  'mission-2': { title: 'mission_2_title', desc: 'mission_2_desc' },
  'mission-3': { title: 'mission_3_title', desc: 'mission_3_desc' },
  'mission-4': { title: 'mission_4_title', desc: 'mission_4_desc' },
};

export const Mission: React.FC<MissionProps> = ({ currentLang }) => {
  const { getTranslation, catalog, content } = useSiteCMS();
  const t = getTranslation(currentLang);
  const isAr = currentLang === 'ar';
  const langOverrides = content[currentLang] || {};

  const rawCards = catalog.missionCards ?? DEFAULT_CATALOG_CONFIG.missionCards ?? [];
  const visibleCards = rawCards.filter((card) => card.visible !== false);

  return (
    <section className="section mission" id="mission">
      <div className="section-header reveal active">
        <div className="section-label">{t.mission_label}</div>
        <h2 className="section-title">{t.mission_title}</h2>
        <p className="section-desc">{t.mission_desc}</p>
      </div>

      <div className="mission-grid">
        {visibleCards.map((card, idx) => {
          const defaultMatch = DEFAULT_CATALOG_CONFIG.missionCards?.find((d) => d.id === card.id);
          const legacy = LEGACY_MISSION_KEYS[card.id];

          const title =
            legacy &&
            defaultMatch &&
            (isAr ? card.titleAr === defaultMatch.titleAr : card.titleEn === defaultMatch.titleEn) &&
            langOverrides[legacy.title]
              ? langOverrides[legacy.title]
              : isAr
              ? card.titleAr
              : card.titleEn;

          const desc =
            legacy &&
            defaultMatch &&
            (isAr ? card.descAr === defaultMatch.descAr : card.descEn === defaultMatch.descEn) &&
            langOverrides[legacy.desc]
              ? langOverrides[legacy.desc]
              : isAr
              ? card.descAr
              : card.descEn;

          const badge = card.numberBadge?.trim() || String(idx + 1).padStart(2, '0');

          return (
            <div key={card.id} className="mission-card reveal active">
              <div className="mission-number">{badge}</div>
              <h4>{title}</h4>
              <p>{desc}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
};
