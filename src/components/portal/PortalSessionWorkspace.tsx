import React, { useMemo } from 'react';
import { Language } from '../../types';
import { ClientSession } from '../../data/clientPortalData';
import { TranslationDictionary } from '../../data/translations';
import { ClientPortalFooter } from '../ClientPortalFooter';
import { PortalProofCard } from './PortalProofCard';
import { computeSessionMetricsSummary } from '../../utils/clientSessionMetrics';

interface PortalSessionWorkspaceProps {
  currentLang: Language;
  t: TranslationDictionary;
  activeSession: ClientSession;
  isCloudSession: boolean;
  isIsolatedMode: boolean;
  selectedCount: number;
  filterMode: 'all' | 'favorites' | 'rated';
  favorites: Record<string, boolean>;
  notes: Record<string, string>;
  ratings: Record<string, number>;
  activeNotePhotoId: string | null;
  noteDraft: string;
  downloadingZip?: boolean;
  onChangeFilterMode: (mode: 'all' | 'favorites' | 'rated') => void;
  onCopyDirectLink: () => void;
  onDownloadAll: () => void;
  onSubmitProofs: () => void;
  onToggleIsolatedMode?: (isolated: boolean) => void;
  onLogout: () => void;
  onOpenLightbox: (photoIndex: number, mode?: 'default' | 'exif' | 'wallart') => void;
  onToggleFavorite: (photoId: string, e?: React.MouseEvent) => void;
  onRatePhoto: (photoId: string, rating: number, e?: React.MouseEvent) => void;
  onOpenNote: (photoId: string, e?: React.MouseEvent) => void;
  onChangeNoteDraft: (val: string) => void;
  onCancelNote: () => void;
  onSaveNote: (photoId: string) => void;
  onDownloadSingle: (photoId: string, url: string, e?: React.MouseEvent) => void;
}

