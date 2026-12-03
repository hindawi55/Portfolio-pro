import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Language } from '../../types';
import { ClientProofPhoto, ClientSession } from '../../data/clientPortalData';
import { getPhotoUrl } from '../../data/portfolioData';
import { useSiteCMS } from '../../context/SiteCMSContext';
import { copyTextSafely, safeRun } from '../../utils/errorDiagnostics';
import {
  estimatePayloadBytes,
  extractJpegExif,
  MAX_SAFE_DOC_BYTES,
  optimizePhotoForBudget,
} from '../../utils/mediaExif';
import {
  computeSessionMetricsSummary,
  estimateDataUrlBytes,
  formatByteSize,
  formatResolutionLabel,
  hydrateMissingPhotoMetrics,
  parseResolutionLabel,
  parseSizeLabelToBytes,
  probePhotoUrlMetrics,
} from '../../utils/clientSessionMetrics';

interface AdminClientSessionEditorProps {
  currentLang: Language;
  editing: ClientSession;
  saving: boolean;
  onChange: (next: ClientSession) => void;
  onCancel: () => void;
  onSave: (e: React.FormEvent) => void;
  onShowToast: (message: string) => void;
}

const STATUS_PRESETS = [
  {
    id: 'proofing',
    ar: 'جاهز للاختيار والاعتماد النهائي',
    en: 'Ready for Review & Proofing',
  },
  {
    id: 'retouching',
    ar: 'قيد المعالجة اللونية والريتاتش النهائي',
    en: 'In Color Grading & Retouching',
  },
  {
    id: 'delivered',
    ar: 'تم التسليم النهائي بدقة كاملة (Masters)',
    en: 'Final High-Res Masters Delivered',
  },
];

const addDaysIso = (days: number): string => {
  const dt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
};

