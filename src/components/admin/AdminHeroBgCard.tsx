import React, { useEffect, useRef, useState } from 'react';
import { Language } from '../../types';
import { useSiteCMS } from '../../context/SiteCMSContext';
import { SiteLayoutConfig } from '../../types/cms';
import { FALLBACK_IMAGE_URL, resolveAssetUrl } from '../../utils/assets';
import { estimatePayloadBytes, optimizePhotoFile } from '../../utils/mediaExif';

interface AdminHeroBgCardProps {
  currentLang: Language;
  onShowToast: (message: string) => void;
}

const MAX_LAYOUT_DOC_BYTES = 880 * 1024;
const TARGET_HERO_BG_MAX_KB = 240;

export const AdminHeroBgCard: React.FC<AdminHeroBgCardProps> = ({
  currentLang,
  onShowToast,
}) => {
  const { layout, saveLayout } = useSiteCMS();
  const [heroBgUrl, setHeroBgUrl] = useState<string>(layout.heroBgUrl || '');
  const [heroBgOpacity, setHeroBgOpacity] = useState<number>(
    typeof layout.heroBgOpacity === 'number' ? layout.heroBgOpacity : 0.36
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewFrameRef = useRef<HTMLDivElement | null>(null);

  const isAr = currentLang === 'ar';

  useEffect(() => {
    setHeroBgUrl(layout.heroBgUrl || '');
    setHeroBgOpacity(
      typeof layout.heroBgOpacity === 'number' ? layout.heroBgOpacity : 0.36
    );
  }, [layout]);

  useEffect(() => {
    if (previewFrameRef.current) {
      previewFrameRef.current.style.setProperty('--hero-bg-opacity', String(heroBgOpacity));
    }
  }, [heroBgOpacity]);

  const handleHeroBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      let optimized = await optimizePhotoFile(file, 1200, 0.72);
      if (optimized.sizeKb > TARGET_HERO_BG_MAX_KB) {
        optimized = await optimizePhotoFile(file, 900, 0.62);
      }
      if (optimized.sizeKb > TARGET_HERO_BG_MAX_KB) {
        optimized = await optimizePhotoFile(file, 760, 0.56);
      }

      const estimatedBytes = estimatePayloadBytes({
        ...layout,
        heroBgUrl: optimized.dataUrl,
        heroBgOpacity,
      });

      if (estimatedBytes > MAX_LAYOUT_DOC_BYTES) {
        onShowToast(
          isAr
            ? `الصورة المختارة مع الصورة الشخصية الحالية (${Math.round(
                estimatedBytes / 1024
              )} KB) تتجاوز الحد الآمن للحفظ السحابي. استخدم رابط HTTPS مباشر أو صغّر الصورة أكثر.`
            : `Combined layout payload (${Math.round(
                estimatedBytes / 1024
              )} KB) exceeds Firestore safe ceiling. Please paste a direct HTTPS image URL or pick a lighter photo.`
        );
        return;
      }

      setHeroBgUrl(optimized.dataUrl);
      onShowToast(
        isAr
          ? `تم تجهيز خلفية الهيرو وضغطها تلقائياً (${optimized.sizeKb} KB). اضغط «حفظ خلفية الهيرو» للنشر.`
          : `Hero backdrop optimized (${optimized.sizeKb} KB). Click "Save Hero Backdrop" to publish.`
      );
    } catch {
      onShowToast(
        isAr
          ? 'تعذّر قراءة ملف الصورة. تأكد من اختيار صورة JPG أو PNG أو WebP صالحة.'
          : 'Could not process image file. Please select a valid JPG, PNG, or WebP.'
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveHeroBg = async () => {
    const trimmedUrl = heroBgUrl.trim();
    const clampedOpacity = Math.min(0.85, Math.max(0.1, heroBgOpacity));
    const nextLayout: SiteLayoutConfig = {
      ...layout,
      heroBgUrl: trimmedUrl,
      heroBgOpacity: clampedOpacity,
    };

    const estimatedBytes = estimatePayloadBytes(nextLayout);
    if (estimatedBytes > MAX_LAYOUT_DOC_BYTES) {
      onShowToast(
        isAr
          ? 'حجم بيانات التخطيط الإجمالي قريب من الحد الأقصى (1MB). يُنصح باستخدام رابط HTTPS للخلفية بدلاً من الرفع المباشر.'
          : 'Combined layout payload nears Firestore 1MB limit. Use an HTTPS URL instead of embedded data.'
      );
      return;
    }

    setSaving(true);
    try {
      await saveLayout(nextLayout);
      onShowToast(
        isAr
          ? 'تم حفظ خلفية الواجهة الافتتاحية ودرجة التعتيم في السحابة بنجاح.'
          : 'Hero backdrop and atmospheric opacity published live to cloud.'
      );
    } catch {
      onShowToast(
        isAr
          ? 'تعذّر حفظ خلفية الهيرو. تأكد من حجم الصورة أو صلاحيات الإدارة.'
          : 'Failed to save hero backdrop settings to cloud.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetHeroBg = () => {
    setHeroBgUrl('');
    setHeroBgOpacity(0.36);
  };

  const resolvedPreviewSrc = heroBgUrl.trim() ? resolveAssetUrl(heroBgUrl.trim()) : '';

  return (
    <section className="admin-card-group">
      <div className="admin-card-group-head">
        <div>
          <h3>
            {isAr
              ? 'استوديو خلفية القسم الافتتاحي (Hero Atmospheric Backdrop)'
              : 'Hero Atmospheric Backdrop Studio'}
          </h3>
          <p>
            {isAr
              ? 'أضف صورة خلفية احترافية للقسم الافتتاحي مع ضبط درجة التعتيم لضمان وضوح العنوان والأزرار، أو اتركه فارغاً لاستخدام الشبكة الداكنة القياسية.'
              : 'Set a custom Hero background photo with adjustable atmospheric opacity for high text contrast, or leave empty to keep the minimalist darkroom grid.'}
          </p>
        </div>
      </div>

      <div className="admin-hero-bg-studio">
        <div className="admin-hero-bg-preview-col">
          <div
            ref={previewFrameRef}
            className={`admin-hero-bg-preview ${resolvedPreviewSrc ? 'has-photo' : ''}`}
          >
            {resolvedPreviewSrc && (
              <img
                src={resolvedPreviewSrc}
                alt={isAr ? 'معاينة خلفية الهيرو' : 'Hero Backdrop Preview'}
                className="admin-hero-bg-preview-img"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const el = e.currentTarget;
                  if (el.src !== FALLBACK_IMAGE_URL) {
                    el.onerror = null;
                    el.src = FALLBACK_IMAGE_URL;
                  }
                }}
              />
            )}
            <div className="admin-hero-bg-preview-grid" aria-hidden="true"></div>
            <div className="admin-hero-bg-preview-overlay" aria-hidden="true"></div>

            <div className="admin-hero-bg-sample">
              <span className="admin-hero-bg-badge">
                {isAr ? 'مصورة وثائقية وسرد بصري' : 'DOCUMENTARY PHOTOGRAPHER'}
              </span>
              <strong>{isAr ? 'إنعام علي عثمان' : 'ENAAM ALI OSMAN'}</strong>
              <small>
                {resolvedPreviewSrc
                  ? `${isAr ? 'الشفافية' : 'Opacity'}: ${Math.round(heroBgOpacity * 100)}%`
                  : isAr
                  ? 'الشبكة الافتراضية للغرفة المظلمة'
                  : 'Default Studio Darkroom Grid'}
              </small>
            </div>
          </div>
        </div>

        <div className="admin-portrait-controls-col">
          <div className="admin-portrait-upload-row">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleHeroBgUpload}
              className="sr-hidden-file-input"
            />
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              <i className={`fas ${uploading ? 'fa-spinner fa-spin' : 'fa-image'}`} aria-hidden="true"></i>
              <span>
                {uploading
                  ? isAr
                    ? 'جاري ضغط الخلفية...'
                    : 'Optimizing Backdrop...'
                  : isAr
                  ? 'رفع صورة خلفية للهيرو'
                  : 'Upload Hero Photo'}
              </span>
            </button>

            <button
              type="button"
              className="admin-btn-ghost admin-btn-sm"
              onClick={handleResetHeroBg}
            >
              <i className="fas fa-eraser" aria-hidden="true"></i>
              <span>{isAr ? 'إزالة الخلفية (استعادة الشبكة)' : 'Clear Photo (Grid)'}</span>
            </button>
          </div>

          <div className="admin-field">
            <label>
              {isAr
                ? 'أو رابط صورة مباشر للخلفية (HTTPS / مسار محلي)'
                : 'Or Direct Backdrop Image URL (HTTPS / Local Path)'}
            </label>
            <input
              type="text"
              dir="ltr"
              placeholder="https://... or images/hero-backdrop.jpg"
              value={heroBgUrl.startsWith('data:') ? '' : heroBgUrl}
              onChange={(e) => setHeroBgUrl(e.target.value)}
            />
            {heroBgUrl.startsWith('data:') && (
              <small className="admin-field-hint">
                {isAr
                  ? '✓ تم إرفاق صورة خلفية مضغوطة جاهزة للنشر السحابي.'
                  : '✓ Compressed custom backdrop attached and ready to publish.'}
              </small>
            )}
          </div>

          <div className="admin-slider-row">
            <div className="admin-slider-head">
              <label htmlFor="hero-bg-opacity">
                {isAr
                  ? 'شدة ظهور الصورة خلف النص (Opacity — يُنصح بين 25% و 45%)'
                  : 'Backdrop Visibility Opacity (Recommended 25% – 45%)'}
              </label>
              <strong className="admin-tabular">{Math.round(heroBgOpacity * 100)}%</strong>
            </div>
            <input
              id="hero-bg-opacity"
              type="range"
              min={0.1}
              max={0.85}
              step={0.01}
              value={heroBgOpacity}
              onChange={(e) => setHeroBgOpacity(Number(e.target.value))}
            />
          </div>

          <div className="admin-save-bar admin-save-bar--start">
            <button
              type="button"
              className="admin-btn-primary"
              onClick={handleSaveHeroBg}
              disabled={saving}
            >
              <i className={`fas ${saving ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'}`} aria-hidden="true"></i>
              <span>
                {saving
                  ? isAr
                    ? 'جاري حفظ خلفية الهيرو...'
                    : 'Saving Hero Backdrop...'
                  : isAr
                  ? 'حفظ خلفية الهيرو في السحابة'
                  : 'Save Hero Backdrop to Cloud'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
