import React, { useEffect, useState } from 'react';
import { Language } from '../../types';
import { useSiteCMS } from '../../context/SiteCMSContext';
import {
  DEFAULT_LAYOUT_CONFIG,
  normalizeSiteLayout,
  SiteLayoutConfig,
  SiteSectionId,
  SiteSeoConfig,
} from '../../types/cms';
import { AdminControlMatrixPanel, ControlMatrixSection } from './AdminControlMatrixPanel';

interface AdminLayoutSeoPanelProps {
  currentLang: Language;
  onShowToast: (message: string) => void;
}

type LayoutSubTab = 'structure' | ControlMatrixSection;

const SECTION_LABELS: Record<SiteSectionId, { ar: string; en: string; icon: string }> = {
  hero: { ar: 'القسم الافتتاحي (Hero)', en: 'Hero Showcase', icon: 'fa-star' },
  about: { ar: 'نبذة عن المصورة والإحصائيات', en: 'About & Impact Stats', icon: 'fa-user-tie' },
  cv: { ar: 'ملخص السيرة الذاتية والاعتمادات', en: 'CV & Credentials Summary', icon: 'fa-id-card' },
  portfolio: { ar: 'معرض السلاسل الفوتوغرافية', en: 'Portfolio Photo Series', icon: 'fa-images' },
  mission: { ar: 'الرسالة الإنسانية والرؤية', en: 'Documentary Mission', icon: 'fa-compass' },
  services: { ar: 'الخدمات والتعاون المؤسسي', en: 'Services & Commissions', icon: 'fa-briefcase' },
  contact: { ar: 'نموذج الحجز والتواصل المباشر', en: 'Booking & Contact Form', icon: 'fa-envelope' },
};