export const AdminClientSessionEditor: React.FC<AdminClientSessionEditorProps> = ({
  currentLang,
  editing,
  saving,
  onChange,
  onCancel,
  onSave,
  onShowToast,
}) => {
  const isAr = currentLang === 'ar';
  const { portfolioSeries, layout } = useSiteCMS();
  const [uploading, setUploading] = useState(false);
  const [probingMetrics, setProbingMetrics] = useState(false);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [showPortfolioPicker, setShowPortfolioPicker] = useState(false);
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>(
    portfolioSeries[0]?.id || ''
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editingRef = useRef<ClientSession>(editing);
  editingRef.current = editing;
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const usedBytes = useMemo(() => estimatePayloadBytes(editing), [editing]);
  const usedKb = Math.round(usedBytes / 1024);
  const maxKb = Math.round(MAX_SAFE_DOC_BYTES / 1024);
  const budgetRatio = Math.min(100, Math.round((usedBytes / MAX_SAFE_DOC_BYTES) * 100));
  const isOverBudget = usedBytes > MAX_SAFE_DOC_BYTES;

  const metricsSummary = useMemo(
    () => computeSessionMetricsSummary(editing.photos, currentLang),
    [editing.photos, currentLang]
  );

  const activeImportSeries = useMemo(
    () => portfolioSeries.find((s) => s.id === selectedSeriesId) || portfolioSeries[0],
    [portfolioSeries, selectedSeriesId]
  );

  const getNextFrameNum = (photos: ClientProofPhoto[]): number => {
    let maxNum = photos.length;
    for (const p of photos) {
      const m = p.id.match(/(\d+)$/);
      if (m) {
        maxNum = Math.max(maxNum, Number(m[1]));
      }
    }
    return maxNum + 1;
  };

  const applyPhotosAndPackageSize = (
    base: ClientSession,
    nextPhotos: ClientProofPhoto[]
  ): ClientSession => {
    const summary = computeSessionMetricsSummary(nextPhotos, currentLang);
    const shouldSyncPackageLabel = !base.downloadUrl?.trim();
    return {
      ...base,
      photos: nextPhotos,
      totalPhotos: nextPhotos.length,
      packageSize: shouldSyncPackageLabel ? summary.packageSizeLabel : base.packageSize,
    };
  };

  const handleGeneratePin = () => {
    const nextPin = String(Math.floor(100000 + Math.random() * 900000));
    onChange({ ...editing, pin: nextPin });
    onShowToast(
      isAr ? `تم توليد رمز جلسة عشوائي جديد: #${nextPin}` : `Generated new PIN: #${nextPin}`
    );
  };

  const handleCopyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#portal?pin=${editing.pin}`;
    const ok = await copyTextSafely('AdminClientSessionEditor', url);
    onShowToast(
      ok
        ? isAr
          ? `تم نسخ الرابط المباشر للجلسة (#${editing.pin})`
          : `Copied direct portal link for PIN #${editing.pin}`
        : url
    );
  };

  const handleSendWhatsAppInvite = () => {
    const url = `${window.location.origin}${window.location.pathname}#portal?pin=${editing.pin}`;
    const studioName = isAr ? layout.brandNameAr : layout.brandNameEn;
    const msg = isAr
      ? `مرحباً ${editing.clientNameAr}،\nيسعدنا مشاركة معرض الاعتماد الخاص بمشروع: *${editing.projectTitleAr}*\n\n🔗 الرابط المباشر: ${url}\n🔑 رمز الدخول السري (PIN): *${editing.pin}*\n📅 صلاحية المعرض حتى: ${editing.expiryDate}\n\nمع تحيات ${studioName}`
      : `Hello ${editing.clientNameEn},\nYour private proofing gallery for *${editing.projectTitleEn}* is ready:\n\n🔗 Direct Link: ${url}\n🔑 Access PIN: *${editing.pin}*\n📅 Available until: ${editing.expiryDate}\n\nBest regards,\n${studioName}`;

    safeRun(
      'AdminClientSessionEditor',
      'shareSessionWhatsApp',
      () => {
        const link = document.createElement('a');
        link.href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      },
      undefined,
      'warning'
    );
  };

  const handleUploadProofPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      let draft = { ...editing, photos: [...editing.photos] };
      let added = 0;

      for (const file of files) {
        const currentBytes = estimatePayloadBytes(draft);
        const remainingBytes = MAX_SAFE_DOC_BYTES - currentBytes;
        if (remainingBytes < 35 * 1024) {
          onShowToast(
            isAr
              ? `تم بلوغ الحد الآمن للمستند السحابي (${maxKb} KB). أضف المزيد عبر روابط CDN المباشرة.`
              : `Cloud doc capacity reached (${maxKb} KB). Attach CDN URLs for unlimited extra proofs.`
          );
          break;
        }

        const perPhotoCapKb = Math.max(55, Math.min(115, Math.floor((remainingBytes * 0.72) / 1024)));
        const [exif, optimized] = await Promise.all([
          extractJpegExif(file),
          optimizePhotoForBudget(file, perPhotoCapKb),
        ]);

        const nextIdx = getNextFrameNum(draft.photos);
        const exactBytes = estimateDataUrlBytes(optimized.dataUrl) ?? optimized.sizeKb * 1024;
        const newPhoto: ClientProofPhoto = {
          id: `PRF-${draft.pin}-${String(nextIdx).padStart(3, '0')}`,
          file: optimized.dataUrl,
          folder: '/images/series-01',
          titleAr: file.name.replace(/\.[^.]+$/, ''),
          titleEn: file.name.replace(/\.[^.]+$/, ''),
          resolution: formatResolutionLabel(optimized.width, optimized.height),
          filesize: formatByteSize(exactBytes),
          byteSize: exactBytes,
          width: optimized.width,
          height: optimized.height,
          camera: exif.camera || '',
          lens: exif.lens || '',
          settings: exif.settings || '',
          locationAr: '',
          locationEn: '',
        };

        const candidate = applyPhotosAndPackageSize(draft, [...draft.photos, newPhoto]);
        if (estimatePayloadBytes(candidate) > MAX_SAFE_DOC_BYTES) {
          onShowToast(
            isAr
              ? 'تم التوقف عند الحد الآمن للسحابة — أكمل الباقي بروابط CDN.'
              : 'Stopped at safe cloud limit — add remaining frames via CDN URL.'
          );
          break;
        }
        draft = candidate;
        added++;
      }

      if (added > 0) {
        onChange(draft);
        onShowToast(
          isAr
            ? `تمت إضافة ${added} صورة بحجمها الفعلي (${computeSessionMetricsSummary(draft.photos, currentLang).formattedTotal})!`
            : `Added ${added} photo(s) with exact measured sizes (${computeSessionMetricsSummary(draft.photos, currentLang).formattedTotal})!`
        );
      }
    } catch {
      onShowToast(isAr ? 'تعذّرت معالجة الصورة.' : 'Failed to process proof photo.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploading(false);
    }
  };

  const probeAndMergePhotoIds = async (targets: Array<{ id: string; url: string }>) => {
    if (!targets.length) return;
    setProbingMetrics(true);
    try {
      const results = await Promise.all(
        targets.map(async (item) => ({
          id: item.id,
          metrics: await probePhotoUrlMetrics(item.url),
        }))
      );
      if (!mountedRef.current) return;
      const metricsMap = new Map(results.map((r) => [r.id, r.metrics]));
      const latest = editingRef.current;
      const updatedPhotos = latest.photos.map((photo) => {
        const m = metricsMap.get(photo.id);
        if (!m) return photo;
        const w = m.width || photo.width;
        const h = m.height || photo.height;
        const b = m.byteSize || photo.byteSize;
        return {
          ...photo,
          ...(w && h ? { width: w, height: h, resolution: formatResolutionLabel(w, h) } : {}),
          ...(b
            ? { byteSize: b, filesize: formatByteSize(b) }
            : photo.filesize === (isAr ? 'فحص الحجم...' : 'Measuring...')
            ? { filesize: isAr ? 'رابط خارجي' : 'External URL' }
            : {}),
        };
      });
      onChange(applyPhotosAndPackageSize(latest, updatedPhotos));
    } finally {
      if (mountedRef.current) setProbingMetrics(false);
    }
  };

  const handleAddProofUrl = () => {
    const urls = newPhotoUrl
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter((u) => u.length > 0);
    if (!urls.length) return;

    const baseNum = getNextFrameNum(editing.photos);
    const added: ClientProofPhoto[] = urls.map((url, offset) => {
      const nextIdx = baseNum + offset;
      return {
        id: `PRF-${editing.pin}-${String(nextIdx).padStart(3, '0')}`,
        file: url,
        folder: '/images/series-01',
        titleAr: `صورة رقم ${nextIdx}`,
        titleEn: `Proof Frame #${nextIdx}`,
        resolution: isAr ? 'جاري الفحص...' : 'Checking...',
        filesize: isAr ? 'فحص الحجم...' : 'Measuring...',
        camera: '',
        lens: '',
        settings: '',
        locationAr: '',
        locationEn: '',
      };
    });

    const nextPhotos = [...editing.photos, ...added].slice(0, 100);
    onChange(applyPhotosAndPackageSize(editing, nextPhotos));
    setNewPhotoUrl('');
    void probeAndMergePhotoIds(added.map((item) => ({ id: item.id, url: item.file })));
  };

  const handleImportPortfolioFrame = (
    seriesFolder: string,
    photo: {
      file: string;
      captionAr: string;
      captionEn: string;
      camera?: string;
      lens?: string;
      settings?: string;
      locationAr?: string;
      locationEn?: string;
    }
  ) => {
    const nextIdx = getNextFrameNum(editing.photos);
    const imported: ClientProofPhoto = {
      id: `PRF-${editing.pin}-${String(nextIdx).padStart(3, '0')}`,
      file: photo.file,
      folder: seriesFolder,
      titleAr: photo.captionAr || `لقطة #${nextIdx}`,
      titleEn: photo.captionEn || `Frame #${nextIdx}`,
      resolution: isAr ? 'جاري الفحص...' : 'Checking...',
      filesize: isAr ? 'فحص الحجم...' : 'Measuring...',
      camera: photo.camera || '',
      lens: photo.lens || '',
      settings: photo.settings || '',
      locationAr: photo.locationAr || '',
      locationEn: photo.locationEn || '',
    };
    const nextPhotos = [...editing.photos, imported].slice(0, 100);
    onChange(applyPhotosAndPackageSize(editing, nextPhotos));
    onShowToast(
      isAr ? `تم استيراد اللقطة ${imported.id} وحساب حجمها.` : `Imported ${imported.id} & measuring size.`
    );
    void probeAndMergePhotoIds([{ id: imported.id, url: getPhotoUrl(seriesFolder, photo.file) }]);
  };

  const handleRecalculateAllMetrics = async () => {
    if (!editing.photos.length) return;
    setProbingMetrics(true);
    try {
      const stripped = editing.photos.map((p) => ({
        ...p,
        byteSize: undefined,
        width: undefined,
        height: undefined,
      }));
      const { photos: measured } = await hydrateMissingPhotoMetrics(stripped);
      if (!mountedRef.current) return;
      const latest = editingRef.current;
      const measuredMap = new Map(measured.map((m) => [m.id, m]));
      const merged = latest.photos.map((curr) => {
        const hit = measuredMap.get(curr.id);
        if (!hit) return curr;
        return {
          ...curr,
          width: hit.width,
          height: hit.height,
          byteSize: hit.byteSize,
          resolution: hit.width && hit.height ? hit.resolution : curr.resolution,
          filesize: hit.byteSize ? hit.filesize : curr.filesize,
        };
      });
      const summary = computeSessionMetricsSummary(merged, currentLang);
      onChange({
        ...latest,
        photos: merged,
        totalPhotos: merged.length,
        packageSize: summary.packageSizeLabel,
      });
      onShowToast(
        isAr
          ? `تم تحديث القياسات الفعلية: ${summary.packageSizeLabel}`
          : `Recalculated exact sizes: ${summary.packageSizeLabel}`
      );
    } finally {
      if (mountedRef.current) setProbingMetrics(false);
    }
  };

  const movePhoto = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= editing.photos.length) return;
    const next = [...editing.photos];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange({ ...editing, photos: next });
  };

  const updatePhoto = (idx: number, patch: Partial<ClientProofPhoto>) => {
    const next = editing.photos.map((p, i) => (i === idx ? { ...p, ...patch } : p));
    if (Object.prototype.hasOwnProperty.call(patch, 'filesize')) {
      onChange(applyPhotosAndPackageSize(editing, next));
      return;
    }
    onChange({ ...editing, photos: next });
  };

  return (
    <form onSubmit={onSave} className="admin-panel-stack">
      <div className="admin-editor-topbar">
        <button type="button" className="admin-btn-ghost admin-btn-sm" onClick={onCancel}>
          <i className={`fas ${isAr ? 'fa-arrow-right' : 'fa-arrow-left'}`}></i>
          <span>{isAr ? 'العودة لقائمة الجلسات' : 'Back to Sessions'}</span>
        </button>

        <div className="admin-inline-actions">
          <strong className="admin-tabular">PIN #{editing.pin}</strong>
          <button
            type="button"
            className="admin-btn-ghost admin-btn-sm"
            onClick={() => void handleCopyLink()}
          >
            <i className="fas fa-link"></i>
            <span>{isAr ? 'نسخ الرابط' : 'Copy Link'}</span>
          </button>
          <button
            type="button"
            className="admin-btn-secondary admin-btn-sm"
            onClick={handleSendWhatsAppInvite}
          >
            <i className="fab fa-whatsapp"></i>
            <span>{isAr ? 'إرسال للعميل' : 'WhatsApp'}</span>
          </button>
        </div>
      </div>

      <section className="admin-card-group">
        <div className="admin-form-grid">
          <div className="admin-field">
            <label>{isAr ? 'رمز المرور السري (PIN — 3 إلى 32 حرف/رقم) *' : 'Access PIN *'}</label>
            <div className="admin-input-with-action">
              <input
                type="text"
                dir="ltr"
                required
                minLength={3}
                maxLength={32}
                value={editing.pin}
                onChange={(e) =>
                  onChange({
                    ...editing,
                    pin: e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''),
                  })
                }
              />
              <button
                type="button"
                className="admin-btn-ghost admin-btn-sm"
                onClick={handleGeneratePin}
                title={isAr ? 'توليد رمز PIN عشوائي' : 'Generate random PIN'}
              >
                <i className="fas fa-dice"></i>
                <span>{isAr ? 'توليد' : 'Auto'}</span>
              </button>
            </div>
          </div>

          <div className="admin-field">
            <label>{isAr ? 'تاريخ الصلاحية (YYYY-MM-DD)' : 'Expiry Date (YYYY-MM-DD)'}</label>
            <div className="admin-input-with-action">
              <input
                type="text"
                dir="ltr"
                value={editing.expiryDate}
                onChange={(e) => onChange({ ...editing, expiryDate: e.target.value })}
              />
              <div className="admin-preset-row">
                {[
                  { label: '+30d', days: 30 },
                  { label: '+90d', days: 90 },
                  { label: '+1y', days: 365 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className="admin-preset-chip"
                    onClick={() => onChange({ ...editing, expiryDate: addDaysIso(preset.days) })}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="admin-field">
            <label>{isAr ? 'اسم العميل / المنظمة (عربي) *' : 'Client Name (AR) *'}</label>
            <input
              type="text"
              required
              value={editing.clientNameAr}
              onChange={(e) => onChange({ ...editing, clientNameAr: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label>{isAr ? 'اسم العميل / المنظمة (إنجليزي) *' : 'Client Name (EN) *'}</label>
            <input
              type="text"
              dir="ltr"
              required
              value={editing.clientNameEn}
              onChange={(e) => onChange({ ...editing, clientNameEn: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label>{isAr ? 'عنوان المشروع (عربي) *' : 'Project Title (AR) *'}</label>
            <input
              type="text"
              required
              value={editing.projectTitleAr}
              onChange={(e) => onChange({ ...editing, projectTitleAr: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label>{isAr ? 'عنوان المشروع (إنجليزي) *' : 'Project Title (EN) *'}</label>
            <input
              type="text"
              dir="ltr"
              required
              value={editing.projectTitleEn}
              onChange={(e) => onChange({ ...editing, projectTitleEn: e.target.value })}
            />
          </div>

          <div className="admin-field">
            <label>{isAr ? 'حالة الجلسة (قالب سريع)' : 'Session Status Preset'}</label>
            <select
              value={
                STATUS_PRESETS.find((p) => p.en === editing.statusEn)?.id || 'custom'
              }
              onChange={(e) => {
                const found = STATUS_PRESETS.find((p) => p.id === e.target.value);
                if (found) {
                  onChange({ ...editing, statusAr: found.ar, statusEn: found.en });
                }
              }}
            >
              {STATUS_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {isAr ? p.ar : p.en}
                </option>
              ))}
              <option value="custom">{isAr ? 'مخصص أدناه' : 'Custom below'}</option>
            </select>
          </div>
          <div className="admin-field">
            <label>{isAr ? 'تاريخ الجلسة' : 'Session Date'}</label>
            <input
              type="text"
              dir="ltr"
              value={editing.date}
              onChange={(e) => onChange({ ...editing, date: e.target.value })}
            />
          </div>

          <div className="admin-field">
            <label>{isAr ? 'نص الحالة (عربي)' : 'Status Text (AR)'}</label>
            <input
              type="text"
              value={editing.statusAr}
              onChange={(e) => onChange({ ...editing, statusAr: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label>{isAr ? 'نص الحالة (إنجليزي)' : 'Status Text (EN)'}</label>
            <input
              type="text"
              dir="ltr"
              value={editing.statusEn}
              onChange={(e) => onChange({ ...editing, statusEn: e.target.value })}
            />
          </div>

          <div className="admin-field">
            <label>
              {isAr ? 'إجمالي حجم الحزمة المحسوب' : 'Total Package Size'} ({metricsSummary.formattedTotal})
            </label>
            <div className="admin-input-with-action">
              <input
                type="text"
                dir="ltr"
                value={editing.packageSize}
                onChange={(e) => onChange({ ...editing, packageSize: e.target.value })}
              />
              <button
                type="button"
                className="admin-btn-ghost admin-btn-sm"
                onClick={() => void handleRecalculateAllMetrics()}
                disabled={probingMetrics || editing.photos.length === 0}
                title={
                  isAr
                    ? 'إعادة فحص أبعاد وأحجام جميع الصور وحساب الإجمالي الحقيقي'
                    : 'Probe all frame dimensions & byte sizes and recalculate total'
                }
              >
                <i className={`fas ${probingMetrics ? 'fa-spinner fa-spin' : 'fa-calculator'}`}></i>
                <span>{isAr ? 'حساب تلقائي' : 'Auto Calc'}</span>
              </button>
            </div>
          </div>
          <div className="admin-field">
            <label>{isAr ? 'رابط تحميل الأرشيف الكامل (اختياري ZIP/Drive)' : 'Master Archive Download URL'}</label>
            <input
              type="url"
              dir="ltr"
              placeholder="https://drive.google.com/..."
              value={editing.downloadUrl || ''}
              onChange={(e) => onChange({ ...editing, downloadUrl: e.target.value })}
            />
          </div>
        </div>
      </section>

      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? `صور جلسة الاعتماد (${editing.photos.length}/100)`
                : `Session Proofing Photos (${editing.photos.length}/100)`}
            </h3>
            <p>
              {isAr
                ? 'ارفع صوراً من جهازك، أو استورد من سلاسل المعرض الحالية، أو أضف روابط CDN عالية الجودة.'
                : 'Upload from device, import frames directly from portfolio series, or attach CDN URLs.'}
            </p>
          </div>
          <span className={`admin-status-badge ${isOverBudget ? 'status-archived' : 'status-booked'} admin-tabular`}>
            {usedKb} / {maxKb} KB ({budgetRatio}%)
          </span>
        </div>

        <div className="admin-upload-bar">
          <button
            type="button"
            className="admin-btn-secondary"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            <i className={`fas ${uploading ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'}`}></i>
            <span>{isAr ? 'رفع صور إثبات' : 'Upload Proof Photos'}</span>
          </button>

          <button
            type="button"
            className={`admin-btn-ghost ${showPortfolioPicker ? 'is-active' : ''}`}
            onClick={() => setShowPortfolioPicker((prev) => !prev)}
          >
            <i className="fas fa-photo-video"></i>
            <span>{isAr ? 'استيراد من المعرض' : 'Import from Portfolio'}</span>
          </button>

          <div className="admin-url-adder">
            <input
              type="url"
              dir="ltr"
              placeholder="https://cdn.example.com/proof-01.jpg"
              value={newPhotoUrl}
              onChange={(e) => setNewPhotoUrl(e.target.value)}
            />
            <button
              type="button"
              className="admin-btn-ghost"
              onClick={handleAddProofUrl}
              disabled={!newPhotoUrl.trim()}
            >
              <i className="fas fa-plus"></i>
              <span>{isAr ? 'إضافة رابط' : 'Add URL'}</span>
            </button>
          </div>
        </div>

        {showPortfolioPicker && portfolioSeries.length > 0 && (
          <div className="admin-import-drawer">
            <div className="admin-card-group-head">
              <strong>
                {isAr
                  ? 'اختر سلسلة لاستيراد لقطاتها مباشرة للجلسة:'
                  : 'Select a portfolio series to copy frames into this session:'}
              </strong>
              <select
                value={activeImportSeries?.id || ''}
                onChange={(e) => setSelectedSeriesId(e.target.value)}
              >
                {portfolioSeries.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.number} · {isAr ? s.titleAr : s.titleEn} ({s.photos.length})
                  </option>
                ))}
              </select>
            </div>

            {activeImportSeries && (
              <div className="admin-import-grid">
                {activeImportSeries.photos.map((p, i) => (
                  <button
                    key={p.file + i}
                    type="button"
                    className="admin-import-thumb-btn"
                    onClick={() => handleImportPortfolioFrame(activeImportSeries.folder, p)}
                    title={isAr ? `استيراد: ${p.captionAr}` : `Import: ${p.captionEn}`}
                  >
                    <img
                      src={getPhotoUrl(activeImportSeries.folder, p.file)}
                      alt={p.captionEn}
                      loading="lazy"
                    />
                    <span className="admin-import-overlay">
                      <i className="fas fa-plus-circle"></i>
                      <span>{isAr ? 'إضافة' : 'Add'}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={handleUploadProofPhotos}
          className="sr-hidden-file-input"
        />

        <div className="admin-photo-editor-list">
          {editing.photos.map((photo, idx) => (
            <div key={photo.id + idx} className="admin-photo-editor-card">
              <div className="admin-photo-thumb-col">
                <img
                  src={getPhotoUrl(photo.folder, photo.file)}
                  alt={photo.titleEn}
                  className="admin-photo-thumb"
                />
                <div className="admin-inline-actions">
                  <button
                    type="button"
                    className="admin-icon-btn"
                    disabled={idx === 0}
                    onClick={() => movePhoto(idx, -1)}
                    aria-label={isAr ? 'تقديم' : 'Move up'}
                  >
                    <i className="fas fa-arrow-up"></i>
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    disabled={idx === editing.photos.length - 1}
                    onClick={() => movePhoto(idx, 1)}
                    aria-label={isAr ? 'تأخير' : 'Move down'}
                  >
                    <i className="fas fa-arrow-down"></i>
                  </button>
                </div>
              </div>

              <div className="admin-photo-fields">
                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>{isAr ? 'رمز الصورة (ID)' : 'Frame ID'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={photo.id}
                      onChange={(e) =>
                        updatePhoto(idx, {
                          id: e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''),
                        })
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الدقة / الحجم الفعلي' : 'Resolution & File Size'}</label>
                    <div className="admin-input-split">
                      <input
                        type="text"
                        dir="ltr"
                        placeholder="1280 × 853 (1.1 MP)"
                        value={photo.resolution}
                        onChange={(e) => {
                          const val = e.target.value;
                          const parsedDims = parseResolutionLabel(val);
                          updatePhoto(idx, {
                            resolution: val,
                            width: parsedDims?.width,
                            height: parsedDims?.height,
                          });
                        }}
                      />
                      <input
                        type="text"
                        dir="ltr"
                        placeholder="135 KB"
                        value={photo.filesize}
                        onChange={(e) => {
                          const val = e.target.value;
                          const parsedBytes = parseSizeLabelToBytes(val);
                          updatePhoto(idx, {
                            filesize: val,
                            byteSize: parsedBytes ?? undefined,
                          });
                        }}
                      />
                    </div>
                  </div>
                  <div className="admin-field">
                    <label>
                      {isAr ? 'رابط الملف الأصلي بدقة كاملة (اختياري)' : 'Original Master URL (Optional)'}
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      placeholder="https://drive.google.com/... or CDN full-res"
                      value={photo.masterUrl || ''}
                      onChange={(e) => updatePhoto(idx, { masterUrl: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'العنوان (عربي)' : 'Title (AR)'}</label>
                    <input
                      type="text"
                      value={photo.titleAr}
                      onChange={(e) => updatePhoto(idx, { titleAr: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'العنوان (إنجليزي)' : 'Title (EN)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={photo.titleEn}
                      onChange={(e) => updatePhoto(idx, { titleEn: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الكاميرا والعدسة (EXIF)' : 'Camera & Lens'}</label>
                    <div className="admin-input-split">
                      <input
                        type="text"
                        dir="ltr"
                        placeholder={isAr ? 'الكاميرا (اختياري)' : 'Camera model (optional)'}
                        value={photo.camera || ''}
                        onChange={(e) => updatePhoto(idx, { camera: e.target.value })}
                      />
                      <input
                        type="text"
                        dir="ltr"
                        placeholder={isAr ? 'العدسة (اختياري)' : 'Lens (optional)'}
                        value={photo.lens || ''}
                        onChange={(e) => updatePhoto(idx, { lens: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'إعدادات التعريض (Settings)' : 'Exposure Settings'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="1/800s · f/2.2 · ISO 160"
                      value={photo.settings || ''}
                      onChange={(e) => updatePhoto(idx, { settings: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الموقع (عربي)' : 'Location (AR)'}</label>
                    <input
                      type="text"
                      value={photo.locationAr || ''}
                      onChange={(e) => updatePhoto(idx, { locationAr: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label>{isAr ? 'الموقع (إنجليزي)' : 'Location (EN)'}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={photo.locationEn || ''}
                      onChange={(e) => updatePhoto(idx, { locationEn: e.target.value })}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="admin-btn-danger admin-btn-sm"
                  onClick={() =>
                    onChange(
                      applyPhotosAndPackageSize(
                        editing,
                        editing.photos.filter((_, i) => i !== idx)
                      )
                    )
                  }
                >
                  <i className="fas fa-trash-alt"></i>
                  <span>{isAr ? 'حذف الصورة' : 'Remove'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="admin-save-bar">
        <button type="submit" className="admin-btn-primary" disabled={saving || isOverBudget}>
          <i className={`fas ${saving ? 'fa-spinner fa-spin' : 'fa-save'}`}></i>
          <span>{isAr ? 'حفظ ونشر جلسة العميل سحابياً' : 'Publish Client Session'}</span>
        </button>
      </div>
    </form>
  );
};
