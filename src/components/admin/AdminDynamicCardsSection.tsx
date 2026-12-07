import React from 'react';
import { Language } from '../../types';
import {
  AboutStatItem,
  CatalogOptionItem,
  MissionCardItem,
  ServiceCardItem,
  SiteCatalogConfig,
} from '../../types/cms';

export type DynamicCatalogTab = 'services' | 'mission' | 'stats';

interface AdminDynamicCardsSectionProps {
  section: DynamicCatalogTab;
  currentLang: Language;
  draft: SiteCatalogConfig;
  setDraft: React.Dispatch<React.SetStateAction<SiteCatalogConfig>>;
}

const SERVICE_ICON_OPTIONS: { icon: string; labelAr: string; labelEn: string }[] = [
  { icon: 'fa-camera', labelAr: 'كاميرا', labelEn: 'Camera' },
  { icon: 'fa-video', labelAr: 'فيديو', labelEn: 'Video' },
  { icon: 'fa-chalkboard-teacher', labelAr: 'تدريب', labelEn: 'Workshop' },
  { icon: 'fa-pen-nib', labelAr: 'سرد', labelEn: 'Story' },
  { icon: 'fa-users', labelAr: 'فعاليات', labelEn: 'Events' },
  { icon: 'fa-globe', labelAr: 'عالمي', labelEn: 'Global' },
  { icon: 'fa-film', labelAr: 'فيلم', labelEn: 'Film' },
  { icon: 'fa-portrait', labelAr: 'بورتريه', labelEn: 'Portrait' },
  { icon: 'fa-newspaper', labelAr: 'صحافة', labelEn: 'Press' },
  { icon: 'fa-award', labelAr: 'جوائز', labelEn: 'Awards' },
  { icon: 'fa-bullhorn', labelAr: 'مناصرة', labelEn: 'Advocacy' },
  { icon: 'fa-laptop-code', labelAr: 'رقمي', labelEn: 'Digital' },
  { icon: 'fa-microphone', labelAr: 'صوت', labelEn: 'Audio' },
  { icon: 'fa-hands-helping', labelAr: 'إنساني', labelEn: 'Aid' },
];

