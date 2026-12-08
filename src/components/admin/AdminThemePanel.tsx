import React, { useEffect, useState } from 'react';
import { Language } from '../../types';
import { DEFAULT_THEME_CONFIG, SiteThemeConfig } from '../../data/themePresets';
import { normalizeSiteTheme } from '../../utils/designEngine';
import { useSiteCMS } from '../../context/SiteCMSContext';
import { AdminColorStudioSection } from './AdminColorStudioSection';
import { AdminTypographyStudioSection } from './AdminTypographyStudioSection';
import { AdminBlueprintStudioSection } from './AdminBlueprintStudioSection';

interface AdminThemePanelProps {
  currentLang: Language;
  onShowToast: (message: string) => void;
}

type DesignStudioTab = 'colors' | 'typography' | 'blueprint';

export const AdminThemePanel: React.FC<AdminThemePanelProps> = ({
  currentLang,
  onShowToast,
}) => {
  const { theme, previewTheme, saveTheme } = useSiteCMS();
  const [activeTab, setActiveTab] = useState<DesignStudioTab>('colors');
  const [draft, setDraft] = useState<SiteThemeConfig>(() => normalizeSiteTheme(theme));
  const [saving, setSaving] = useState(false);

  const isAr = currentLang === 'ar';

  useEffect(() => {
    setDraft(normalizeSiteTheme(theme));
  }, [theme]);

  const applyDraftLive = (next: SiteThemeConfig) => {
    setDraft(next);
    previewTheme(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveTheme(draft);
      onShowToast(
        isAr
          ? 'تم حفظ واعتماد منظومة الألوان والخطوط والمخطط الهندسي سحابياً بنجاح.'
          : 'Color system, typography pairings, and geometric blueprint published to cloud.'
      );
    } catch {
      onShowToast(
        isAr
          ? 'تعذّر حفظ التصميم سحابياً، يرجى التحقق من الاتصال والصلاحيات.'
          : 'Failed to save design settings to cloud.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetAllDesign = () => {
    const clean = normalizeSiteTheme(DEFAULT_THEME_CONFIG);
    applyDraftLive(clean);
    onShowToast(
      isAr
        ? 'تمت استعادة التصميم الافتراضي للمعاينة. اضغط حفظ لاعتماده.'
        : 'Default studio design restored for preview. Click Publish to apply.'
    );
  };

  const tabs: { id: DesignStudioTab; icon: string; ar: string; en: string }[] = [
    {
      id: 'colors',
      icon: 'fa-palette',
      ar: 'منظومة الألوان (60-30-10)',
      en: 'Colors & 60-30-10 Engine',
    },
    {
      id: 'typography',
      icon: 'fa-font',
      ar: 'الخطوط والتقارن الذكي',
      en: 'Fonts & Auto-Pairing',
    },
    {
      id: 'blueprint',
      icon: 'fa-drafting-compass',
      ar: 'المحرك الهندسي (px)',
      en: 'Geometric Blueprint',
    },
  ];

  return (
    <div className="admin-panel-stack">
      <div
        className="admin-pill-strip"
        role="tablist"
        aria-label={isAr ? 'أدوات التصميم والهندسة' : 'Design & Blueprint Tabs'}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`admin-sub-pill ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <i className={`fas ${tab.icon}`} aria-hidden="true"></i>{' '}
            <span>{isAr ? tab.ar : tab.en}</span>
          </button>
        ))}
      </div>

      {activeTab === 'colors' && (
        <AdminColorStudioSection
          currentLang={currentLang}
          draft={draft}
          applyDraftLive={applyDraftLive}
        />
      )}

      {activeTab === 'typography' && (
        <AdminTypographyStudioSection
          currentLang={currentLang}
          draft={draft}
          applyDraftLive={applyDraftLive}
        />
      )}

      {activeTab === 'blueprint' && (
        <AdminBlueprintStudioSection
          currentLang={currentLang}
          draft={draft}
          applyDraftLive={applyDraftLive}
          onShowToast={onShowToast}
        />
      )}

      {/* Unified Publish Action Bar */}
      <div className="admin-save-bar">
        <div className="admin-inline-actions">
          <button
            type="button"
            className="admin-btn-ghost"
            onClick={handleResetAllDesign}
            disabled={saving}
          >
            <i className="fas fa-undo" aria-hidden="true"></i>
            <span>{isAr ? 'استعادة المظهر القياسي' : 'Reset Design'}</span>
          </button>
          <button
            type="button"
            className="admin-btn-primary"
            onClick={handleSave}
            disabled={saving}
          >
            <i
              className={`fas ${saving ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'}`}
              aria-hidden="true"
            ></i>
            <span>
              {saving
                ? isAr
                  ? 'جاري الحفظ السحابي...'
                  : 'Publishing...'
                : isAr
                ? 'حفظ واعتماد التصميم والهندسة سحابياً'
                : 'Publish Design & Blueprint to Cloud'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
