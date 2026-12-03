import React, { useEffect, useState } from 'react';
import { Language } from '../../types';
import { CVData } from '../../data/cvData';
import { useSiteCMS } from '../../context/SiteCMSContext';

interface AdminCVPanelProps {
  currentLang: Language;
  onShowToast: (message: string) => void;
}

type CVEditorWing = 'statement' | 'education' | 'exhibitions' | 'awards' | 'gear' | 'partners';

const GEAR_ICON_OPTIONS = [
  { value: 'fas fa-camera', ar: 'كاميرا احترافية', en: 'Camera Body' },
  { value: 'fas fa-dot-circle', ar: 'عدسة بصرية', en: 'Prime / Zoom Lens' },
  { value: 'fas fa-bolt', ar: 'إضاءة ومؤثرات', en: 'Lighting & Flash' },
  { value: 'fas fa-microphone', ar: 'صوت وتسجيل ميداني', en: 'Field Audio' },
  { value: 'fas fa-hdd', ar: 'تخزين ونسخ احتياطي', en: 'Storage & Backup' },
  { value: 'fas fa-laptop', ar: 'معالجة ومونتاج ميداني', en: 'Field Workstation' },
  { value: 'fas fa-shield-alt', ar: 'حماية وسلامة ميدانية', en: 'Field Safety Gear' },
];