export const PortalSessionWorkspace: React.FC<PortalSessionWorkspaceProps> = ({
  currentLang,
  t,
  activeSession,
  isCloudSession,
  isIsolatedMode,
  selectedCount,
  filterMode,
  favorites,
  notes,
  ratings,
  activeNotePhotoId,
  noteDraft,
  downloadingZip = false,
  onChangeFilterMode,
  onCopyDirectLink,
  onDownloadAll,
  onSubmitProofs,
  onToggleIsolatedMode,
  onLogout,
  onOpenLightbox,
  onToggleFavorite,
  onRatePhoto,
  onOpenNote,
  onChangeNoteDraft,
  onCancelNote,
  onSaveNote,
  onDownloadSingle,
}) => {
  const highRatedCount = activeSession.photos.filter((p) => (ratings[p.id] || 0) >= 4).length;
  const metricsSummary = useMemo(
    () => computeSessionMetricsSummary(activeSession.photos, currentLang),
    [activeSession.photos, currentLang]
  );
  // Show only the file size in the pill because photo count is already displayed beside it
  const displayPackageSize = activeSession.downloadUrl?.trim()
    ? (activeSession.packageSize || metricsSummary.formattedTotal).split('·')[0].trim()
    : metricsSummary.knownByteCount === activeSession.photos.length && metricsSummary.formattedTotal !== '—'
    ? metricsSummary.formattedTotal
    : metricsSummary.packageSizeLabel;
  return (
    <div className="portal-workspace">
      <div className="portal-session-banner">
        <div className="session-info-main">
          <div className="session-status-row">
            <div className="session-status-badge">
              <i className="fas fa-shield-alt"></i>
              <span>
                {currentLang === 'ar' ? activeSession.statusAr : activeSession.statusEn}
              </span>
            </div>
            <div className="session-pin-badge">
              <i className="fas fa-key"></i>
              <span>PIN #{activeSession.pin}</span>
            </div>
            {isCloudSession && (
              <div className="session-pin-badge">
                <i className="fas fa-cloud"></i>
                <span>{currentLang === 'ar' ? 'مزامنة سحابية حية' : 'Live Cloud Sync'}</span>
              </div>
            )}
          </div>

          <h3>
            {currentLang === 'ar' ? activeSession.projectTitleAr : activeSession.projectTitleEn}
          </h3>

          <div className="session-meta-line">
            <span>
              <i className="fas fa-building"></i>
              {currentLang === 'ar' ? activeSession.clientNameAr : activeSession.clientNameEn}
            </span>
            <span>
              <i className="far fa-calendar-alt"></i>
              {activeSession.date}
            </span>
            <span>
              <i className="fas fa-images"></i>
              {activeSession.photos.length} {t.photos_count_suffix}
            </span>
            <span className="package-size-pill">
              <i className="fas fa-database"></i>
              {displayPackageSize}
            </span>
          </div>
        </div>

        <div className="session-actions-top">
          <button
            type="button"
            className="btn btn-primary portal-btn-sm portal-action-primary"
            onClick={onSubmitProofs}
          >
            <i className="fab fa-whatsapp"></i>
            <span>
              {t.portal_export_selection} ({selectedCount})
            </span>
          </button>
          <button
            type="button"
            className="btn btn-outline portal-btn-sm portal-btn-share"
            onClick={onCopyDirectLink}
            title={
              currentLang === 'ar'
                ? 'نسخ الرابط السري المباشر للجلسة'
                : 'Copy direct secret link'
            }
          >
            <i className="fas fa-link"></i>
            <span>{currentLang === 'ar' ? 'مشاركة الرابط' : 'Share Link'}</span>
          </button>
          <button
            type="button"
            className="btn btn-outline portal-btn-sm"
            onClick={onDownloadAll}
            disabled={downloadingZip}
            title={
              currentLang === 'ar'
                ? 'تحميل كافة صور الجلسة في ملف ZIP'
                : 'Download session archive (ZIP)'
            }
          >
            <i className={`fas ${downloadingZip ? 'fa-spinner fa-spin' : 'fa-cloud-download-alt'}`}></i>
            <span>
              {downloadingZip
                ? currentLang === 'ar'
                  ? 'جاري التجهيز...'
                  : 'Preparing...'
                : t.portal_download_all}
            </span>
          </button>
          {onToggleIsolatedMode && (
            <button
              type="button"
              className="btn btn-outline portal-btn-toggle-isolate"
              onClick={() => onToggleIsolatedMode(!isIsolatedMode)}
              title={isIsolatedMode ? t.portal_switch_public : t.portal_switch_isolated}
            >
              <i className={`fas ${isIsolatedMode ? 'fa-globe' : 'fa-expand-alt'}`}></i>
              <span>
                {isIsolatedMode ? t.portal_switch_public : t.portal_switch_isolated}
              </span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline portal-btn-logout"
            onClick={onLogout}
            title={t.portal_lock_and_exit}
          >
            <i className="fas fa-sign-out-alt"></i>
            <span>{t.portal_lock_and_exit}</span>
          </button>
        </div>
      </div>

      <div className="portal-toolbar">
        <div className="toolbar-left portal-filter-capsule" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'all'}
            className={`toolbar-tab ${filterMode === 'all' ? 'active' : ''}`}
            onClick={() => onChangeFilterMode('all')}
          >
            <i className="fas fa-th"></i>
            <span>
              {t.portal_all_photos} ({activeSession.photos.length})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'favorites'}
            className={`toolbar-tab ${filterMode === 'favorites' ? 'active' : ''}`}
            onClick={() => onChangeFilterMode('favorites')}
          >
            <i className="fas fa-heart"></i>
            <span>
              {t.portal_favorites_only} ({selectedCount})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'rated'}
            className={`toolbar-tab ${filterMode === 'rated' ? 'active' : ''}`}
            onClick={() => onChangeFilterMode('rated')}
          >
            <i className="fas fa-star"></i>
            <span>
              {currentLang === 'ar'
                ? `4★+ (${highRatedCount})`
                : `4★+ Picks (${highRatedCount})`}
            </span>
          </button>
        </div>

        <div className="toolbar-right">
          <span className="selected-status">
            {t.portal_favorites_count} <strong>{selectedCount}</strong> /{' '}
            {activeSession.photos.length}
          </span>
        </div>
      </div>

      {(() => {
        const visiblePhotos = activeSession.photos
          .map((photo, originalIndex) => ({ photo, originalIndex }))
          .filter(({ photo }) => {
            if (filterMode === 'favorites') return Boolean(favorites[photo.id]);
            if (filterMode === 'rated') return (ratings[photo.id] || 0) >= 4;
            return true;
          });

        if (visiblePhotos.length === 0) {
          const isFavEmpty = filterMode === 'favorites';
          const isRatedEmpty = filterMode === 'rated';
          return (
            <div className="portal-empty-state" role="status">
              <div className="portal-empty-icon">
                <i
                  className={`fas ${
                    isFavEmpty
                      ? 'fa-heart-broken'
                      : isRatedEmpty
                      ? 'fa-star-half-alt'
                      : 'fa-images'
                  }`}
                ></i>
              </div>
              <h4>
                {isFavEmpty
                  ? currentLang === 'ar'
                    ? 'لم يتم تحديد صور مفضلة بعد'
                    : 'No Favorites Selected Yet'
                  : isRatedEmpty
                  ? currentLang === 'ar'
                    ? 'لا توجد صور بتقييم 4 نجوم فأكثر بعد'
                    : 'No 4★+ Rated Proofs Yet'
                  : currentLang === 'ar'
                  ? 'لا توجد صور مرفوعة في هذه الجلسة بعد'
                  : 'No Photos Uploaded in This Session Yet'}
              </h4>
              <p>
                {isFavEmpty
                  ? currentLang === 'ar'
                    ? 'اضغط على أيقونة القلب فوق أي صورة لاختيارها ضمن قائمة الاعتماد النهائي.'
                    : 'Click the heart badge on any proof to shortlist it for final delivery.'
                  : isRatedEmpty
                  ? currentLang === 'ar'
                    ? 'استخدم شريط النجوم أسفل كل صورة لترتيب أولويات المعالجة والتعديل.'
                    : 'Use the star rating strip on any proof card to prioritize retouching picks.'
                  : currentLang === 'ar'
                  ? 'يرجى التواصل مع الاستوديو لإتمام رفع المسلمات البصرية.'
                  : 'Please contact the studio to confirm gallery delivery upload.'}
              </p>
              {(isFavEmpty || isRatedEmpty) && activeSession.photos.length > 0 && (
                <button
                  type="button"
                  className="btn btn-outline portal-empty-btn"
                  onClick={() => onChangeFilterMode('all')}
                >
                  <i className="fas fa-th"></i>
                  <span>
                    {t.portal_all_photos} ({activeSession.photos.length})
                  </span>
                </button>
              )}
            </div>
          );
        }

        return (
          <div className="portal-proofing-grid">
            {visiblePhotos.map(({ photo, originalIndex }) => (
              <PortalProofCard
                key={photo.id}
                currentLang={currentLang}
                photo={photo}
                photoIndex={originalIndex}
                isFav={!!favorites[photo.id]}
                rating={ratings[photo.id] || 0}
                savedNote={notes[photo.id]}
                isNoteComposerOpen={activeNotePhotoId === photo.id}
                noteDraft={noteDraft}
                onOpenLightbox={onOpenLightbox}
                onToggleFavorite={onToggleFavorite}
                onRatePhoto={onRatePhoto}
                onOpenNote={onOpenNote}
                onChangeNoteDraft={onChangeNoteDraft}
                onCancelNote={onCancelNote}
                onSaveNote={onSaveNote}
                onDownloadSingle={onDownloadSingle}
              />
            ))}
          </div>
        );
      })()}

      <ClientPortalFooter currentLang={currentLang} activeSession={activeSession} />
    </div>
  );
};
