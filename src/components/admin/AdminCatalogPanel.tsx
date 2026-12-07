import React, { useEffect, useState } from 'react';
import { Language } from '../../types';
import { useSiteCMS } from '../../context/SiteCMSContext';
import {
  CatalogCategoryItem,
  CatalogOptionItem,
  DEFAULT_CATALOG_CONFIG,
  SiteCatalogConfig,
} from '../../types/cms';

import {
  AdminDynamicCardsSection,
  DynamicCatalogTab,
} from './AdminDynamicCardsSection';

interface AdminCatalogPanelProps {
  currentLang: Language;
  onShowToast: (message: string) => void;
}

type CatalogSectionTab = 'pricing' | DynamicCatalogTab;

const makeCleanSlug = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36).slice(-5)}`;

const normalizeCatalogDraft = (src: SiteCatalogConfig): SiteCatalogConfig => ({
  ...src,
  aboutStats: Array.isArray(src.aboutStats)
    ? src.aboutStats
    : DEFAULT_CATALOG_CONFIG.aboutStats,
  missionCards: Array.isArray(src.missionCards)
    ? src.missionCards
    : DEFAULT_CATALOG_CONFIG.missionCards,
  serviceCards: Array.isArray(src.serviceCards)
    ? src.serviceCards
    : DEFAULT_CATALOG_CONFIG.serviceCards,
});

export const AdminCatalogPanel: React.FC<AdminCatalogPanelProps> = ({
  currentLang,
  onShowToast,
}) => {
  const { catalog, saveCatalog } = useSiteCMS();
  const [draft, setDraft] = useState<SiteCatalogConfig>(() => normalizeCatalogDraft(catalog));
  const [activeSection, setActiveSection] = useState<CatalogSectionTab>('pricing');
  const [saving, setSaving] = useState(false);

  const isAr = currentLang === 'ar';

  useEffect(() => {
    setDraft(normalizeCatalogDraft(catalog));
  }, [catalog]);

  /* ------------------ Portfolio Categories Helpers ------------------ */
  const addCategory = () => {
    const newItem: CatalogCategoryItem = {
      id: makeCleanSlug('cat'),
      labelAr: 'تصنيف جديد',
      labelEn: 'New Category',
      visible: true,
    };
    setDraft((prev) => ({
      ...prev,
      portfolioCategories: [...prev.portfolioCategories, newItem].slice(0, 12),
    }));
  };

  const updateCategory = (index: number, patch: Partial<CatalogCategoryItem>) => {
    setDraft((prev) => ({
      ...prev,
      portfolioCategories: prev.portfolioCategories.map((c, idx) =>
        idx === index ? { ...c, ...patch } : c
      ),
    }));
  };

  const moveCategory = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draft.portfolioCategories.length) return;
    setDraft((prev) => {
      const next = [...prev.portfolioCategories];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, portfolioCategories: next };
    });
  };

  const removeCategory = (index: number) => {
    if (draft.portfolioCategories.length <= 1) {
      onShowToast(
        isAr
          ? 'يجب الاحتفاظ بتصنيف واحد على الأقل في المعرض.'
          : 'At least one portfolio category must remain.'
      );
      return;
    }
    setDraft((prev) => ({
      ...prev,
      portfolioCategories: prev.portfolioCategories.filter((_, idx) => idx !== index),
    }));
  };

  /* ------------------ Genres & Budget Tiers Helpers ------------------ */
  const addOptionItem = (key: 'coverageGenres' | 'budgetTiers') => {
    const isBudget = key === 'budgetTiers';
    const newItem: CatalogOptionItem = isBudget
      ? {
          id: makeCleanSlug('tier'),
          labelAr: 'باقة تغطية جديدة',
          labelEn: 'Custom Coverage Tier',
          priceTagAr: '$1,000 - $2,500',
          priceTagEn: '$1,000 - $2,500',
          descriptionAr: 'وصف موجز لمخرجات هذه الفئة السعرية',
          descriptionEn: 'Concise scope summary for this budget tier',
          visible: true,
        }
      : {
          id: makeCleanSlug('genre'),
          labelAr: 'نوع تغطية جديد',
          labelEn: 'New Coverage Genre',
          descriptionAr: 'وصف موجز لطبيعة المهمة والمستفيدين',
          descriptionEn: 'Concise assignment description for clients',
          visible: true,
        };

    setDraft((prev) => ({
      ...prev,
      [key]: [...prev[key], newItem].slice(0, 15),
    }));
  };

  const updateOptionItem = (
    key: 'coverageGenres' | 'budgetTiers',
    index: number,
    patch: Partial<CatalogOptionItem>
  ) => {
    setDraft((prev) => ({
      ...prev,
      [key]: prev[key].map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    }));
  };

  const moveOptionItem = (
    key: 'coverageGenres' | 'budgetTiers',
    index: number,
    dir: -1 | 1
  ) => {
    const list = draft[key];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    setDraft((prev) => {
      const next = [...prev[key]];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, [key]: next };
    });
  };

  const removeOptionItem = (key: 'coverageGenres' | 'budgetTiers', index: number) => {
    if (draft[key].length <= 1) {
      onShowToast(
        isAr ? 'يجب بقاء خيار واحد نشط على الأقل.' : 'At least one option must remain active.'
      );
      return;
    }
    setDraft((prev) => ({
      ...prev,
      [key]: prev[key].filter((_, idx) => idx !== index),
    }));
  };

  const handleSaveCatalog = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: SiteCatalogConfig = {
      portfolioCategories: draft.portfolioCategories.map((cat, idx) => ({
        id:
          cat.id
            .trim()
            .replace(/[^a-zA-Z0-9_-]/g, '-')
            .slice(0, 40) || `cat-${idx + 1}`,
        labelAr: cat.labelAr.trim() || 'تصنيف',
        labelEn: cat.labelEn.trim() || 'Category',
        visible: cat.visible !== false,
      })),
      coverageGenres: draft.coverageGenres.map((item, idx) => ({
        id:
          item.id
            .trim()
            .replace(/[^a-zA-Z0-9_-]/g, '-')
            .slice(0, 40) || `genre-${idx + 1}`,
        labelAr: item.labelAr.trim() || 'تغطية',
        labelEn: item.labelEn.trim() || 'Coverage',
        descriptionAr: (item.descriptionAr || '').trim(),
        descriptionEn: (item.descriptionEn || '').trim(),
        visible: item.visible !== false,
      })),
      budgetTiers: draft.budgetTiers.map((item, idx) => ({
        id:
          item.id
            .trim()
            .replace(/[^a-zA-Z0-9_-]/g, '-')
            .slice(0, 40) || `tier-${idx + 1}`,
        labelAr: item.labelAr.trim() || 'باقة',
        labelEn: item.labelEn.trim() || 'Tier',
        priceTagAr: (item.priceTagAr || '').trim(),
        priceTagEn: (item.priceTagEn || '').trim(),
        descriptionAr: (item.descriptionAr || '').trim(),
        descriptionEn: (item.descriptionEn || '').trim(),
        visible: item.visible !== false,
      })),
      aboutStats: (draft.aboutStats || []).map((stat, idx) => ({
        id:
          stat.id
            .trim()
            .replace(/[^a-zA-Z0-9_-]/g, '-')
            .slice(0, 40) || `stat-${idx + 1}`,
        valueAr: stat.valueAr.trim() || '0',
        valueEn: stat.valueEn.trim() || '0',
        labelAr: stat.labelAr.trim() || 'إحصائية',
        labelEn: stat.labelEn.trim() || 'Counter',
        visible: stat.visible !== false,
      })),
      missionCards: (draft.missionCards || []).map((card, idx) => ({
        id:
          card.id
            .trim()
            .replace(/[^a-zA-Z0-9_-]/g, '-')
            .slice(0, 40) || `mission-${idx + 1}`,
        numberBadge: (card.numberBadge || '').trim() || String(idx + 1).padStart(2, '0'),
        titleAr: card.titleAr.trim() || 'ركيزة',
        titleEn: card.titleEn.trim() || 'Pillar',
        descAr: (card.descAr || '').trim(),
        descEn: (card.descEn || '').trim(),
        visible: card.visible !== false,
      })),
      serviceCards: (draft.serviceCards || []).map((card, idx) => ({
        id:
          card.id
            .trim()
            .replace(/[^a-zA-Z0-9_-]/g, '-')
            .slice(0, 40) || `service-${idx + 1}`,
        icon: (card.icon || 'fa-camera').trim().replace(/[^a-zA-Z0-9 _-]/g, ''),
        titleAr: card.titleAr.trim() || 'خدمة',
        titleEn: card.titleEn.trim() || 'Service',
        descAr: (card.descAr || '').trim(),
        descEn: (card.descEn || '').trim(),
        genreId: (card.genreId || 'humanitarian').trim(),
        visible: card.visible !== false,
      })),
    };

    setSaving(true);
    try {
      await saveCatalog(cleaned);
      onShowToast(
        isAr
          ? 'تم نشر التصنيفات والأسعار والخدمات والركائز سحابياً بنجاح!'
          : 'Categories, pricing, services & mission cards published live!'
      );
    } catch {
      onShowToast(
        isAr ? 'تعذّر حفظ بيانات الكتالوج والبطاقات.' : 'Failed to save catalog & dynamic cards.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreDefaults = () => {
    setDraft(normalizeCatalogDraft(DEFAULT_CATALOG_CONFIG));
    onShowToast(
      isAr
        ? 'تمت استعادة كافة القيم الافتراضية في المسودة — اضغط حفظ لتطبيقها سحابياً.'
        : 'Default catalog & cards loaded into draft — click Publish to save to cloud.'
    );
  };

  return (
    <form onSubmit={handleSaveCatalog} className="admin-panel-stack">
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'إدارة الخدمات والأسعار والبطاقات الديناميكية'
                : 'Dynamic Cards, Services & Pricing Manager'}
            </h3>
            <p>
              {isAr
                ? 'تحكم كامل في التصنيفات والباقات السعرية، إضافةً لبطاقات الخدمات وركائز الرسالة وإحصائيات النبذة.'
                : 'Control portfolio categories, pricing tiers, interactive service cards, mission pillars & impact stats.'}
            </p>
          </div>
          <button
            type="button"
            className="admin-btn-ghost admin-btn-sm"
            onClick={handleRestoreDefaults}
          >
            <i className="fas fa-undo" aria-hidden="true"></i>
            <span>{isAr ? 'استعادة كل الافتراضي' : 'Reset All Defaults'}</span>
          </button>
        </div>

        <div className="admin-pill-strip" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'pricing'}
            className={`admin-sub-pill ${activeSection === 'pricing' ? 'active' : ''}`}
            onClick={() => setActiveSection('pricing')}
          >
            <i className="fas fa-tags" aria-hidden="true"></i>
            <span>{isAr ? 'التصنيفات والأسعار' : 'Categories & Pricing'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'services'}
            className={`admin-sub-pill ${activeSection === 'services' ? 'active' : ''}`}
            onClick={() => setActiveSection('services')}
          >
            <i className="fas fa-briefcase" aria-hidden="true"></i>
            <span>
              {isAr ? 'بطاقات الخدمات' : 'Service Cards'} ({(draft.serviceCards || []).length})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'mission'}
            className={`admin-sub-pill ${activeSection === 'mission' ? 'active' : ''}`}
            onClick={() => setActiveSection('mission')}
          >
            <i className="fas fa-compass" aria-hidden="true"></i>
            <span>
              {isAr ? 'ركائز الرسالة' : 'Mission Pillars'} ({(draft.missionCards || []).length})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'stats'}
            className={`admin-sub-pill ${activeSection === 'stats' ? 'active' : ''}`}
            onClick={() => setActiveSection('stats')}
          >
            <i className="fas fa-chart-bar" aria-hidden="true"></i>
            <span>
              {isAr ? 'إحصائيات النبذة' : 'Impact Stats'} ({(draft.aboutStats || []).length})
            </span>
          </button>
        </div>
      </section>

      {activeSection !== 'pricing' ? (
        <AdminDynamicCardsSection
          section={activeSection}
          currentLang={currentLang}
          draft={draft}
          setDraft={setDraft}
        />
      ) : (
        <>
          {/* 1. Portfolio Filter Categories */}
          <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'تصنيفات معرض الأعمال (Portfolio Categories)'
                : 'Portfolio Filter Categories'}
            </h3>
            <p>
              {isAr
                ? 'تتحكم هذه التصنيفات مباشرة في أزرار الفلترة بالمعرض وخيارات محرر السلاسل.'
                : 'Controls live gallery filter tabs and category choices inside the Series Editor.'}
            </p>
          </div>
          <div className="admin-inline-actions">
            <button type="button" className="admin-btn-ghost admin-btn-sm" onClick={handleRestoreDefaults}>
              <i className="fas fa-undo" aria-hidden="true"></i>
              <span>{isAr ? 'استعادة الافتراضي' : 'Reset Defaults'}</span>
            </button>
            <button type="button" className="admin-btn-secondary admin-btn-sm" onClick={addCategory}>
              <i className="fas fa-plus" aria-hidden="true"></i>
              <span>{isAr ? 'إضافة تصنيف' : 'Add Category'}</span>
            </button>
          </div>
        </div>

        <div className="admin-bilingual-list">
          {draft.portfolioCategories.map((cat, idx) => (
            <div key={`${cat.id}-${idx}`} className="admin-bilingual-row">
              <div className="admin-bilingual-row-head">
                <strong>
                  #{idx + 1} · {isAr ? cat.labelAr : cat.labelEn}
                </strong>
                <div className="admin-row-actions">
                  <button
                    type="button"
                    className={`admin-toggle-pill ${cat.visible !== false ? 'on' : 'off'}`}
                    onClick={() => updateCategory(idx, { visible: cat.visible === false })}
                  >
                    <i className={`fas ${cat.visible !== false ? 'fa-eye' : 'fa-eye-slash'}`}></i>
                    <span>{cat.visible !== false ? (isAr ? 'ظاهر' : 'Visible') : isAr ? 'مخفي' : 'Hidden'}</span>
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => moveCategory(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move category up"
                  >
                    <i className="fas fa-arrow-up"></i>
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => moveCategory(idx, 1)}
                    disabled={idx === draft.portfolioCategories.length - 1}
                    aria-label="Move category down"
                  >
                    <i className="fas fa-arrow-down"></i>
                  </button>
                  <button
                    type="button"
                    className="admin-btn-danger admin-btn-sm"
                    onClick={() => removeCategory(idx)}
                    aria-label="Delete category"
                  >
                    <i className="fas fa-trash-alt"></i>
                  </button>
                </div>
              </div>

              <div className="admin-form-grid">
                <div className="admin-field">
                  <label>{isAr ? 'اسم التصنيف (عربي)' : 'Category Label (AR)'}</label>
                  <input
                    type="text"
                    required
                    value={cat.labelAr}
                    onChange={(e) => updateCategory(idx, { labelAr: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>{isAr ? 'اسم التصنيف (إنجليزي)' : 'Category Label (EN)'}</label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={cat.labelEn}
                    onChange={(e) => updateCategory(idx, { labelEn: e.target.value })}
                  />
                </div>
                <div className="admin-field admin-field-full">
                  <label>{isAr ? 'المعرّف البرمجي للتصنيف (Slug)' : 'Category Slug ID'}</label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    maxLength={40}
                    value={cat.id}
                    onChange={(e) =>
                      updateCategory(idx, {
                        id: e.target.value.replace(/[^a-zA-Z0-9_-]/g, '-'),
                      })
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Budget Tiers & Pricing */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'شرائح الميزانية والأسعار (Budget & Pricing Tiers)'
                : 'Estimated Budget & Pricing Tiers'}
            </h3>
            <p>
              {isAr
                ? 'تظهر داخل القائمة المنسدلة الذكية في نموذج الحجز بالاسم والسعر والوصف الإضافي.'
                : 'Displayed in the smart booking dropdown with pricing pill and scope description.'}
            </p>
          </div>
          <button
            type="button"
            className="admin-btn-secondary admin-btn-sm"
            onClick={() => addOptionItem('budgetTiers')}
          >
            <i className="fas fa-plus" aria-hidden="true"></i>
            <span>{isAr ? 'إضافة شريحة سعرية' : 'Add Budget Tier'}</span>
          </button>
        </div>

        <div className="admin-bilingual-list">
          {draft.budgetTiers.map((tier, idx) => (
            <div key={`${tier.id}-${idx}`} className="admin-bilingual-row">
              <div className="admin-bilingual-row-head">
                <strong>
                  #{idx + 1} · {isAr ? tier.priceTagAr : tier.priceTagEn} —{' '}
                  {isAr ? tier.labelAr : tier.labelEn}
                </strong>
                <div className="admin-row-actions">
                  <button
                    type="button"
                    className={`admin-toggle-pill ${tier.visible !== false ? 'on' : 'off'}`}
                    onClick={() => updateOptionItem('budgetTiers', idx, { visible: tier.visible === false })}
                  >
                    <i className={`fas ${tier.visible !== false ? 'fa-eye' : 'fa-eye-slash'}`}></i>
                    <span>{tier.visible !== false ? (isAr ? 'ظاهر' : 'Visible') : isAr ? 'مخفي' : 'Hidden'}</span>
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => moveOptionItem('budgetTiers', idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move budget tier up"
                  >
                    <i className="fas fa-arrow-up"></i>
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => moveOptionItem('budgetTiers', idx, 1)}
                    disabled={idx === draft.budgetTiers.length - 1}
                    aria-label="Move budget tier down"
                  >
                    <i className="fas fa-arrow-down"></i>
                  </button>
                  <button
                    type="button"
                    className="admin-btn-danger admin-btn-sm"
                    onClick={() => removeOptionItem('budgetTiers', idx)}
                    aria-label="Delete budget tier"
                  >
                    <i className="fas fa-trash-alt"></i>
                  </button>
                </div>
              </div>

              <div className="admin-form-grid">
                <div className="admin-field">
                  <label>{isAr ? 'النطاق السعري (عربي)' : 'Price Tag (AR)'}</label>
                  <input
                    type="text"
                    value={tier.priceTagAr || ''}
                    onChange={(e) => updateOptionItem('budgetTiers', idx, { priceTagAr: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>{isAr ? 'النطاق السعري (إنجليزي)' : 'Price Tag (EN)'}</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={tier.priceTagEn || ''}
                    onChange={(e) => updateOptionItem('budgetTiers', idx, { priceTagEn: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>{isAr ? 'اسم الباقة (عربي)' : 'Tier Title (AR)'}</label>
                  <input
                    type="text"
                    required
                    value={tier.labelAr}
                    onChange={(e) => updateOptionItem('budgetTiers', idx, { labelAr: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>{isAr ? 'اسم الباقة (إنجليزي)' : 'Tier Title (EN)'}</label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={tier.labelEn}
                    onChange={(e) => updateOptionItem('budgetTiers', idx, { labelEn: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>{isAr ? 'وصف الباقة (عربي)' : 'Helper Description (AR)'}</label>
                  <input
                    type="text"
                    value={tier.descriptionAr || ''}
                    onChange={(e) => updateOptionItem('budgetTiers', idx, { descriptionAr: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>{isAr ? 'وصف الباقة (إنجليزي)' : 'Helper Description (EN)'}</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={tier.descriptionEn || ''}
                    onChange={(e) => updateOptionItem('budgetTiers', idx, { descriptionEn: e.target.value })}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Coverage Genres */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'أنواع التغطية والمشاريع (Project / Coverage Genres)'
                : 'Project & Coverage Genres'}
            </h3>
            <p>
              {isAr
                ? 'تُعرض في قائمة نوع المهمة في نموذج الحجز وتُرفق تلقائياً برسائل الواتساب والبريد.'
                : 'Appears in the booking genre selector and auto-populates WhatsApp, Email, and CRM briefs.'}
            </p>
          </div>
          <button
            type="button"
            className="admin-btn-secondary admin-btn-sm"
            onClick={() => addOptionItem('coverageGenres')}
          >
            <i className="fas fa-plus" aria-hidden="true"></i>
            <span>{isAr ? 'إضافة نوع تغطية' : 'Add Coverage Genre'}</span>
          </button>
        </div>

        <div className="admin-bilingual-list">
          {draft.coverageGenres.map((genre, idx) => (
            <div key={`${genre.id}-${idx}`} className="admin-bilingual-row">
              <div className="admin-bilingual-row-head">
                <strong>
                  #{idx + 1} · {isAr ? genre.labelAr : genre.labelEn}
                </strong>
                <div className="admin-row-actions">
                  <button
                    type="button"
                    className={`admin-toggle-pill ${genre.visible !== false ? 'on' : 'off'}`}
                    onClick={() =>
                      updateOptionItem('coverageGenres', idx, { visible: genre.visible === false })
                    }
                  >
                    <i className={`fas ${genre.visible !== false ? 'fa-eye' : 'fa-eye-slash'}`}></i>
                    <span>
                      {genre.visible !== false ? (isAr ? 'ظاهر' : 'Visible') : isAr ? 'مخفي' : 'Hidden'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => moveOptionItem('coverageGenres', idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move genre up"
                  >
                    <i className="fas fa-arrow-up"></i>
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => moveOptionItem('coverageGenres', idx, 1)}
                    disabled={idx === draft.coverageGenres.length - 1}
                    aria-label="Move genre down"
                  >
                    <i className="fas fa-arrow-down"></i>
                  </button>
                  <button
                    type="button"
                    className="admin-btn-danger admin-btn-sm"
                    onClick={() => removeOptionItem('coverageGenres', idx)}
                    aria-label="Delete genre"
                  >
                    <i className="fas fa-trash-alt"></i>
                  </button>
                </div>
              </div>

              <div className="admin-form-grid">
                <div className="admin-field">
                  <label>{isAr ? 'العنوان (عربي)' : 'Genre Title (AR)'}</label>
                  <input
                    type="text"
                    required
                    value={genre.labelAr}
                    onChange={(e) => updateOptionItem('coverageGenres', idx, { labelAr: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>{isAr ? 'العنوان (إنجليزي)' : 'Genre Title (EN)'}</label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={genre.labelEn}
                    onChange={(e) => updateOptionItem('coverageGenres', idx, { labelEn: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label>{isAr ? 'وصف التغطية (عربي)' : 'Helper Description (AR)'}</label>
                  <input
                    type="text"
                    value={genre.descriptionAr || ''}
                    onChange={(e) =>
                      updateOptionItem('coverageGenres', idx, { descriptionAr: e.target.value })
                    }
                  />
                </div>
                <div className="admin-field">
                  <label>{isAr ? 'وصف التغطية (إنجليزي)' : 'Helper Description (EN)'}</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={genre.descriptionEn || ''}
                    onChange={(e) =>
                      updateOptionItem('coverageGenres', idx, { descriptionEn: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
        </>
      )}

      <div className="admin-save-bar">
        <button type="submit" className="admin-btn-primary" disabled={saving}>
          <i className={`fas ${saving ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'}`}></i>
          <span>
            {saving
              ? isAr
                ? 'جاري الحفظ السحابي...'
                : 'Publishing Catalog...'
              : isAr
              ? 'حفظ ونشر كل التعديلات والبطاقات سحابياً'
              : 'Publish All Cards & Catalog Live'}
          </span>
        </button>
      </div>
    </form>
  );
};