export const AdminCVPanel: React.FC<AdminCVPanelProps> = ({ currentLang, onShowToast }) => {
  const { cvDossier, saveCV } = useSiteCMS();
  const [draft, setDraft] = useState<CVData>(cvDossier);
  const [wing, setWing] = useState<CVEditorWing>('statement');
  const [saving, setSaving] = useState(false);

  const isAr = currentLang === 'ar';

  useEffect(() => {
    setDraft(cvDossier);
  }, [cvDossier]);

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return arr;
    const copy = [...arr];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    return copy;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveCV(draft);
      onShowToast(
        isAr
          ? 'تم حفظ وتحديث ملف السيرة الذاتية بجميع أركانه (بما في ذلك العتاد الميداني) سحابياً.'
          : 'CV Dossier saved and published across all wings including Field Gear.'
      );
    } catch {
      onShowToast(isAr ? 'تعذّر حفظ السيرة الذاتية.' : 'Failed to save CV Dossier.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="admin-panel-stack">
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'محرر أركان السيرة الذاتية الشامل (6 أقسام)'
                : 'Complete CV Dossier Editor (All Wings & Field Gear)'}
            </h3>
            <p>
              {isAr
                ? 'عدّل البيان الفني وأضف أو رتّب المؤهلات والمعارض والجوائز والعتاد الميداني والمنظمات الشريكة باللغتين.'
                : 'Manage artist manifesto, bilingual education, exhibitions, awards, field gear, and partner agencies.'}
            </p>
          </div>
        </div>

        <div className="admin-pill-strip">
          {(
            [
              { id: 'statement', ar: 'البيان الفني', en: 'Manifesto' },
              { id: 'education', ar: `المؤهلات (${draft.education.length})`, en: `Education (${draft.education.length})` },
              { id: 'exhibitions', ar: `المعارض (${draft.exhibitions.length})`, en: `Exhibitions (${draft.exhibitions.length})` },
              { id: 'awards', ar: `الجوائز (${draft.awards.length})`, en: `Awards (${draft.awards.length})` },
              { id: 'gear', ar: `العتاد الميداني (${draft.gear.length})`, en: `Field Gear (${draft.gear.length})` },
              { id: 'partners', ar: `الشركاء (${draft.clients.length})`, en: `Partners (${draft.clients.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`admin-sub-pill ${wing === tab.id ? 'active' : ''}`}
              onClick={() => setWing(tab.id)}
            >
              {isAr ? tab.ar : tab.en}
            </button>
          ))}
        </div>

        {wing === 'statement' && (
          <div className="admin-form-grid">
            <div className="admin-field admin-field-full">
              <label>{isAr ? 'البيان التوثيقي الرسمي (عربي)' : 'Official Manifesto (Arabic)'}</label>
              <textarea
                rows={5}
                dir="rtl"
                value={draft.artistStatementAr}
                onChange={(e) => setDraft({ ...draft, artistStatementAr: e.target.value })}
              />
            </div>
            <div className="admin-field admin-field-full">
              <label>{isAr ? 'البيان التوثيقي الرسمي (إنجليزي)' : 'Official Manifesto (English)'}</label>
              <textarea
                rows={5}
                dir="ltr"
                value={draft.artistStatementEn}
                onChange={(e) => setDraft({ ...draft, artistStatementEn: e.target.value })}
              />
            </div>
          </div>
        )}

        {wing === 'education' && (
          <div className="admin-bilingual-list">
            <button
              type="button"
              className="admin-btn-secondary admin-btn-sm"
              onClick={() =>
                setDraft({
                  ...draft,
                  education: [
                    {
                      year: '2026',
                      degreeAr: 'مؤهل أكاديمي جديد',
                      degreeEn: 'New Academic Qualification',
                      institutionAr: 'المؤسسة التعليمية',
                      institutionEn: 'Academic Institution',
                    },
                    ...draft.education,
                  ],
                })
              }
            >
              <i className="fas fa-plus"></i>
              <span>{isAr ? 'إضافة مؤهل جديد' : 'Add Education Entry'}</span>
            </button>

            {draft.education.map((edu, idx) => (
              <div key={idx} className="admin-bilingual-row">
                <div className="admin-bilingual-row-head">
                  <strong>
                    #{idx + 1} · {isAr ? edu.degreeAr : edu.degreeEn}
                  </strong>
                  <div className="admin-inline-actions">
                    <button
                      type="button"
                      className="admin-icon-btn"
                      disabled={idx === 0}
                      onClick={() =>
                        setDraft({ ...draft, education: moveItem(draft.education, idx, -1) })
                      }
                      aria-label={isAr ? 'نقل للأعلى' : 'Move up'}
                    >
                      <i className="fas fa-arrow-up"></i>
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn"
                      disabled={idx === draft.education.length - 1}
                      onClick={() =>
                        setDraft({ ...draft, education: moveItem(draft.education, idx, 1) })
                      }
                      aria-label={isAr ? 'نقل للأسفل' : 'Move down'}
                    >
                      <i className="fas fa-arrow-down"></i>
                    </button>
                    <button
                      type="button"
                      className="admin-btn-danger admin-btn-sm"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          education: draft.education.filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <i className="fas fa-trash-alt"></i>
                      <span>{isAr ? 'حذف' : 'Remove'}</span>
                    </button>
                  </div>
                </div>

                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>{isAr ? 'السنة' : 'Year'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={edu.year}
                      onChange={(e) => {
                        const next = [...draft.education];
                        next[idx] = { ...edu, year: e.target.value };
                        setDraft({ ...draft, education: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الدرجة (عربي)' : 'Degree (AR)'}</label>
                    <input
                      type="text"
                      value={edu.degreeAr}
                      onChange={(e) => {
                        const next = [...draft.education];
                        next[idx] = { ...edu, degreeAr: e.target.value };
                        setDraft({ ...draft, education: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الدرجة (إنجليزي)' : 'Degree (EN)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={edu.degreeEn}
                      onChange={(e) => {
                        const next = [...draft.education];
                        next[idx] = { ...edu, degreeEn: e.target.value };
                        setDraft({ ...draft, education: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'المؤسسة (عربي)' : 'Institution (AR)'}</label>
                    <input
                      type="text"
                      value={edu.institutionAr || ''}
                      onChange={(e) => {
                        const next = [...draft.education];
                        next[idx] = { ...edu, institutionAr: e.target.value };
                        setDraft({ ...draft, education: next });
                      }}
                    />
                  </div>
                  <div className="admin-field admin-field-full">
                    <label>{isAr ? 'المؤسسة (إنجليزي)' : 'Institution (EN)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={edu.institutionEn}
                      onChange={(e) => {
                        const next = [...draft.education];
                        next[idx] = { ...edu, institutionEn: e.target.value };
                        setDraft({ ...draft, education: next });
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {wing === 'exhibitions' && (
          <div className="admin-bilingual-list">
            <button
              type="button"
              className="admin-btn-secondary admin-btn-sm"
              onClick={() =>
                setDraft({
                  ...draft,
                  exhibitions: [
                    {
                      year: '2026',
                      titleAr: 'معرض دولي جديد',
                      titleEn: 'New International Exhibition',
                      locationAr: 'المدينة / الدولة',
                      locationEn: 'City, Country',
                      typeAr: 'معرض جماعي',
                      typeEn: 'Group Exhibition',
                      roleAr: 'مشاركة رئيسية',
                      roleEn: 'Featured Exhibitor',
                    },
                    ...draft.exhibitions,
                  ],
                })
              }
            >
              <i className="fas fa-plus"></i>
              <span>{isAr ? 'إضافة معرض جديد' : 'Add Exhibition'}</span>
            </button>

            {draft.exhibitions.map((ex, idx) => (
              <div key={idx} className="admin-bilingual-row">
                <div className="admin-bilingual-row-head">
                  <strong>
                    #{idx + 1} · {isAr ? ex.titleAr : ex.titleEn}
                  </strong>
                  <div className="admin-inline-actions">
                    <button
                      type="button"
                      className="admin-icon-btn"
                      disabled={idx === 0}
                      onClick={() =>
                        setDraft({ ...draft, exhibitions: moveItem(draft.exhibitions, idx, -1) })
                      }
                      aria-label={isAr ? 'نقل للأعلى' : 'Move up'}
                    >
                      <i className="fas fa-arrow-up"></i>
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn"
                      disabled={idx === draft.exhibitions.length - 1}
                      onClick={() =>
                        setDraft({ ...draft, exhibitions: moveItem(draft.exhibitions, idx, 1) })
                      }
                      aria-label={isAr ? 'نقل للأسفل' : 'Move down'}
                    >
                      <i className="fas fa-arrow-down"></i>
                    </button>
                    <button
                      type="button"
                      className="admin-btn-danger admin-btn-sm"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          exhibitions: draft.exhibitions.filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <i className="fas fa-trash-alt"></i>
                      <span>{isAr ? 'حذف' : 'Remove'}</span>
                    </button>
                  </div>
                </div>

                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>{isAr ? 'السنة' : 'Year'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={ex.year}
                      onChange={(e) => {
                        const next = [...draft.exhibitions];
                        next[idx] = { ...ex, year: e.target.value };
                        setDraft({ ...draft, exhibitions: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'نوع المعرض (عربي)' : 'Type (AR)'}</label>
                    <input
                      type="text"
                      value={ex.typeAr}
                      onChange={(e) => {
                        const next = [...draft.exhibitions];
                        next[idx] = { ...ex, typeAr: e.target.value };
                        setDraft({ ...draft, exhibitions: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'المعرض (عربي)' : 'Title (AR)'}</label>
                    <input
                      type="text"
                      value={ex.titleAr}
                      onChange={(e) => {
                        const next = [...draft.exhibitions];
                        next[idx] = { ...ex, titleAr: e.target.value };
                        setDraft({ ...draft, exhibitions: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'المعرض (إنجليزي)' : 'Title (EN)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={ex.titleEn}
                      onChange={(e) => {
                        const next = [...draft.exhibitions];
                        next[idx] = { ...ex, titleEn: e.target.value };
                        setDraft({ ...draft, exhibitions: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'نوع المعرض (إنجليزي)' : 'Type (EN)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={ex.typeEn}
                      onChange={(e) => {
                        const next = [...draft.exhibitions];
                        next[idx] = { ...ex, typeEn: e.target.value };
                        setDraft({ ...draft, exhibitions: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الموقع (عربي)' : 'Location (AR)'}</label>
                    <input
                      type="text"
                      value={ex.locationAr}
                      onChange={(e) => {
                        const next = [...draft.exhibitions];
                        next[idx] = { ...ex, locationAr: e.target.value };
                        setDraft({ ...draft, exhibitions: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الموقع (إنجليزي)' : 'Location (EN)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={ex.locationEn}
                      onChange={(e) => {
                        const next = [...draft.exhibitions];
                        next[idx] = { ...ex, locationEn: e.target.value };
                        setDraft({ ...draft, exhibitions: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الدور (عربي)' : 'Role (AR)'}</label>
                    <input
                      type="text"
                      value={ex.roleAr || ''}
                      onChange={(e) => {
                        const next = [...draft.exhibitions];
                        next[idx] = { ...ex, roleAr: e.target.value };
                        setDraft({ ...draft, exhibitions: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الدور (إنجليزي)' : 'Role (EN)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={ex.roleEn || ''}
                      onChange={(e) => {
                        const next = [...draft.exhibitions];
                        next[idx] = { ...ex, roleEn: e.target.value };
                        setDraft({ ...draft, exhibitions: next });
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {wing === 'awards' && (
          <div className="admin-bilingual-list">
            <button
              type="button"
              className="admin-btn-secondary admin-btn-sm"
              onClick={() =>
                setDraft({
                  ...draft,
                  awards: [
                    {
                      year: '2026',
                      titleAr: 'جائزة أو زمالة جديدة',
                      titleEn: 'New Grant or Fellowship',
                      organizationAr: 'الجهة المانحة',
                      organizationEn: 'Granting Organization',
                      descriptionAr: 'وصف الإنجاز التوثيقي',
                      descriptionEn: 'Documentary recognition summary',
                      badge: 'Fellowship',
                    },
                    ...draft.awards,
                  ],
                })
              }
            >
              <i className="fas fa-plus"></i>
              <span>{isAr ? 'إضافة جائزة / منحة' : 'Add Award / Grant'}</span>
            </button>

            {draft.awards.map((aw, idx) => (
              <div key={idx} className="admin-bilingual-row">
                <div className="admin-bilingual-row-head">
                  <strong>
                    #{idx + 1} · {isAr ? aw.titleAr : aw.titleEn}
                  </strong>
                  <div className="admin-inline-actions">
                    <button
                      type="button"
                      className="admin-icon-btn"
                      disabled={idx === 0}
                      onClick={() =>
                        setDraft({ ...draft, awards: moveItem(draft.awards, idx, -1) })
                      }
                      aria-label={isAr ? 'نقل للأعلى' : 'Move up'}
                    >
                      <i className="fas fa-arrow-up"></i>
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn"
                      disabled={idx === draft.awards.length - 1}
                      onClick={() =>
                        setDraft({ ...draft, awards: moveItem(draft.awards, idx, 1) })
                      }
                      aria-label={isAr ? 'نقل للأسفل' : 'Move down'}
                    >
                      <i className="fas fa-arrow-down"></i>
                    </button>
                    <button
                      type="button"
                      className="admin-btn-danger admin-btn-sm"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          awards: draft.awards.filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <i className="fas fa-trash-alt"></i>
                      <span>{isAr ? 'حذف' : 'Remove'}</span>
                    </button>
                  </div>
                </div>

                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>{isAr ? 'السنة' : 'Year'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={aw.year}
                      onChange={(e) => {
                        const next = [...draft.awards];
                        next[idx] = { ...aw, year: e.target.value };
                        setDraft({ ...draft, awards: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الشارة (Badge)' : 'Badge Label'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="e.g. Grant Recipient"
                      value={aw.badge || ''}
                      onChange={(e) => {
                        const next = [...draft.awards];
                        next[idx] = { ...aw, badge: e.target.value };
                        setDraft({ ...draft, awards: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'العنوان (عربي)' : 'Title (AR)'}</label>
                    <input
                      type="text"
                      value={aw.titleAr}
                      onChange={(e) => {
                        const next = [...draft.awards];
                        next[idx] = { ...aw, titleAr: e.target.value };
                        setDraft({ ...draft, awards: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'العنوان (إنجليزي)' : 'Title (EN)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={aw.titleEn}
                      onChange={(e) => {
                        const next = [...draft.awards];
                        next[idx] = { ...aw, titleEn: e.target.value };
                        setDraft({ ...draft, awards: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الجهة المانحة (عربي)' : 'Organization (AR)'}</label>
                    <input
                      type="text"
                      value={aw.organizationAr || ''}
                      onChange={(e) => {
                        const next = [...draft.awards];
                        next[idx] = { ...aw, organizationAr: e.target.value };
                        setDraft({ ...draft, awards: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الجهة المانحة (إنجليزي)' : 'Organization (EN)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={aw.organizationEn}
                      onChange={(e) => {
                        const next = [...draft.awards];
                        next[idx] = { ...aw, organizationEn: e.target.value };
                        setDraft({ ...draft, awards: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الوصف (عربي)' : 'Description (AR)'}</label>
                    <textarea
                      rows={2}
                      value={aw.descriptionAr || ''}
                      onChange={(e) => {
                        const next = [...draft.awards];
                        next[idx] = { ...aw, descriptionAr: e.target.value };
                        setDraft({ ...draft, awards: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الوصف (إنجليزي)' : 'Description (EN)'}</label>
                    <textarea
                      rows={2}
                      dir="ltr"
                      value={aw.descriptionEn || ''}
                      onChange={(e) => {
                        const next = [...draft.awards];
                        next[idx] = { ...aw, descriptionEn: e.target.value };
                        setDraft({ ...draft, awards: next });
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {wing === 'gear' && (
          <div className="admin-bilingual-list">
            <button
              type="button"
              className="admin-btn-secondary admin-btn-sm"
              onClick={() =>
                setDraft({
                  ...draft,
                  gear: [
                    ...draft.gear,
                    {
                      categoryAr: 'فئة عتاد جديدة',
                      categoryEn: 'New Gear Category',
                      items: [
                        {
                          name: 'Sony Alpha 7 IV',
                          descriptionAr: 'مواصفة المعدة واستخدامها الميداني',
                          descriptionEn: 'Field specification and workflow role',
                          icon: 'fas fa-camera',
                        },
                      ],
                    },
                  ],
                })
              }
            >
              <i className="fas fa-plus"></i>
              <span>{isAr ? 'إضافة فئة عتاد جديدة' : 'Add Gear Category'}</span>
            </button>

            {draft.gear.map((cat, catIdx) => (
              <div key={catIdx} className="admin-bilingual-row">
                <div className="admin-bilingual-row-head">
                  <strong>
                    #{catIdx + 1} · {isAr ? cat.categoryAr : cat.categoryEn} ({cat.items.length})
                  </strong>
                  <div className="admin-inline-actions">
                    <button
                      type="button"
                      className="admin-icon-btn"
                      disabled={catIdx === 0}
                      onClick={() =>
                        setDraft({ ...draft, gear: moveItem(draft.gear, catIdx, -1) })
                      }
                      aria-label={isAr ? 'نقل للأعلى' : 'Move up'}
                    >
                      <i className="fas fa-arrow-up"></i>
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn"
                      disabled={catIdx === draft.gear.length - 1}
                      onClick={() =>
                        setDraft({ ...draft, gear: moveItem(draft.gear, catIdx, 1) })
                      }
                      aria-label={isAr ? 'نقل للأسفل' : 'Move down'}
                    >
                      <i className="fas fa-arrow-down"></i>
                    </button>
                    <button
                      type="button"
                      className="admin-btn-danger admin-btn-sm"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          gear: draft.gear.filter((_, i) => i !== catIdx),
                        })
                      }
                    >
                      <i className="fas fa-trash-alt"></i>
                      <span>{isAr ? 'حذف الفئة' : 'Remove Category'}</span>
                    </button>
                  </div>
                </div>

                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>{isAr ? 'اسم الفئة (عربي)' : 'Category Name (AR)'}</label>
                    <input
                      type="text"
                      value={cat.categoryAr}
                      onChange={(e) => {
                        const next = [...draft.gear];
                        next[catIdx] = { ...cat, categoryAr: e.target.value };
                        setDraft({ ...draft, gear: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'اسم الفئة (إنجليزي)' : 'Category Name (EN)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={cat.categoryEn}
                      onChange={(e) => {
                        const next = [...draft.gear];
                        next[catIdx] = { ...cat, categoryEn: e.target.value };
                        setDraft({ ...draft, gear: next });
                      }}
                    />
                  </div>
                </div>

                <div className="admin-bilingual-list">
                  {cat.items.map((item, itemIdx) => (
                    <div key={itemIdx} className="admin-nested-item-row">
                      <div className="admin-form-grid">
                        <div className="admin-field">
                          <label>{isAr ? 'اسم المعدة / الطراز' : 'Equipment Model'}</label>
                          <input
                            type="text"
                            dir="ltr"
                            value={item.name}
                            onChange={(e) => {
                              const nextGear = [...draft.gear];
                              const nextItems = [...cat.items];
                              nextItems[itemIdx] = { ...item, name: e.target.value };
                              nextGear[catIdx] = { ...cat, items: nextItems };
                              setDraft({ ...draft, gear: nextGear });
                            }}
                          />
                        </div>
                        <div className="admin-field">
                          <label>{isAr ? 'الأيقونة' : 'Icon'}</label>
                          <select
                            value={item.icon}
                            onChange={(e) => {
                              const nextGear = [...draft.gear];
                              const nextItems = [...cat.items];
                              nextItems[itemIdx] = { ...item, icon: e.target.value };
                              nextGear[catIdx] = { ...cat, items: nextItems };
                              setDraft({ ...draft, gear: nextGear });
                            }}
                          >
                            {GEAR_ICON_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {isAr ? opt.ar : opt.en}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="admin-field">
                          <label>{isAr ? 'الوصف (عربي)' : 'Description (AR)'}</label>
                          <input
                            type="text"
                            value={item.descriptionAr}
                            onChange={(e) => {
                              const nextGear = [...draft.gear];
                              const nextItems = [...cat.items];
                              nextItems[itemIdx] = { ...item, descriptionAr: e.target.value };
                              nextGear[catIdx] = { ...cat, items: nextItems };
                              setDraft({ ...draft, gear: nextGear });
                            }}
                          />
                        </div>
                        <div className="admin-field">
                          <label>{isAr ? 'الوصف (إنجليزي)' : 'Description (EN)'}</label>
                          <input
                            type="text"
                            dir="ltr"
                            value={item.descriptionEn}
                            onChange={(e) => {
                              const nextGear = [...draft.gear];
                              const nextItems = [...cat.items];
                              nextItems[itemIdx] = { ...item, descriptionEn: e.target.value };
                              nextGear[catIdx] = { ...cat, items: nextItems };
                              setDraft({ ...draft, gear: nextGear });
                            }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        className="admin-btn-danger admin-btn-sm"
                        onClick={() => {
                          const nextGear = [...draft.gear];
                          nextGear[catIdx] = {
                            ...cat,
                            items: cat.items.filter((_, i) => i !== itemIdx),
                          };
                          setDraft({ ...draft, gear: nextGear });
                        }}
                      >
                        <i className="fas fa-trash-alt"></i>
                        <span>{isAr ? 'حذف المعدة' : 'Remove Item'}</span>
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    className="admin-btn-ghost admin-btn-sm"
                    onClick={() => {
                      const nextGear = [...draft.gear];
                      nextGear[catIdx] = {
                        ...cat,
                        items: [
                          ...cat.items,
                          {
                            name: 'New Equipment',
                            descriptionAr: 'تفاصيل الاستخدام الميداني',
                            descriptionEn: 'Field deployment note',
                            icon: 'fas fa-camera',
                          },
                        ],
                      };
                      setDraft({ ...draft, gear: nextGear });
                    }}
                  >
                    <i className="fas fa-plus"></i>
                    <span>{isAr ? 'إضافة معدة داخل هذه الفئة' : 'Add Equipment Item'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {wing === 'partners' && (
          <div className="admin-bilingual-list">
            <button
              type="button"
              className="admin-btn-secondary admin-btn-sm"
              onClick={() =>
                setDraft({
                  ...draft,
                  clients: [
                    {
                      name: 'New Partner Agency',
                      roleAr: 'شريك ميداني وتوثيقي',
                      roleEn: 'Field Documentation Partner',
                      category: 'humanitarian',
                    },
                    ...draft.clients,
                  ],
                })
              }
            >
              <i className="fas fa-plus"></i>
              <span>{isAr ? 'إضافة منظمة شريكة' : 'Add Partner Organization'}</span>
            </button>

            {draft.clients.map((cl, idx) => (
              <div key={idx} className="admin-bilingual-row">
                <div className="admin-bilingual-row-head">
                  <strong>
                    #{idx + 1} · {cl.name}
                  </strong>
                  <div className="admin-inline-actions">
                    <button
                      type="button"
                      className="admin-icon-btn"
                      disabled={idx === 0}
                      onClick={() =>
                        setDraft({ ...draft, clients: moveItem(draft.clients, idx, -1) })
                      }
                      aria-label={isAr ? 'نقل للأعلى' : 'Move up'}
                    >
                      <i className="fas fa-arrow-up"></i>
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn"
                      disabled={idx === draft.clients.length - 1}
                      onClick={() =>
                        setDraft({ ...draft, clients: moveItem(draft.clients, idx, 1) })
                      }
                      aria-label={isAr ? 'نقل للأسفل' : 'Move down'}
                    >
                      <i className="fas fa-arrow-down"></i>
                    </button>
                    <button
                      type="button"
                      className="admin-btn-danger admin-btn-sm"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          clients: draft.clients.filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <i className="fas fa-trash-alt"></i>
                      <span>{isAr ? 'حذف' : 'Remove'}</span>
                    </button>
                  </div>
                </div>

                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>{isAr ? 'اسم المنظمة' : 'Organization Name'}</label>
                    <input
                      type="text"
                      value={cl.name}
                      onChange={(e) => {
                        const next = [...draft.clients];
                        next[idx] = { ...cl, name: e.target.value };
                        setDraft({ ...draft, clients: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'تصنيف الشريك' : 'Partner Category'}</label>
                    <select
                      value={cl.category}
                      onChange={(e) => {
                        const next = [...draft.clients];
                        next[idx] = {
                          ...cl,
                          category: e.target.value as 'humanitarian' | 'media' | 'community',
                        };
                        setDraft({ ...draft, clients: next });
                      }}
                    >
                      <option value="humanitarian">{isAr ? 'إنساني وتنموي' : 'Humanitarian'}</option>
                      <option value="media">{isAr ? 'إعلامي وصحفي' : 'Media & Press'}</option>
                      <option value="community">{isAr ? 'مجتمعي وثقافي' : 'Community'}</option>
                    </select>
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'طبيعة التعاون (عربي)' : 'Role (AR)'}</label>
                    <input
                      type="text"
                      value={cl.roleAr}
                      onChange={(e) => {
                        const next = [...draft.clients];
                        next[idx] = { ...cl, roleAr: e.target.value };
                        setDraft({ ...draft, clients: next });
                      }}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'طبيعة التعاون (إنجليزي)' : 'Role (EN)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={cl.roleEn}
                      onChange={(e) => {
                        const next = [...draft.clients];
                        next[idx] = { ...cl, roleEn: e.target.value };
                        setDraft({ ...draft, clients: next });
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="admin-save-bar">
        <button type="submit" className="admin-btn-primary" disabled={saving}>
          <i className={`fas ${saving ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'}`}></i>
          <span>{isAr ? 'حفظ ونشر السيرة الذاتية' : 'Publish CV Dossier to Cloud'}</span>
        </button>
      </div>
    </form>
  );
};