const makeCleanSlug = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36).slice(-5)}`;

export const AdminDynamicCardsSection: React.FC<AdminDynamicCardsSectionProps> = ({
  section,
  currentLang,
  draft,
  setDraft,
}) => {
  const isAr = currentLang === 'ar';

  const serviceCards: ServiceCardItem[] = draft.serviceCards || [];
  const missionCards: MissionCardItem[] = draft.missionCards || [];
  const aboutStats: AboutStatItem[] = draft.aboutStats || [];
  const genres: CatalogOptionItem[] = draft.coverageGenres || [];

  /* -------------------- Services CRUD -------------------- */
  const addServiceCard = () => {
    const defaultGenreId = genres[0]?.id || 'humanitarian';
    const next: ServiceCardItem = {
      id: makeCleanSlug('service'),
      icon: 'fa-camera',
      titleAr: 'خدمة توثيقية جديدة',
      titleEn: 'New Documentary Service',
      descAr: 'وصف موجز لقيمة هذه الخدمة للمنظمات والعملاء.',
      descEn: 'Concise value description for NGOs and editorial clients.',
      genreId: defaultGenreId,
      visible: true,
    };
    setDraft((prev) => ({
      ...prev,
      serviceCards: [...(prev.serviceCards || []), next].slice(0, 12),
    }));
  };

  const updateServiceCard = (idx: number, patch: Partial<ServiceCardItem>) => {
    setDraft((prev) => ({
      ...prev,
      serviceCards: (prev.serviceCards || []).map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    }));
  };

  const moveServiceCard = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= serviceCards.length) return;
    setDraft((prev) => {
      const next = [...(prev.serviceCards || [])];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, serviceCards: next };
    });
  };

  const removeServiceCard = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      serviceCards: (prev.serviceCards || []).filter((_, i) => i !== idx),
    }));
  };

  /* -------------------- Mission CRUD -------------------- */
  const addMissionCard = () => {
    const nextNum = String(missionCards.length + 1).padStart(2, '0');
    const next: MissionCardItem = {
      id: makeCleanSlug('mission'),
      numberBadge: nextNum,
      titleAr: 'ركيزة رسالية جديدة',
      titleEn: 'New Mission Pillar',
      descAr: 'وصف الرؤية والأثر الميداني لهذه الركيزة.',
      descEn: 'Core documentary ethics and impact philosophy.',
      visible: true,
    };
    setDraft((prev) => ({
      ...prev,
      missionCards: [...(prev.missionCards || []), next].slice(0, 10),
    }));
  };

  const updateMissionCard = (idx: number, patch: Partial<MissionCardItem>) => {
    setDraft((prev) => ({
      ...prev,
      missionCards: (prev.missionCards || []).map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    }));
  };

  const moveMissionCard = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= missionCards.length) return;
    setDraft((prev) => {
      const next = [...(prev.missionCards || [])];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, missionCards: next };
    });
  };

  const removeMissionCard = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      missionCards: (prev.missionCards || []).filter((_, i) => i !== idx),
    }));
  };

  /* -------------------- About Impact Stats CRUD -------------------- */
  const addStatItem = () => {
    const next: AboutStatItem = {
      id: makeCleanSlug('stat'),
      valueAr: '10+',
      valueEn: '10+',
      labelAr: 'إنجاز ميداني',
      labelEn: 'Field Milestones',
      visible: true,
    };
    setDraft((prev) => ({
      ...prev,
      aboutStats: [...(prev.aboutStats || []), next].slice(0, 8),
    }));
  };

  const updateStatItem = (idx: number, patch: Partial<AboutStatItem>) => {
    setDraft((prev) => ({
      ...prev,
      aboutStats: (prev.aboutStats || []).map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    }));
  };

  const moveStatItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= aboutStats.length) return;
    setDraft((prev) => {
      const next = [...(prev.aboutStats || [])];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, aboutStats: next };
    });
  };

  const removeStatItem = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      aboutStats: (prev.aboutStats || []).filter((_, i) => i !== idx),
    }));
  };

  /* -------------------- Render Selected Section -------------------- */
  if (section === 'services') {
    return (
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'بطاقات الخدمات والأيقونات التفاعلية (Dynamic Services)'
                : 'Dynamic Service Cards & Booking Links'}
            </h3>
            <p>
              {isAr
                ? 'أضف أو احذف أو أعد ترتيب بطاقات الخدمات، واختر الأيقونة ومجال الحجز المرتبط بها مباشرة.'
                : 'Add, delete, reorder, or hide service cards, pick icons, and link each card to a booking genre.'}
            </p>
          </div>
          <button
            type="button"
            className="admin-btn-secondary admin-btn-sm"
            onClick={addServiceCard}
          >
            <i className="fas fa-plus" aria-hidden="true"></i>
            <span>{isAr ? 'إضافة بطاقة خدمة' : 'Add Service Card'}</span>
          </button>
        </div>

        {serviceCards.length === 0 ? (
          <div className="admin-empty-box">
            <i className="fas fa-briefcase" aria-hidden="true"></i>
            <p>
              {isAr
                ? 'لا توجد بطاقات خدمات حالياً. أضف بطاقة جديدة أو استعد الافتراضي.'
                : 'No service cards configured. Add a card or restore defaults.'}
            </p>
          </div>
        ) : (
          <div className="admin-bilingual-list">
            {serviceCards.map((card, idx) => (
              <div key={`${card.id}-${idx}`} className="admin-bilingual-row">
                <div className="admin-bilingual-row-head">
                  <strong>
                    <i className={`fas ${card.icon || 'fa-camera'}`} aria-hidden="true"></i>{' '}
                    #{idx + 1} · {isAr ? card.titleAr : card.titleEn}
                  </strong>
                  <div className="admin-row-actions">
                    <button
                      type="button"
                      className={`admin-toggle-pill ${card.visible !== false ? 'on' : 'off'}`}
                      onClick={() => updateServiceCard(idx, { visible: card.visible === false })}
                    >
                      <i
                        className={`fas ${card.visible !== false ? 'fa-eye' : 'fa-eye-slash'}`}
                        aria-hidden="true"
                      ></i>
                      <span>
                        {card.visible !== false
                          ? isAr
                            ? 'ظاهر'
                            : 'Visible'
                          : isAr
                          ? 'مخفي'
                          : 'Hidden'}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => moveServiceCard(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move service card up"
                    >
                      <i className="fas fa-arrow-up" aria-hidden="true"></i>
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => moveServiceCard(idx, 1)}
                      disabled={idx === serviceCards.length - 1}
                      aria-label="Move service card down"
                    >
                      <i className="fas fa-arrow-down" aria-hidden="true"></i>
                    </button>
                    <button
                      type="button"
                      className="admin-btn-danger admin-btn-sm"
                      onClick={() => removeServiceCard(idx)}
                      aria-label="Delete service card"
                    >
                      <i className="fas fa-trash-alt" aria-hidden="true"></i>
                    </button>
                  </div>
                </div>

                <div className="admin-field">
                  <label>{isAr ? 'اختر أيقونة البطاقة' : 'Choose Card Icon'}</label>
                  <div className="admin-icon-picker-grid">
                    {SERVICE_ICON_OPTIONS.map((opt) => (
                      <button
                        key={opt.icon}
                        type="button"
                        className={`admin-icon-chip ${card.icon === opt.icon ? 'active' : ''}`}
                        onClick={() => updateServiceCard(idx, { icon: opt.icon })}
                        title={isAr ? opt.labelAr : opt.labelEn}
                        aria-label={isAr ? opt.labelAr : opt.labelEn}
                      >
                        <i className={`fas ${opt.icon}`} aria-hidden="true"></i>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>{isAr ? 'رمز FontAwesome مخصص' : 'Custom FontAwesome Class'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="fa-camera"
                      value={card.icon}
                      onChange={(e) => updateServiceCard(idx, { icon: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label>
                      {isAr ? 'نوع الحجز المرتبط بالبطاقة' : 'Linked Booking Genre'}
                    </label>
                    <select
                      value={card.genreId}
                      onChange={(e) => updateServiceCard(idx, { genreId: e.target.value })}
                    >
                      {genres.map((g) => (
                        <option key={g.id} value={g.id}>
                          {isAr ? g.labelAr : g.labelEn} ({g.id})
                        </option>
                      ))}
                      {!genres.some((g) => g.id === card.genreId) && card.genreId && (
                        <option value={card.genreId}>{card.genreId}</option>
                      )}
                    </select>
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'عنوان الخدمة (عربي)' : 'Service Title (AR)'}</label>
                    <input
                      type="text"
                      dir="rtl"
                      required
                      value={card.titleAr}
                      onChange={(e) => updateServiceCard(idx, { titleAr: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'عنوان الخدمة (إنجليزي)' : 'Service Title (EN)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      required
                      value={card.titleEn}
                      onChange={(e) => updateServiceCard(idx, { titleEn: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'وصف الخدمة (عربي)' : 'Description (AR)'}</label>
                    <textarea
                      rows={2}
                      dir="rtl"
                      value={card.descAr}
                      onChange={(e) => updateServiceCard(idx, { descAr: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'وصف الخدمة (إنجليزي)' : 'Description (EN)'}</label>
                    <textarea
                      rows={2}
                      dir="ltr"
                      value={card.descEn}
                      onChange={(e) => updateServiceCard(idx, { descEn: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  if (section === 'mission') {
    return (
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'ركائز الرسالة والرؤية الوثائقية (Mission Pillars)'
                : 'Dynamic Mission & Vision Pillars'}
            </h3>
            <p>
              {isAr
                ? 'أضف أو احذف أو أعد ترتيب ركائز الرسالة مع ترقيم مخصص وصياغة ثنائية اللغة.'
                : 'Manage documentary mission pillars with custom badge numbers and bilingual narrative.'}
            </p>
          </div>
          <button
            type="button"
            className="admin-btn-secondary admin-btn-sm"
            onClick={addMissionCard}
          >
            <i className="fas fa-plus" aria-hidden="true"></i>
            <span>{isAr ? 'إضافة ركيزة جديدة' : 'Add Mission Pillar'}</span>
          </button>
        </div>

        {missionCards.length === 0 ? (
          <div className="admin-empty-box">
            <i className="fas fa-compass" aria-hidden="true"></i>
            <p>
              {isAr
                ? 'لا توجد ركائز مضافة حالياً. أضف ركيزة جديدة أو استعد الافتراضي.'
                : 'No mission pillars currently active. Add a pillar or restore defaults.'}
            </p>
          </div>
        ) : (
          <div className="admin-bilingual-list">
            {missionCards.map((card, idx) => (
              <div key={`${card.id}-${idx}`} className="admin-bilingual-row">
                <div className="admin-bilingual-row-head">
                  <strong>
                    [{card.numberBadge || String(idx + 1).padStart(2, '0')}] ·{' '}
                    {isAr ? card.titleAr : card.titleEn}
                  </strong>
                  <div className="admin-row-actions">
                    <button
                      type="button"
                      className={`admin-toggle-pill ${card.visible !== false ? 'on' : 'off'}`}
                      onClick={() => updateMissionCard(idx, { visible: card.visible === false })}
                    >
                      <i
                        className={`fas ${card.visible !== false ? 'fa-eye' : 'fa-eye-slash'}`}
                        aria-hidden="true"
                      ></i>
                      <span>
                        {card.visible !== false
                          ? isAr
                            ? 'ظاهر'
                            : 'Visible'
                          : isAr
                          ? 'مخفي'
                          : 'Hidden'}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => moveMissionCard(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move mission card up"
                    >
                      <i className="fas fa-arrow-up" aria-hidden="true"></i>
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn"
                      onClick={() => moveMissionCard(idx, 1)}
                      disabled={idx === missionCards.length - 1}
                      aria-label="Move mission card down"
                    >
                      <i className="fas fa-arrow-down" aria-hidden="true"></i>
                    </button>
                    <button
                      type="button"
                      className="admin-btn-danger admin-btn-sm"
                      onClick={() => removeMissionCard(idx)}
                      aria-label="Delete mission card"
                    >
                      <i className="fas fa-trash-alt" aria-hidden="true"></i>
                    </button>
                  </div>
                </div>

                <div className="admin-form-grid">
                  <div className="admin-field admin-field-full">
                    <label>{isAr ? 'شارة الترقيم (مثال 01)' : 'Number Badge (e.g. 01)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      maxLength={8}
                      value={card.numberBadge}
                      onChange={(e) => updateMissionCard(idx, { numberBadge: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'العنوان (عربي)' : 'Pillar Title (AR)'}</label>
                    <input
                      type="text"
                      dir="rtl"
                      required
                      value={card.titleAr}
                      onChange={(e) => updateMissionCard(idx, { titleAr: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'العنوان (إنجليزي)' : 'Pillar Title (EN)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      required
                      value={card.titleEn}
                      onChange={(e) => updateMissionCard(idx, { titleEn: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الوصف (عربي)' : 'Description (AR)'}</label>
                    <textarea
                      rows={2}
                      dir="rtl"
                      value={card.descAr}
                      onChange={(e) => updateMissionCard(idx, { descAr: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الوصف (إنجليزي)' : 'Description (EN)'}</label>
                    <textarea
                      rows={2}
                      dir="ltr"
                      value={card.descEn}
                      onChange={(e) => updateMissionCard(idx, { descEn: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  /* section === 'stats' */
  return (
    <section className="admin-card-group">
      <div className="admin-card-group-head">
        <div>
          <h3>
            {isAr
              ? 'إحصائيات الأثر في قسم النبذة (Impact Stats)'
              : 'Dynamic About Impact Counters'}
          </h3>
          <p>
            {isAr
              ? 'تحكم في الأرقام والعناصر أسفل السيرة الشخصية (إضافة، إخفاء، تعديل، أو إعادة ترتيب).'
              : 'Add, hide, edit, or reorder the milestone counters rendered under your About bio.'}
          </p>
        </div>
        <button
          type="button"
          className="admin-btn-secondary admin-btn-sm"
          onClick={addStatItem}
        >
          <i className="fas fa-plus" aria-hidden="true"></i>
          <span>{isAr ? 'إضافة إحصائية' : 'Add Counter'}</span>
        </button>
      </div>

      {aboutStats.length === 0 ? (
        <div className="admin-empty-box">
          <i className="fas fa-chart-bar" aria-hidden="true"></i>
          <p>
            {isAr
              ? 'لا توجد إحصائيات نشطة حالياً. أضف رقماً جديداً أو استعد الافتراضي.'
              : 'No counters active. Add an impact counter or restore defaults.'}
          </p>
        </div>
      ) : (
        <div className="admin-bilingual-list">
          {aboutStats.map((stat, idx) => (
            <div key={`${stat.id}-${idx}`} className="admin-bilingual-row">
              <div className="admin-bilingual-row-head">
                <strong>
                  #{idx + 1} · {isAr ? stat.valueAr : stat.valueEn} —{' '}
                  {isAr ? stat.labelAr : stat.labelEn}
                </strong>
                <div className="admin-row-actions">
                  <button
                    type="button"
                    className={`admin-toggle-pill ${stat.visible !== false ? 'on' : 'off'}`}
                    onClick={() => updateStatItem(idx, { visible: stat.visible === false })}
                  >
                    <i
                      className={`fas ${stat.visible !== false ? 'fa-eye' : 'fa-eye-slash'}`}
                      aria-hidden="true"
                    ></i>
                    <span>
                      {stat.visible !== false
                        ? isAr
                          ? 'ظاهر'
                          : 'Visible'
                        : isAr
                        ? 'مخفي'
                        : 'Hidden'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => moveStatItem(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move stat up"
                  >
                    <i className="fas fa-arrow-up" aria-hidden="true"></i>
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => moveStatItem(idx, 1)}
                    disabled={idx === aboutStats.length - 1}
                    aria-label="Move stat down"
                  >
                    <i className="fas fa-arrow-down" aria-hidden="true"></i>
                  </button>
                  <button
                    type="button"
                    className="admin-btn-danger admin-btn-sm"
                    onClick={() => removeStatItem(idx)}
                    aria-label="Delete stat"
                  >
                    <i className="fas fa-trash-alt" aria-hidden="true"></i>
                  </button>
                </div>
              </div>

              <div className="admin-form-grid">
                <div className="admin-field">
                  <label>{isAr ? 'الرقم / القيمة (عربي)' : 'Stat Value (AR)'}</label>
                  <input
                    type="text"
                    required
                    value={stat.valueAr}
                    onChange={(e) => updateStatItem(idx, { valueAr: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>{isAr ? 'الرقم / القيمة (إنجليزي)' : 'Stat Value (EN)'}</label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={stat.valueEn}
                    onChange={(e) => updateStatItem(idx, { valueEn: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>{isAr ? 'الوصف (عربي)' : 'Label (AR)'}</label>
                  <input
                    type="text"
                    dir="rtl"
                    required
                    value={stat.labelAr}
                    onChange={(e) => updateStatItem(idx, { labelAr: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>{isAr ? 'الوصف (إنجليزي)' : 'Label (EN)'}</label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={stat.labelEn}
                    onChange={(e) => updateStatItem(idx, { labelEn: e.target.value })}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