export const AdminLayoutSeoPanel: React.FC<AdminLayoutSeoPanelProps> = ({
  currentLang,
  onShowToast,
}) => {
  const { layout, seo, saveLayout, saveSeo } = useSiteCMS();
  const [activeSubTab, setActiveSubTab] = useState<LayoutSubTab>('structure');
  const [layoutDraft, setLayoutDraft] = useState<SiteLayoutConfig>(() =>
    normalizeSiteLayout(layout)
  );
  const [seoDraft, setSeoDraft] = useState<SiteSeoConfig>(seo);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const isAr = currentLang === 'ar';

  useEffect(() => {
    setLayoutDraft(normalizeSiteLayout(layout));
  }, [layout]);

  useEffect(() => {
    setSeoDraft(seo);
  }, [seo]);

  const toggleSectionVisibility = (id: SiteSectionId) => {
    setLayoutDraft((prev) => {
      const hidden = prev.hiddenSections.includes(id)
        ? prev.hiddenSections.filter((s) => s !== id)
        : [...prev.hiddenSections, id];
      return { ...prev, hiddenSections: hidden };
    });
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    setLayoutDraft((prev) => {
      const nextOrder = [...prev.sectionOrder];
      const target = index + direction;
      if (target < 0 || target >= nextOrder.length) return prev;
      [nextOrder[index], nextOrder[target]] = [nextOrder[target], nextOrder[index]];
      return { ...prev, sectionOrder: nextOrder };
    });
  };

  const reorderSectionByDrop = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    setLayoutDraft((prev) => {
      const nextOrder = [...prev.sectionOrder];
      if (fromIndex >= nextOrder.length || toIndex >= nextOrder.length) return prev;
      const [moved] = nextOrder.splice(fromIndex, 1);
      nextOrder.splice(toIndex, 0, moved);
      return { ...prev, sectionOrder: nextOrder };
    });
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await Promise.all([saveLayout(layoutDraft), saveSeo(seoDraft)]);
      onShowToast(
        isAr
          ? 'تم حفظ هيكل الصفحة وإعدادات العلامة البيضاء و SEO سحابياً.'
          : 'Page structure, white-label branding, and SEO saved to cloud.'
      );
    } catch {
      onShowToast(
        isAr
          ? 'تعذّر حفظ إعدادات الهيكل و SEO.'
          : 'Failed to save layout and SEO settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  const subTabs: { id: LayoutSubTab; icon: string; ar: string; en: string }[] = [
    { id: 'structure', icon: 'fa-layer-group', ar: 'ترتيب الأقسام، الهوية و SEO', en: 'Structure, Brand & SEO' },
    { id: 'loader', icon: 'fa-aperture', ar: 'الشاشة الافتتاحية (Loader)', en: 'Splash Loader' },
    { id: 'switches', icon: 'fa-sliders-h', ar: 'مفاتيح الأزرار والميزات', en: 'Feature & Button Switches' },
    { id: 'icons', icon: 'fa-icons', ar: 'الأيقونات ومواصفات العرض', en: 'Icons, Specs & Demo' },
  ];

  return (
    <form onSubmit={handleSaveAll} className="admin-panel-stack">
      <div className="admin-pill-strip" role="tablist" aria-label={isAr ? 'أقسام الهيكل والتحكم' : 'Layout & Control Tabs'}>
        {subTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeSubTab === tab.id}
            className={`admin-sub-pill ${activeSubTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveSubTab(tab.id)}
          >
            <i className={`fas ${tab.icon === 'fa-aperture' ? 'fa-camera-retro' : tab.icon}`} aria-hidden="true"></i>{' '}
            <span>{isAr ? tab.ar : tab.en}</span>
          </button>
        ))}
      </div>

      {activeSubTab === 'structure' ? (
        <>
          {/* Section Visibility & Ordering */}
          <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>{isAr ? 'مدير هيكل الصفحة وترتيب الأقسام' : 'Page Structure & Section Order'}</h3>
            <p>
              {isAr
                ? 'أخفِ أو أظهر أي قسم بضغطة واحدة وأعد ترتيب أقسام الموقع من الهيدر حتى التذييل.'
                : 'Toggle visibility or reorder any website section live without editing code.'}
            </p>
          </div>
          <button
            type="button"
            className="admin-btn-ghost admin-btn-sm"
            onClick={() =>
              setLayoutDraft((prev) => ({
                ...prev,
                sectionOrder: [...DEFAULT_LAYOUT_CONFIG.sectionOrder],
              }))
            }
          >
            <i className="fas fa-undo"></i>
            <span>{isAr ? 'استعادة الترتيب الافتراضي' : 'Reset Order'}</span>
          </button>
        </div>

        <div className="admin-grouped-list">
          {layoutDraft.sectionOrder.map((sectionId, idx) => {
            const meta = SECTION_LABELS[sectionId];
            const isHidden = layoutDraft.hiddenSections.includes(sectionId);
            const isDragging = draggedIndex === idx;
            const isDragOver = dragOverIndex === idx && draggedIndex !== idx;
            return (
              <div
                key={sectionId}
                draggable
                onDragStart={(e) => {
                  setDraggedIndex(idx);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', String(idx));
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverIndex !== idx) setDragOverIndex(idx);
                }}
                onDragLeave={() => {
                  if (dragOverIndex === idx) setDragOverIndex(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const fromRaw = e.dataTransfer.getData('text/plain');
                  const fromIdx = draggedIndex ?? (fromRaw ? Number(fromRaw) : -1);
                  reorderSectionByDrop(fromIdx, idx);
                  setDraggedIndex(null);
                  setDragOverIndex(null);
                }}
                onDragEnd={() => {
                  setDraggedIndex(null);
                  setDragOverIndex(null);
                }}
                className={`admin-grouped-row admin-draggable-row ${isHidden ? 'is-muted' : ''} ${
                  isDragging ? 'is-dragging' : ''
                } ${isDragOver ? 'is-drag-over' : ''}`}
              >
                <div className="admin-row-info-inline">
                  <span
                    className="admin-drag-handle"
                    title={isAr ? 'اسحب وأفلت لإعادة الترتيب' : 'Drag & drop to reorder'}
                    aria-hidden="true"
                  >
                    <i className="fas fa-grip-vertical"></i>
                  </span>
                  <span className="admin-order-index">{idx + 1}</span>
                  <i className={`fas ${meta.icon} text-gold`}></i>
                  <strong>{isAr ? meta.ar : meta.en}</strong>
                </div>

                <div className="admin-row-actions">
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move up"
                  >
                    <i className="fas fa-arrow-up"></i>
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === layoutDraft.sectionOrder.length - 1}
                    aria-label="Move down"
                  >
                    <i className="fas fa-arrow-down"></i>
                  </button>
                  <button
                    type="button"
                    className={`admin-toggle-pill ${isHidden ? 'off' : 'on'}`}
                    onClick={() => toggleSectionVisibility(sectionId)}
                  >
                    <i className={`fas ${isHidden ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                    <span>
                      {isHidden
                        ? isAr
                          ? 'مخفي'
                          : 'Hidden'
                        : isAr
                        ? 'ظاهر'
                        : 'Visible'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Brand Identity & Navigation Options */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>{isAr ? 'الهوية والعلامة البيضاء (White-Label)' : 'White-Label Brand & Navigation'}</h3>
            <p>
              {isAr
                ? 'خصّص اسم الاستوديو والروابط السريعة لإعادة بيع أو تسليم القالب لأي مصور بدون لمس الكود.'
                : 'Rebrand studio name and navigation toggles cleanly for any photographer or agency.'}
            </p>
          </div>
        </div>

        <div className="admin-form-grid">
          <div className="admin-field">
            <label htmlFor="brandNameAr">{isAr ? 'اسم العلامة (عربي)' : 'Brand Name (Arabic)'}</label>
            <input
              id="brandNameAr"
              type="text"
              maxLength={80}
              value={layoutDraft.brandNameAr}
              onChange={(e) => setLayoutDraft({ ...layoutDraft, brandNameAr: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="brandNameEn">{isAr ? 'اسم العلامة (إنجليزي)' : 'Brand Name (English)'}</label>
            <input
              id="brandNameEn"
              type="text"
              maxLength={80}
              dir="ltr"
              value={layoutDraft.brandNameEn}
              onChange={(e) => setLayoutDraft({ ...layoutDraft, brandNameEn: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="defaultLangSelect">
              {isAr ? 'اللغة الافتراضية عند الفتح لأول مرة' : 'Default Initial Site Language'}
            </label>
            <select
              id="defaultLangSelect"
              value={layoutDraft.defaultLang || 'en'}
              onChange={(e) =>
                setLayoutDraft({ ...layoutDraft, defaultLang: e.target.value as Language })
              }
            >
              <option value="en">English (LTR)</option>
              <option value="ar">العربية (RTL)</option>
            </select>
          </div>
        </div>

        <div className="admin-switches-row">
          <label className="admin-switch-item">
            <input
              type="checkbox"
              checked={layoutDraft.showCvButton}
              onChange={(e) =>
                setLayoutDraft({ ...layoutDraft, showCvButton: e.target.checked })
              }
            />
            <span>{isAr ? 'إظهار زر ملف السيرة الذاتية في الهيدر' : 'Show CV Dossier button in Navbar'}</span>
          </label>
          <label className="admin-switch-item">
            <input
              type="checkbox"
              checked={layoutDraft.showClientPortalButton}
              onChange={(e) =>
                setLayoutDraft({ ...layoutDraft, showClientPortalButton: e.target.checked })
              }
            />
            <span>
              {isAr
                ? 'إظهار رابط بوابة العملاء في التذييل والقائمة الجانبية'
                : 'Show Client Delivery Portal link in Footer & Mobile Drawer'}
            </span>
          </label>
          <label className="admin-switch-item">
            <input
              type="checkbox"
              checked={layoutDraft.availabilityEnabled !== false}
              onChange={(e) =>
                setLayoutDraft({ ...layoutDraft, availabilityEnabled: e.target.checked })
              }
            />
            <span>
              {isAr
                ? 'إظهار شريط التفرغ الميداني وزمن الرد في نموذج الحجز'
                : 'Show Live Availability & SLA strip in Booking Form'}
            </span>
          </label>
        </div>

        <div className="admin-form-grid admin-form-grid--spaced">
          <div className="admin-field">
            <label htmlFor="availabilityTextEn">
              {isAr ? 'نص التفرغ الميداني (EN)' : 'Live Availability Text (English)'}
            </label>
            <input
              id="availabilityTextEn"
              type="text"
              dir="ltr"
              maxLength={140}
              placeholder="Available for Q2/Q3 field assignments · 24h SLA"
              value={layoutDraft.availabilityTextEn || ''}
              onChange={(e) =>
                setLayoutDraft({ ...layoutDraft, availabilityTextEn: e.target.value })
              }
            />
          </div>
          <div className="admin-field">
            <label htmlFor="availabilityTextAr">
              {isAr ? 'نص التفرغ الميداني (AR)' : 'Live Availability Text (Arabic)'}
            </label>
            <input
              id="availabilityTextAr"
              type="text"
              maxLength={140}
              placeholder="متاحة للمهام الميدانية والدولية · رد خلال 24 ساعة"
              value={layoutDraft.availabilityTextAr || ''}
              onChange={(e) =>
                setLayoutDraft({ ...layoutDraft, availabilityTextAr: e.target.value })
              }
            />
          </div>
        </div>
      </section>

      {/* SEO & Contact Channels */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>{isAr ? 'محركات البحث (SEO) وقنوات التواصل المباشرة' : 'SEO Metadata & Contact Channels'}</h3>
            <p>
              {isAr
                ? 'تُحدّث عنوان التبويب والوصف التعريفي وروابط الواتساب والتواصل لحظياً.'
                : 'Dynamically syncs browser tab titles, meta descriptions, WhatsApp dispatch, and social links.'}
            </p>
          </div>
        </div>

        <div className="admin-form-grid">
          <div className="admin-field">
            <label htmlFor="seoTitleEn">{isAr ? 'عنوان الموقع (EN)' : 'Site Title (English)'}</label>
            <input
              id="seoTitleEn"
              type="text"
              dir="ltr"
              maxLength={140}
              value={seoDraft.siteTitleEn}
              onChange={(e) => setSeoDraft({ ...seoDraft, siteTitleEn: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="seoTitleAr">{isAr ? 'عنوان الموقع (AR)' : 'Site Title (Arabic)'}</label>
            <input
              id="seoTitleAr"
              type="text"
              maxLength={140}
              value={seoDraft.siteTitleAr}
              onChange={(e) => setSeoDraft({ ...seoDraft, siteTitleAr: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="seoDescEn">{isAr ? 'وصف SEO (EN)' : 'Meta Description (English)'}</label>
            <textarea
              id="seoDescEn"
              rows={2}
              dir="ltr"
              maxLength={320}
              value={seoDraft.metaDescriptionEn}
              onChange={(e) => setSeoDraft({ ...seoDraft, metaDescriptionEn: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="seoDescAr">{isAr ? 'وصف SEO (AR)' : 'Meta Description (Arabic)'}</label>
            <textarea
              id="seoDescAr"
              rows={2}
              maxLength={320}
              value={seoDraft.metaDescriptionAr}
              onChange={(e) => setSeoDraft({ ...seoDraft, metaDescriptionAr: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="seoWhatsapp">{isAr ? 'رقم واتساب الاستوديو (دولي بدون +)' : 'Studio WhatsApp (Intl digits)'}</label>
            <input
              id="seoWhatsapp"
              type="text"
              dir="ltr"
              maxLength={24}
              value={seoDraft.whatsappNumber}
              onChange={(e) => setSeoDraft({ ...seoDraft, whatsappNumber: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="seoEmail">{isAr ? 'البريد الإلكتروني الرسمي' : 'Official Contact Email'}</label>
            <input
              id="seoEmail"
              type="email"
              dir="ltr"
              maxLength={140}
              value={seoDraft.contactEmail}
              onChange={(e) => setSeoDraft({ ...seoDraft, contactEmail: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="seoInstagram">{isAr ? 'رابط إنستغرام (Instagram URL)' : 'Instagram Profile URL'}</label>
            <input
              id="seoInstagram"
              type="url"
              dir="ltr"
              maxLength={320}
              placeholder="https://www.instagram.com/..."
              value={seoDraft.instagramUrl || ''}
              onChange={(e) => setSeoDraft({ ...seoDraft, instagramUrl: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="seoFacebook">{isAr ? 'رابط فيسبوك (Facebook URL)' : 'Facebook Page/Profile URL'}</label>
            <input
              id="seoFacebook"
              type="url"
              dir="ltr"
              maxLength={320}
              placeholder="https://www.facebook.com/..."
              value={seoDraft.facebookUrl || ''}
              onChange={(e) => setSeoDraft({ ...seoDraft, facebookUrl: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="seoLinkedin">{isAr ? 'رابط لينكدإن (LinkedIn URL)' : 'LinkedIn Profile URL'}</label>
            <input
              id="seoLinkedin"
              type="url"
              dir="ltr"
              maxLength={320}
              placeholder="https://www.linkedin.com/in/..."
              value={seoDraft.linkedinUrl || ''}
              onChange={(e) => setSeoDraft({ ...seoDraft, linkedinUrl: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="seoOgImage">{isAr ? 'صورة المشاركة الاجتماعية (OG Image URL)' : 'Social Share OG Image URL'}</label>
            <input
              id="seoOgImage"
              type="url"
              dir="ltr"
              maxLength={320}
              placeholder="https://..."
              value={seoDraft.ogImageUrl || ''}
              onChange={(e) => setSeoDraft({ ...seoDraft, ogImageUrl: e.target.value })}
            />
          </div>
          </div>
        </section>
      </>
      ) : (
        <AdminControlMatrixPanel
          section={activeSubTab}
          currentLang={currentLang}
          layoutDraft={layoutDraft}
          setLayoutDraft={setLayoutDraft}
        />
      )}

      <div className="admin-save-bar">
        <button type="submit" className="admin-btn-primary" disabled={saving}>
          <i className={`fas ${saving ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'}`}></i>
          <span>
            {saving
              ? isAr
                ? 'جاري الحفظ السحابي...'
                : 'Publishing Changes...'
              : isAr
              ? 'حفظ هيكل الموقع وإعدادات SEO'
              : 'Save Layout & SEO to Cloud'}
          </span>
        </button>
      </div>
    </form>
  );
};
