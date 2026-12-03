import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Language } from '../../types';
import { ClientSession, sampleClientSessions } from '../../data/clientPortalData';
import { getPhotoUrl } from '../../data/portfolioData';
import { ProofFeedbackRecord } from '../../types/cms';
import {
  deleteClientSession,
  fetchProofFeedback,
  listClientSessions,
  saveClientSession,
} from '../../services/cmsService';
import { copyTextSafely } from '../../utils/errorDiagnostics';
import { AdminClientSessionEditor } from './AdminClientSessionEditor';

interface AdminClientsPanelProps {
  currentLang: Language;
  onShowToast: (message: string) => void;
  onOpenClientSession?: (pin: string) => void;
  draftSessionFromBooking?: ClientSession | null;
  onClearBookingDraft?: () => void;
}

const isSessionExpired = (expiryDate: string | undefined): boolean => {
  if (!expiryDate) return false;
  const trimmed = expiryDate.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const ms = Date.parse(`${trimmed}T23:59:59`);
  return !Number.isNaN(ms) && Date.now() > ms;
};

export const AdminClientsPanel: React.FC<AdminClientsPanelProps> = ({
  currentLang,
  onShowToast,
  onOpenClientSession,
  draftSessionFromBooking = null,
  onClearBookingDraft,
}) => {
  const [sessions, setSessions] = useState<ClientSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ClientSession | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expired'>('all');
  const [inspectingPin, setInspectingPin] = useState<string | null>(null);
  const [feedbackFilter, setFeedbackFilter] = useState<'all' | 'favorites' | 'rated' | 'notes'>('all');
  const [feedbackRows, setFeedbackRows] = useState<ProofFeedbackRecord[]>([]);
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [saving, setSaving] = useState(false);

  const isAr = currentLang === 'ar';

  useEffect(() => {
    if (draftSessionFromBooking) {
      setEditing(draftSessionFromBooking);
      onClearBookingDraft?.();
    }
  }, [draftSessionFromBooking, onClearBookingDraft]);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listClientSessions();
      setSessions(list);
    } catch {
      onShowToast(
        isAr ? 'تعذّر تحميل جلسات العملاء السحابية.' : 'Failed to load cloud client sessions.'
      );
    } finally {
      setLoading(false);
    }
  }, [isAr, onShowToast]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const kpiStats = useMemo(() => {
    const expiredCount = sessions.filter((s) => isSessionExpired(s.expiryDate)).length;
    const totalFrames = sessions.reduce((sum, s) => sum + s.photos.length, 0);
    return {
      total: sessions.length,
      active: sessions.length - expiredCount,
      expired: expiredCount,
      frames: totalFrames,
    };
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      const expired = isSessionExpired(s.expiryDate);
      if (statusFilter === 'active' && expired) return false;
      if (statusFilter === 'expired' && !expired) return false;
      if (!q) return true;
      return (
        s.pin.toLowerCase().includes(q) ||
        s.clientNameAr.toLowerCase().includes(q) ||
        s.clientNameEn.toLowerCase().includes(q) ||
        s.projectTitleAr.toLowerCase().includes(q) ||
        s.projectTitleEn.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, sessions, statusFilter]);

  const handleSeedDemos = async () => {
    setSaving(true);
    try {
      await Promise.all(sampleClientSessions.map((s) => saveClientSession(s)));
      await loadSessions();
      onShowToast(
        isAr
          ? 'تم تفعيل وحفظ الجلسات التجريبية (202601 / 778801) في السحابة بنجاح!'
          : 'Demo client sessions (202601 / 778801) synced to Cloud Firestore!'
      );
    } catch {
      onShowToast(isAr ? 'تعذّر مزامنة الجلسات التجريبية.' : 'Failed to sync demo sessions.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateNew = () => {
    const randomPin = String(Math.floor(100000 + Math.random() * 900000));
    const nextYearIso = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    setEditing({
      pin: randomPin,
      clientNameAr: 'اسم الجهة أو العميل',
      clientNameEn: 'Client / Organization Name',
      projectTitleAr: 'مشروع توثيق ميداني جديد',
      projectTitleEn: 'New Documentary Mission Coverage',
      date: new Date().getFullYear().toString(),
      statusAr: 'جاهز للاختيار والاعتماد النهائي',
      statusEn: 'Ready for Review & Proofing',
      expiryDate: nextYearIso,
      totalPhotos: 0,
      packageSize: isAr ? '0 صور' : '0 frames',
      downloadUrl: '',
      photos: [],
    });
  };

  const handleDuplicateSession = (source: ClientSession) => {
    const randomPin = String(Math.floor(100000 + Math.random() * 900000));
    setEditing({
      ...source,
      pin: randomPin,
      clientNameAr: `${source.clientNameAr} (نسخة)`,
      clientNameEn: `${source.clientNameEn} (Copy)`,
      photos: source.photos.map((p, idx) => ({
        ...p,
        id: `PRF-${randomPin}-${String(idx + 1).padStart(3, '0')}`,
      })),
    });
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await saveClientSession({ ...editing, totalPhotos: editing.photos.length });
      await loadSessions();
      setEditing(null);
      onShowToast(
        isAr
          ? `تم حفظ وتفعيل جلسة العميل برمز PIN #${editing.pin} سحابياً!`
          : `Client session PIN #${editing.pin} published to Cloud!`
      );
    } catch {
      onShowToast(
        isAr
          ? 'تعذّر حفظ الجلسة (تحقق من صحة رمز PIN وحجم الصور).'
          : 'Failed to save session (verify PIN format and document size).'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSession = async (pin: string) => {
    setSaving(true);
    try {
      await deleteClientSession(pin);
      setSessions((prev) => prev.filter((s) => s.pin !== pin));
      if (inspectingPin === pin) setInspectingPin(null);
      onShowToast(isAr ? 'تم حذف جلسة العميل.' : 'Client session deleted.');
    } catch {
      onShowToast(isAr ? 'تعذّر حذف الجلسة.' : 'Failed to delete client session.');
    } finally {
      setSaving(false);
    }
  };

  const handleInspectFeedback = async (pin: string) => {
    if (inspectingPin === pin) {
      setInspectingPin(null);
      return;
    }
    setInspectingPin(pin);
    setFeedbackFilter('all');
    setLoadingFeedback(true);
    try {
      const rows = await fetchProofFeedback(pin);
      setFeedbackRows(rows);
    } finally {
      setLoadingFeedback(false);
    }
  };

  const handleCopySelectionSheet = async (session: ClientSession) => {
    const lines = feedbackRows
      .filter((fb) => fb.isFavorite || (fb.rating || 0) > 0 || fb.note.trim().length > 0)
      .map((fb) => {
        const photo = session.photos.find((p) => p.id === fb.photoId);
        const label = photo ? `${fb.photoId} (${isAr ? photo.titleAr : photo.titleEn})` : fb.photoId;
        const favTag = fb.isFavorite ? '[FAV]' : '';
        const starTag = fb.rating && fb.rating > 0 ? `[★${fb.rating}/5]` : '';
        const noteTag = fb.note ? ` — Note: ${fb.note}` : '';
        return `• ${label} ${favTag} ${starTag}${noteTag}`.trim();
      });

    const summary =
      lines.length > 0
        ? `Client Selection Sheet — PIN #${session.pin} (${session.clientNameEn})\n` +
          lines.join('\n')
        : `No picks recorded yet for PIN #${session.pin}.`;

    const copied = await copyTextSafely('AdminClientsPanel', summary);
    onShowToast(
      copied
        ? isAr
          ? 'تم نسخ ورقة اختيارات العميل وتقييماته للحافظة (جاهزة لـ Lightroom)!'
          : 'Copied client pick sheet (IDs, stars & notes) to clipboard!'
        : summary
    );
  };

  const handleCopySessionLink = async (pin: string) => {
    const link = `${window.location.origin}${window.location.pathname}#portal?pin=${pin}`;
    const copied = await copyTextSafely('AdminClientsPanel', link);
    onShowToast(
      copied
        ? isAr
          ? `تم نسخ رابط بوابة العميل السري (#${pin})!`
          : `Copied secret portal link for PIN #${pin}!`
        : link
    );
  };

  if (editing) {
    return (
      <AdminClientSessionEditor
        currentLang={currentLang}
        editing={editing}
        saving={saving}
        onChange={setEditing}
        onCancel={() => setEditing(null)}
        onSave={handleSaveSession}
        onShowToast={onShowToast}
      />
    );
  }

  return (
    <div className="admin-panel-stack">
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'إدارة بوابة العملاء والاعتماد الحي (Client Proofing CRM)'
                : 'Live Client Proofing CRM'}
            </h3>
            <p>
              {isAr
                ? 'أنشئ جلسات تسليم خاصة برموز PIN مشفرة وراجع اختيارات العملاء وتقييم النجوم وملاحظات التعديل لحظياً.'
                : 'Create PIN-protected client galleries and inspect favorites, 5-star ratings, and retouch notes in real time.'}
            </p>
          </div>
          <div className="admin-row-actions">
            {sessions.length === 0 && (
              <button
                type="button"
                className="admin-btn-secondary admin-btn-sm"
                onClick={() => void handleSeedDemos()}
                disabled={saving}
              >
                <i className="fas fa-magic"></i>
                <span>{isAr ? 'تفعيل جلسات العرض (202601)' : 'Sync Demo Sessions'}</span>
              </button>
            )}
            <button type="button" className="admin-btn-primary admin-btn-sm" onClick={handleCreateNew}>
              <i className="fas fa-plus"></i>
              <span>{isAr ? 'جلسة عميل جديدة' : 'New Client Session'}</span>
            </button>
          </div>
        </div>

        {/* SaaS KPI Strip */}
        <div className="admin-kpi-strip">
          <div className="admin-kpi-cell">
            <span className="admin-kpi-label">{isAr ? 'إجمالي الجلسات' : 'Total Sessions'}</span>
            <strong className="admin-kpi-value">{kpiStats.total}</strong>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-label">{isAr ? 'جلسات نشطة' : 'Active Galleries'}</span>
            <strong className="admin-kpi-value">{kpiStats.active}</strong>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-label">{isAr ? 'منتهية الصلاحية' : 'Expired'}</span>
            <strong className="admin-kpi-value">{kpiStats.expired}</strong>
          </div>
          <div className="admin-kpi-cell">
            <span className="admin-kpi-label">{isAr ? 'إجمالي الإثباتات' : 'Total Proofs'}</span>
            <strong className="admin-kpi-value">{kpiStats.frames}</strong>
          </div>
        </div>

        {/* Search & Active/Expired Filter */}
        <div className="admin-filter-toolbar">
          <div className="admin-field admin-filter-search">
            <input
              type="search"
              placeholder={
                isAr
                  ? 'ابحث برمز PIN أو اسم العميل أو المشروع...'
                  : 'Search by PIN, client name, or project title...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="admin-pill-strip">
            {(
              [
                { id: 'all', ar: `الكل (${sessions.length})`, en: `All (${sessions.length})` },
                { id: 'active', ar: `نشطة (${kpiStats.active})`, en: `Active (${kpiStats.active})` },
                { id: 'expired', ar: `منتهية (${kpiStats.expired})`, en: `Expired (${kpiStats.expired})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                className={`admin-sub-pill ${statusFilter === f.id ? 'active' : ''}`}
                onClick={() => setStatusFilter(f.id)}
              >
                {isAr ? f.ar : f.en}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="admin-skeleton-list">
            <div className="admin-skeleton-bar"></div>
            <div className="admin-skeleton-bar"></div>
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="admin-empty-state">
            <i className="fas fa-user-shield"></i>
            <p>
              {sessions.length === 0
                ? isAr
                  ? 'لا توجد جلسات عملاء محفوظة في السحابة بعد. أنشئ جلسة جديدة أو فعّل جلسات العرض التجريبية.'
                  : 'No cloud client sessions yet. Create a new session or sync the sample demo sessions.'
                : isAr
                ? 'لا توجد جلسات تطابق عوامل البحث الحالية.'
                : 'No sessions match your current search or filter.'}
            </p>
          </div>
        ) : (
          <div className="admin-bilingual-list">
            {filteredSessions.map((session) => {
              const isInspecting = inspectingPin === session.pin;
              const expired = isSessionExpired(session.expiryDate);
              const photoMap = new Map(session.photos.map((p) => [p.id, p]));

              const visibleFeedback = feedbackRows.filter((fb) => {
                if (feedbackFilter === 'favorites') return fb.isFavorite;
                if (feedbackFilter === 'rated') return (fb.rating || 0) >= 4;
                if (feedbackFilter === 'notes') return fb.note.trim().length > 0;
                return fb.isFavorite || (fb.rating || 0) > 0 || fb.note.trim().length > 0;
              });

              return (
                <div key={session.pin} className="admin-bilingual-row">
                  <div className="admin-bilingual-row-head">
                    <div className="admin-row-info">
                      <div className="admin-row-info-inline">
                        <span className="admin-order-index admin-tabular">#{session.pin}</span>
                        <strong>{isAr ? session.clientNameAr : session.clientNameEn}</strong>
                        <span
                          className={`admin-status-badge ${
                            expired ? 'status-archived' : 'status-booked'
                          }`}
                        >
                          <i className={`fas ${expired ? 'fa-clock' : 'fa-check-circle'}`}></i>
                          <span>
                            {expired
                              ? isAr
                                ? 'منتهية الصلاحية'
                                : 'Expired'
                              : isAr
                              ? 'نشطة'
                              : 'Active'}
                          </span>
                        </span>
                      </div>
                      <span className="admin-row-meta admin-tabular">
                        {isAr ? session.projectTitleAr : session.projectTitleEn} · {session.photos.length}{' '}
                        {isAr ? 'صورة' : 'photos'} · {session.expiryDate}
                      </span>
                    </div>

                    <div className="admin-row-actions">
                      {onOpenClientSession && (
                        <button
                          type="button"
                          className="admin-btn-primary admin-btn-sm"
                          onClick={() => onOpenClientSession(session.pin)}
                          title={
                            isAr
                              ? 'فتح معرض العميل مباشرة لمعاينة الصور والتقييمات'
                              : 'Open live client gallery directly to inspect ratings & picks'
                          }
                        >
                          <i className="fas fa-external-link-alt" aria-hidden="true"></i>
                          <span>{isAr ? 'فتح الجلسة' : 'Open Session'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="admin-icon-btn"
                        onClick={() => void handleCopySessionLink(session.pin)}
                        title={isAr ? 'نسخ الرابط السري المباشر' : 'Copy Secret Link'}
                      >
                        <i className="fas fa-link"></i>
                      </button>
                      <button
                        type="button"
                        className="admin-icon-btn"
                        onClick={() => handleDuplicateSession(session)}
                        title={isAr ? 'تكرار الجلسة برمز PIN جديد' : 'Duplicate Session'}
                      >
                        <i className="fas fa-copy"></i>
                      </button>
                      <button
                        type="button"
                        className="admin-btn-ghost admin-btn-sm"
                        onClick={() => void handleInspectFeedback(session.pin)}
                      >
                        <i className="fas fa-heart"></i>
                        <span>{isAr ? 'اختيارات العميل' : 'Client Picks'}</span>
                      </button>
                      <button
                        type="button"
                        className="admin-btn-secondary admin-btn-sm"
                        onClick={() => setEditing(session)}
                      >
                        <i className="fas fa-edit"></i>
                        <span>{isAr ? 'تعديل' : 'Edit'}</span>
                      </button>
                      <button
                        type="button"
                        className="admin-btn-danger admin-btn-sm"
                        onClick={() => void handleDeleteSession(session.pin)}
                        disabled={saving}
                        aria-label="Delete session"
                      >
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </div>
                  </div>

                  {isInspecting && (
                    <div className="admin-lead-editor">
                      {loadingFeedback ? (
                        <div className="admin-skeleton-bar"></div>
                      ) : (
                        <>
                          <div className="admin-card-group-head">
                            <div className="admin-pill-strip">
                              {(
                                [
                                  { id: 'all', ar: 'كل التفاعلات', en: 'All Feedback' },
                                  { id: 'favorites', ar: 'المفضلات ❤️', en: 'Favorites ❤️' },
                                  { id: 'rated', ar: 'تقييم 4★+', en: '4★+ Rated' },
                                  { id: 'notes', ar: 'الملاحظات 💬', en: 'Retouch Notes 💬' },
                                ] as const
                              ).map((tab) => (
                                <button
                                  key={tab.id}
                                  type="button"
                                  className={`admin-sub-pill ${feedbackFilter === tab.id ? 'active' : ''}`}
                                  onClick={() => setFeedbackFilter(tab.id)}
                                >
                                  {isAr ? tab.ar : tab.en}
                                </button>
                              ))}
                            </div>

                            {feedbackRows.length > 0 && (
                              <button
                                type="button"
                                className="admin-btn-secondary admin-btn-sm"
                                onClick={() => void handleCopySelectionSheet(session)}
                              >
                                <i className="fas fa-clipboard-list"></i>
                                <span>
                                  {isAr ? 'نسخ ورقة الاختيارات' : 'Copy Pick Sheet'}
                                </span>
                              </button>
                            )}
                          </div>

                          {visibleFeedback.length === 0 ? (
                            <p className="admin-row-sub">
                              {isAr
                                ? 'لا توجد اختيارات أو تقييمات أو ملاحظات مطابقة في هذه الجلسة بعد.'
                                : 'No matching favorites, ratings, or retouch notes submitted yet.'}
                            </p>
                          ) : (
                            <div className="admin-grouped-list">
                              {visibleFeedback.map((fb) => {
                                const matchedPhoto = photoMap.get(fb.photoId);
                                const ratingVal = fb.rating || 0;
                                return (
                                  <div key={fb.photoId} className="admin-grouped-row">
                                    <div className="admin-row-info-inline">
                                      {matchedPhoto && (
                                        <img
                                          src={getPhotoUrl(matchedPhoto.folder, matchedPhoto.file)}
                                          alt={matchedPhoto.titleEn}
                                          className="admin-feedback-thumb"
                                        />
                                      )}
                                      <div className="admin-row-info">
                                        <div className="admin-row-info-inline">
                                          <strong className="admin-tabular">{fb.photoId}</strong>
                                          {matchedPhoto && (
                                            <span className="admin-row-meta">
                                              {isAr ? matchedPhoto.titleAr : matchedPhoto.titleEn}
                                            </span>
                                          )}
                                          {fb.isFavorite && (
                                            <span className="admin-status-badge status-booked">
                                              <i className="fas fa-heart"></i>{' '}
                                              {isAr ? 'مفضلة معتمدة' : 'Approved Favorite'}
                                            </span>
                                          )}
                                          {ratingVal > 0 && (
                                            <span className="admin-status-badge status-reviewed admin-tabular">
                                              <i className="fas fa-star"></i> {ratingVal}/5
                                            </span>
                                          )}
                                        </div>
                                        {fb.note && <p className="admin-row-sub">💬 {fb.note}</p>}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
