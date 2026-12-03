import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Language, PhotoSeries } from '../types';
import { ClientSession } from '../data/clientPortalData';
import { useSiteCMS } from '../context/SiteCMSContext';
import {
  fetchClientSessionWithMeta,
  fetchProofFeedback,
  saveProofFeedback,
} from '../services/cmsService';
import { DEFAULT_LAYOUT_CONFIG, DEFAULT_SEO_CONFIG } from '../types/cms';
import { PortalLockScreen } from './portal/PortalLockScreen';
import { PortalSessionWorkspace } from './portal/PortalSessionWorkspace';
import { copyTextSafely, safeRun } from '../utils/errorDiagnostics';
import {
  computeSessionMetricsSummary,
  hydrateMissingPhotoMetrics,
} from '../utils/clientSessionMetrics';
import { createAndDownloadSessionZip } from '../utils/clientZipExport';

interface ClientPortalProps {
  currentLang: Language;
  onShowToast: (message: string) => void;
  onOpenLightbox?: (
    series: PhotoSeries,
    photoIndex: number,
    mode?: 'default' | 'exif' | 'wallart'
  ) => void;
  isIsolatedMode?: boolean;
  onToggleIsolatedMode?: (isolated: boolean) => void;
  sharedSession?: ClientSession | null;
  sharedIsCloudSession?: boolean;
  sharedFavorites?: Record<string, boolean>;
  sharedNotes?: Record<string, string>;
  sharedRatings?: Record<string, number>;
  onSessionStateChange?: (session: ClientSession | null, isCloud?: boolean) => void;
  onFavoritesChange?: (favorites: Record<string, boolean>) => void;
  onNotesChange?: (notes: Record<string, string>) => void;
  onRatingsChange?: (ratings: Record<string, number>) => void;
  onClose?: () => void;
}

const getLocalFeedbackKey = (pin: string) => `luxe_portal_feedback_${pin}`;
const PORTAL_GUARD_STORAGE_KEY = 'eao_portal_guard_v1';
const MAX_FAILED_ATTEMPTS = 5;

interface PortalGuardState {
  failures: number;
  lockCount: number;
  lockUntil: number;
}

const readPortalGuard = (): PortalGuardState => {
  try {
    const raw = window.sessionStorage.getItem(PORTAL_GUARD_STORAGE_KEY);
    if (!raw) return { failures: 0, lockCount: 0, lockUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<PortalGuardState>;
    return {
      failures: typeof parsed.failures === 'number' ? parsed.failures : 0,
      lockCount: typeof parsed.lockCount === 'number' ? parsed.lockCount : 0,
      lockUntil: typeof parsed.lockUntil === 'number' ? parsed.lockUntil : 0,
    };
  } catch {
    return { failures: 0, lockCount: 0, lockUntil: 0 };
  }
};

const writePortalGuard = (next: PortalGuardState) => {
  try {
    window.sessionStorage.setItem(PORTAL_GUARD_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
};

const isSessionExpired = (expiryDate: string | undefined): boolean => {
  if (!expiryDate) return false;
  const trimmed = expiryDate.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const endOfDayMs = Date.parse(`${trimmed}T23:59:59`);
  return !Number.isNaN(endOfDayMs) && Date.now() > endOfDayMs;
};

export const ClientPortal: React.FC<ClientPortalProps> = ({
  currentLang,
  onShowToast,
  onOpenLightbox,
  isIsolatedMode = false,
  onToggleIsolatedMode,
  sharedSession = null,
  sharedIsCloudSession = false,
  sharedFavorites,
  sharedNotes,
  sharedRatings,
  onSessionStateChange,
  onFavoritesChange,
  onNotesChange,
  onRatingsChange,
  onClose,
}) => {
  const { getTranslation, seo, layout } = useSiteCMS();
  const t = getTranslation(currentLang);

  const [pinInput, setPinInput] = useState('');
  const [activeSession, setActiveSession] = useState<ClientSession | null>(sharedSession);
  const [isCloudSession, setIsCloudSession] = useState<boolean>(sharedIsCloudSession);
  const [unlocking, setUnlocking] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [expiredError, setExpiredError] = useState<string | null>(null);
  const [guardState, setGuardState] = useState<PortalGuardState>(() => readPortalGuard());
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(() => {
    const initial = readPortalGuard();
    return initial.lockUntil > Date.now()
      ? Math.ceil((initial.lockUntil - Date.now()) / 1000)
      : 0;
  });
  const [favorites, setFavorites] = useState<Record<string, boolean>>(() => sharedFavorites || {});
  const [notes, setNotes] = useState<Record<string, string>>(() => sharedNotes || {});
  const [ratings, setRatings] = useState<Record<string, number>>(() => sharedRatings || {});
  const [activeNotePhotoId, setActiveNotePhotoId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'favorites' | 'rated'>('all');
  const [downloadingZip, setDownloadingZip] = useState(false);

  const waDigits = (seo.whatsappNumber || DEFAULT_SEO_CONFIG.whatsappNumber).replace(/[^\d]/g, '');
  const brandName =
    currentLang === 'ar'
      ? layout.brandNameAr || DEFAULT_LAYOUT_CONFIG.brandNameAr
      : layout.brandNameEn || DEFAULT_LAYOUT_CONFIG.brandNameEn;

  // Keep local proofing state synchronized when session is locked externally or shared across view modes
  useEffect(() => {
    if (sharedSession === undefined) return;
    if (!sharedSession) {
      setActiveSession(null);
      setIsCloudSession(false);
      setFavorites({});
      setNotes({});
      setRatings({});
      return;
    }
    if (sharedSession !== activeSession || sharedIsCloudSession !== isCloudSession) {
      setActiveSession(sharedSession);
      setIsCloudSession(sharedIsCloudSession);
    }
  }, [sharedSession, sharedIsCloudSession, activeSession, isCloudSession]);

  // Auto-probe legacy/external session photos missing byteSize or dimensions
  useEffect(() => {
    if (!activeSession || activeSession.photos.length === 0) return;
    const hasUnmeasured = activeSession.photos.some(
      (p) =>
        typeof p.byteSize !== 'number' ||
        p.byteSize <= 0 ||
        typeof p.width !== 'number' ||
        typeof p.height !== 'number'
    );
    if (!hasUnmeasured) return;

    let cancelled = false;
    void (async () => {
      const { photos: measured, changed } = await hydrateMissingPhotoMetrics(activeSession.photos);
      if (cancelled || !changed) return;
      const summary = computeSessionMetricsSummary(measured, currentLang);
      const nextSession: ClientSession = {
        ...activeSession,
        photos: measured,
        totalPhotos: measured.length,
        packageSize: activeSession.downloadUrl?.trim()
          ? activeSession.packageSize
          : summary.packageSizeLabel,
      };
      setActiveSession(nextSession);
      onSessionStateChange?.(nextSession, isCloudSession);
    })();

    return () => {
      cancelled = true;
    };
  }, [activeSession, currentLang, isCloudSession, onSessionStateChange]);

  // Live cooldown countdown ticker when brute-force guard is active
  useEffect(() => {
    if (guardState.lockUntil <= Date.now()) {
      setCooldownSeconds(0);
      return;
    }
    const tick = () => {
      const remaining = Math.ceil((guardState.lockUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        setCooldownSeconds(0);
        const cleared = { ...guardState, lockUntil: 0 };
        setGuardState(cleared);
        writePortalGuard(cleared);
      } else {
        setCooldownSeconds(remaining);
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [guardState]);

  const recordFailedAttempt = useCallback(() => {
    const nextFailures = guardState.failures + 1;
    if (nextFailures >= MAX_FAILED_ATTEMPTS) {
      const nextLockCount = guardState.lockCount + 1;
      const lockSeconds = Math.min(120, 30 * nextLockCount);
      const next: PortalGuardState = {
        failures: 0,
        lockCount: nextLockCount,
        lockUntil: Date.now() + lockSeconds * 1000,
      };
      setGuardState(next);
      writePortalGuard(next);
      setCooldownSeconds(lockSeconds);
    } else {
      const next: PortalGuardState = {
        ...guardState,
        failures: nextFailures,
      };
      setGuardState(next);
      writePortalGuard(next);
    }
  }, [guardState]);

  const resetPortalGuard = useCallback(() => {
    const clean: PortalGuardState = { failures: 0, lockCount: 0, lockUntil: 0 };
    setGuardState(clean);
    writePortalGuard(clean);
    setCooldownSeconds(0);
  }, []);

  const hydrateSessionFeedback = useCallback(async (pin: string, cloudSynced: boolean) => {
    const nextFavs: Record<string, boolean> = {};
    const nextNotes: Record<string, string> = {};
    const nextRatings: Record<string, number> = {};

    if (cloudSynced) {
      const records = await fetchProofFeedback(pin);
      records.forEach((rec) => {
        if (rec.isFavorite) nextFavs[rec.photoId] = true;
        if (rec.note) nextNotes[rec.photoId] = rec.note;
        if (typeof rec.rating === 'number' && rec.rating > 0) nextRatings[rec.photoId] = rec.rating;
      });
    } else {
      safeRun(
        'ClientPortal',
        'readLocalFeedback',
        () => {
          const raw = window.localStorage.getItem(getLocalFeedbackKey(pin));
          if (!raw) return;
          const parsed = JSON.parse(raw) as {
            favorites?: Record<string, boolean>;
            notes?: Record<string, string>;
            ratings?: Record<string, number>;
          };
          if (parsed.favorites) Object.assign(nextFavs, parsed.favorites);
          if (parsed.notes) Object.assign(nextNotes, parsed.notes);
          if (parsed.ratings) Object.assign(nextRatings, parsed.ratings);
        },
        undefined,
        'warning'
      );
    }

    setFavorites(nextFavs);
    setNotes(nextNotes);
    setRatings(nextRatings);
    onFavoritesChange?.(nextFavs);
    onNotesChange?.(nextNotes);
    onRatingsChange?.(nextRatings);
  }, [onFavoritesChange, onNotesChange, onRatingsChange]);

  const activateSession = useCallback(
    async (found: ClientSession, cloudSynced: boolean, fromLink = false) => {
      if (isSessionExpired(found.expiryDate)) {
        const msg =
          currentLang === 'ar'
            ? `انتهت صلاحية رابط هذه الجلسة (${found.expiryDate}). يرجى استخدام خيار استرجاع الرمز أو تجديد الجلسة.`
            : `This client gallery expired on ${found.expiryDate}. Please request access renewal below.`;
        setExpiredError(msg);
        setPinError(false);
        onShowToast(msg);
        return;
      }

      resetPortalGuard();
      setExpiredError(null);
      setActiveSession(found);
      setIsCloudSession(cloudSynced);
      setPinError(false);
      onSessionStateChange?.(found, cloudSynced);
      onToggleIsolatedMode?.(true);
      await hydrateSessionFeedback(found.pin, cloudSynced);
      onShowToast(
        fromLink
          ? currentLang === 'ar'
            ? `تم فتح جلسة العميل الخاصة تلقائياً عبر الرابط السري: ${found.clientNameAr}`
            : `Client session auto-unlocked via secure link: ${found.clientNameEn}`
          : currentLang === 'ar'
          ? `تم فتح الجلسة الخاصة بنجاح: ${found.clientNameAr}`
          : `Session unlocked: ${found.clientNameEn}`
      );
    },
    [
      currentLang,
      hydrateSessionFeedback,
      onSessionStateChange,
      onShowToast,
      onToggleIsolatedMode,
      resetPortalGuard,
    ]
  );

  // Auto-unlock session if pin is passed in URL query or hash params (skip if already unlocked)
  useEffect(() => {
    let pinFromUrl: string | null = null;
    const searchParams = new URLSearchParams(window.location.search);
    pinFromUrl = searchParams.get('pin');

    if (!pinFromUrl && window.location.hash.includes('pin=')) {
      const parts = window.location.hash.split('?');
      if (parts[1]) {
        const hashParams = new URLSearchParams(parts[1]);
        pinFromUrl = hashParams.get('pin');
      }
    }

    if (pinFromUrl && activeSession?.pin !== pinFromUrl) {
      let cancelled = false;
      void (async () => {
        const result = await fetchClientSessionWithMeta(pinFromUrl);
        if (!cancelled && result) {
          await activateSession(result.session, result.isCloudSynced, true);
        }
      })();
      return () => {
        cancelled = true;
      };
    }
  }, [activateSession, activeSession?.pin]);

  const clientPhotoSeries: PhotoSeries | null = useMemo(() => {
    if (!activeSession) return null;
    return {
      id: `client-${activeSession.pin}`,
      number: `PROOF-${activeSession.pin}`,
      category: 'humanitarian',
      tags: ['Client Delivery', activeSession.clientNameEn],
      titleAr: activeSession.projectTitleAr,
      titleEn: activeSession.projectTitleEn,
      subtitleAr: activeSession.clientNameAr,
      subtitleEn: activeSession.clientNameEn,
      locationAr: 'جلسة التوثيق الميداني المعتمدة',
      locationEn: 'Certified Field Mission Proofing',
      date: activeSession.date,
      folder: activeSession.photos[0]?.folder || '/images/series-01',
      photos: activeSession.photos.map((p) => ({
        file: p.file,
        captionAr: p.titleAr,
        captionEn: p.titleEn,
        camera: p.camera || '',
        lens: p.lens || '',
        settings: p.settings || '',
        locationAr: p.locationAr || activeSession.clientNameAr,
        locationEn: p.locationEn || activeSession.clientNameEn,
      })),
    };
  }, [activeSession]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldownSeconds > 0) return;
    const cleanPin = pinInput.trim();
    if (!cleanPin) return;
    setExpiredError(null);
    setUnlocking(true);
    try {
      const result = await fetchClientSessionWithMeta(cleanPin);
      if (result) {
        await activateSession(result.session, result.isCloudSynced, false);
      } else {
        setPinError(true);
        recordFailedAttempt();
      }
    } finally {
      setUnlocking(false);
    }
  };

  const handleAutofillPin = async (pin: string) => {
    if (cooldownSeconds > 0) return;
    setPinInput(pin);
    setExpiredError(null);
    setUnlocking(true);
    try {
      const result = await fetchClientSessionWithMeta(pin);
      if (result) {
        await activateSession(result.session, result.isCloudSynced, false);
      } else {
        setPinError(true);
        recordFailedAttempt();
      }
    } finally {
      setUnlocking(false);
    }
  };

  const persistFeedback = async (
    photoId: string,
    nextFav: boolean,
    nextNote: string,
    nextRating: number,
    nextFavMap: Record<string, boolean>,
    nextNoteMap: Record<string, string>,
    nextRatingMap: Record<string, number>
  ) => {
    if (!activeSession) return;
    if (isCloudSession) {
      try {
        await saveProofFeedback(activeSession.pin, photoId, nextFav, nextNote, nextRating);
      } catch {
        onShowToast(
          currentLang === 'ar'
            ? 'تعذّرت مزامنة التعديل سحابياً، تحقق من اتصالك بالإنترنت.'
            : 'Could not sync feedback to cloud; please check your connection.'
        );
      }
    } else {
      safeRun(
        'ClientPortal',
        'saveLocalFeedback',
        () => {
          window.localStorage.setItem(
            getLocalFeedbackKey(activeSession.pin),
            JSON.stringify({ favorites: nextFavMap, notes: nextNoteMap, ratings: nextRatingMap })
          );
        },
        undefined,
        'warning'
      );
    }
  };

  const toggleFavorite = (photoId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const nextIsFav = !favorites[photoId];
    const nextFavs = { ...favorites, [photoId]: nextIsFav };
    setFavorites(nextFavs);
    onFavoritesChange?.(nextFavs);

    onShowToast(
      nextIsFav
        ? currentLang === 'ar'
          ? `تمت إضافة الصورة ${photoId} إلى المفضلات المعتمدة ❤️`
          : `Photo ${photoId} marked as favorite ❤️`
        : currentLang === 'ar'
        ? `تمت إزالة الصورة ${photoId} من المفضلات`
        : `Photo ${photoId} removed from favorites`
    );

    void persistFeedback(
      photoId,
      nextIsFav,
      notes[photoId] || '',
      ratings[photoId] || 0,
      nextFavs,
      notes,
      ratings
    );
  };

  const handleRatePhoto = (photoId: string, nextStar: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const currentStar = ratings[photoId] || 0;
    const resolvedRating = currentStar === nextStar ? 0 : nextStar;
    const nextRatings = { ...ratings, [photoId]: resolvedRating };
    setRatings(nextRatings);
    onRatingsChange?.(nextRatings);

    onShowToast(
      resolvedRating > 0
        ? currentLang === 'ar'
          ? `تم تقييم الصورة ${photoId} بـ ${resolvedRating} من 5 نجوم ★`
          : `Rated ${photoId}: ${resolvedRating}/5 stars ★`
        : currentLang === 'ar'
        ? `تم مسح تقييم الصورة ${photoId}`
        : `Cleared rating for ${photoId}`
    );

    void persistFeedback(
      photoId,
      Boolean(favorites[photoId]),
      notes[photoId] || '',
      resolvedRating,
      favorites,
      notes,
      nextRatings
    );
  };

  const handleOpenNote = (photoId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setActiveNotePhotoId(photoId);
    setNoteDraft(notes[photoId] || '');
  };

  const handleSaveNote = (photoId: string) => {
    const trimmed = noteDraft.trim().slice(0, 1000);
    const nextNotes = { ...notes, [photoId]: trimmed };
    setNotes(nextNotes);
    onNotesChange?.(nextNotes);
    setActiveNotePhotoId(null);
    onShowToast(
      currentLang === 'ar'
        ? 'تم حفظ ملاحظة التعديل ومزامنتها بنجاح 💬'
        : 'Retouch note saved & synced successfully 💬'
    );
    void persistFeedback(
      photoId,
      Boolean(favorites[photoId]),
      trimmed,
      ratings[photoId] || 0,
      favorites,
      nextNotes,
      ratings
    );
  };

  const handleDownloadSingle = (photoId: string, url: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const isExternalUrl =
      (url.startsWith('http://') || url.startsWith('https://')) &&
      typeof window !== 'undefined' &&
      !url.startsWith(window.location.origin);

    safeRun(
      'ClientPortal',
      'downloadSinglePhoto',
      () => {
        const link = document.createElement('a');
        link.href = url;
        if (isExternalUrl) {
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        } else {
          link.download = `${photoId}.jpg`;
        }
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      },
      undefined,
      'warning'
    );
    onShowToast(
      currentLang === 'ar'
        ? `جاري تحميل ملف الصورة ${photoId}...`
        : `Starting download for ${photoId}...`
    );
  };

  const handleDownloadAll = async () => {
    if (!activeSession || downloadingZip) return;
    if (activeSession.downloadUrl && activeSession.downloadUrl.startsWith('http')) {
      safeRun(
        'ClientPortal',
        'openArchiveDownload',
        () => {
          const link = document.createElement('a');
          link.href = activeSession.downloadUrl!;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        },
        undefined,
        'warning'
      );
      onShowToast(
        currentLang === 'ar'
          ? 'جاري فتح رابط تحميل الأرشيف الكامل عالي الدقة...'
          : 'Opening full high-resolution master archive...'
      );
      return;
    }

    if (activeSession.photos.length === 0) {
      onShowToast(
        currentLang === 'ar' ? 'لا توجد صور جاهزة للتحميل في هذه الجلسة بعد.' : 'No photos available to download yet.'
      );
      return;
    }

    setDownloadingZip(true);
    onShowToast(
      currentLang === 'ar'
        ? `جاري تجميع ${activeSession.photos.length} صور في ملف ZIP...`
        : `Packaging ${activeSession.photos.length} photos into ZIP...`
    );
    try {
      const result = await createAndDownloadSessionZip(activeSession.pin, activeSession.photos);
      if (result.downloadedCount > 0) {
        onShowToast(
          currentLang === 'ar'
            ? `تم تحميل ${result.downloadedCount} صور بنجاح داخل (${result.filename})`
            : `Downloaded ${result.downloadedCount} photos in ${result.filename}`
        );
      } else {
        onShowToast(
          currentLang === 'ar'
            ? 'تعذّر ضغط الروابط الخارجية مباشرة؛ يمكنك تحميل كل صورة منفردة من بطاقتها.'
            : 'External image hosts blocked direct ZIP bundling; use single-photo download on each card.'
        );
      }
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleSubmitProofs = () => {
    if (!activeSession) return;
    const favKeys = Object.keys(favorites).filter((k) => favorites[k]);
    const extraRatedKeys = Object.keys(ratings).filter((k) => (ratings[k] || 0) >= 4 && !favorites[k]);
    const notedKeys = Object.keys(notes).filter((k) => notes[k]?.trim().length > 0);

    if (favKeys.length === 0 && extraRatedKeys.length === 0 && notedKeys.length === 0) {
      onShowToast(
        currentLang === 'ar'
          ? 'اختر صورة مفضلة ❤️ أو أضف تقييم 4★+ أو ملاحظة قبل الإرسال للمصور.'
          : 'Select at least 1 favorite ❤️, 4★+ rating, or retouch note before sending.'
      );
      return;
    }

    const isAr = currentLang === 'ar';
    const clientTitle = isAr ? activeSession.clientNameAr : activeSession.clientNameEn;
    const projectTitle = isAr ? activeSession.projectTitleAr : activeSession.projectTitleEn;

    let text = isAr
      ? `*اعتماد واختيار صور الجلسة الميدانية*\n` +
        `--------------------------------\n` +
        `🏢 *الجهة / العميل:* ${clientTitle}\n` +
        `📁 *المشروع:* ${projectTitle}\n` +
        `🔢 *رمز الجلسة:* #${activeSession.pin}\n` +
        `❤️ *الصور المعتمدة (${favKeys.length} من إجمالي ${activeSession.photos.length}):*\n`
      : `*Client Gallery Proof Selection*\n` +
        `--------------------------------\n` +
        `🏢 *Client:* ${clientTitle}\n` +
        `📁 *Project:* ${projectTitle}\n` +
        `🔢 *Session PIN:* #${activeSession.pin}\n` +
        `❤️ *Approved Picks (${favKeys.length} of ${activeSession.photos.length}):*\n`;

    if (favKeys.length === 0) {
      text += isAr ? `(لم يتم تحديد مفضلات — مرفق تقييمات/ملاحظات)\n` : `(No hearts marked — see ratings/notes below)\n`;
    } else {
      favKeys.forEach((k) => {
        const starTag = ratings[k] ? ` [★${ratings[k]}/5]` : '';
        const noteLabel = isAr ? 'ملاحظة' : 'Note';
        const userNote = notes[k] ? ` 💬 [${noteLabel}: ${notes[k]}]` : '';
        text += `• ${k}${starTag}${userNote}\n`;
      });
    }

    if (extraRatedKeys.length > 0) {
      text += isAr ? `\n⭐ *تقييمات عالية إضافية (4★+):*\n` : `\n⭐ *Additional Top Rated (4★+):*\n`;
      extraRatedKeys.forEach((k) => {
        const noteLabel = isAr ? 'ملاحظة' : 'Note';
        const userNote = notes[k] ? ` 💬 [${noteLabel}: ${notes[k]}]` : '';
        text += `• ${k} [★${ratings[k]}/5]${userNote}\n`;
      });
    }

    const orphanNotes = notedKeys.filter((k) => !favorites[k] && (ratings[k] || 0) < 4);
    if (orphanNotes.length > 0) {
      text += isAr ? `\n💬 *ملاحظات تعديل إضافية:*\n` : `\n💬 *Retouch Notes:*\n`;
      orphanNotes.forEach((k) => {
        text += `• ${k}: ${notes[k]}\n`;
      });
    }

    text += isAr
      ? `--------------------------------\n_مرسل عبر بوابة تسليم العملاء الخاصة - ${brandName}_`
      : `--------------------------------\n_Sent via Private Client Portal - ${brandName}_`;

    const opened = safeRun(
      'ClientPortal',
      'submitSelectionToWhatsApp',
      () => {
        const link = document.createElement('a');
        link.href = `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return true;
      },
      false,
      'warning'
    );

    onShowToast(
      opened
        ? t.portal_submit_success
        : currentLang === 'ar'
        ? 'تم حفظ اختياراتك سحابياً؛ تعذّر فتح واتساب تلقائياً.'
        : 'Selections synced to cloud; could not launch WhatsApp automatically.'
    );
  };

  const handleCopyDirectLink = async () => {
    if (!activeSession) return;
    const directUrl = safeRun(
      'ClientPortal',
      'buildDirectSessionLink',
      () => `${window.location.origin}${window.location.pathname}#portal?pin=${activeSession.pin}`,
      `#portal?pin=${activeSession.pin}`,
      'warning'
    );

    const copied = await copyTextSafely('ClientPortal', directUrl);
    onShowToast(
      copied
        ? currentLang === 'ar'
          ? `تم نسخ الرابط السري لجلسة (${activeSession.clientNameAr}) بنجاح! 🔗`
          : `Direct secret link for ${activeSession.clientNameEn} copied to clipboard! 🔗`
        : currentLang === 'ar'
        ? `الرابط السري للجلسة: ${directUrl}`
        : `Direct secret link: ${directUrl}`
    );
  };

  const handleLogout = () => {
    setActiveSession(null);
    setIsCloudSession(false);
    setPinInput('');
    setFavorites({});
    setNotes({});
    setRatings({});
    onFavoritesChange?.({});
    onNotesChange?.({});
    onRatingsChange?.({});
    onSessionStateChange?.(null, false);
    onToggleIsolatedMode?.(false);
    safeRun(
      'ClientPortal',
      'clearPinFromHashOnLogout',
      () => {
        if (window.location.hash.includes('pin=')) {
          history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      },
      undefined,
      'warning'
    );
    onShowToast(currentLang === 'ar' ? 'تم قفل الجلسة وتسجيل الخروج بأمان.' : 'Session locked securely.');
  };

  const handleOpenPhotoInLightbox = (
    photoIndex: number,
    mode: 'default' | 'exif' | 'wallart' = 'default'
  ) => {
    if (onOpenLightbox && clientPhotoSeries) {
      onOpenLightbox(clientPhotoSeries, photoIndex, mode);
    }
  };

  const selectedCount = Object.keys(favorites).filter((k) => favorites[k]).length;

  return (
    <section
      className={`section client-portal-section ${isIsolatedMode ? 'portal-isolated-active' : ''}`}
      id="client-portal"
    >
      {onClose && !isIsolatedMode && (
        <div className="portal-overlay-topbar">
          <div className="portal-overlay-title">
            <i className="fas fa-shield-alt"></i>
            <span>
              {currentLang === 'ar'
                ? 'بوابة تسليم واعتماد أعمال العملاء المشفرة'
                : 'Encrypted Client Proofing Portal'}
            </span>
          </div>
          <button
            type="button"
            className="portal-overlay-close-btn"
            onClick={onClose}
            aria-label={currentLang === 'ar' ? 'إغلاق والعودة للأعمال' : 'Close and return'}
          >
            <i className="fas fa-times"></i>
            <span>
              {currentLang === 'ar' ? 'إغلاق والعودة للمعرض' : 'Close & Return to Portfolio'}
            </span>
          </button>
        </div>
      )}

      {!isIsolatedMode && (
        <div className="section-header reveal active">
          <div className="section-label">{t.portal_label}</div>
          <h2 className="section-title">{t.portal_title}</h2>
          <p className="section-desc">{t.portal_desc}</p>
        </div>
      )}

      <div className="portal-container">
        {!activeSession ? (
          <PortalLockScreen
            currentLang={currentLang}
            pinInput={pinInput}
            pinError={pinError}
            expiredError={expiredError}
            cooldownSeconds={cooldownSeconds}
            failedAttempts={guardState.failures}
            unlocking={unlocking}
            onPinChange={(val) => {
              setPinInput(val);
              setPinError(false);
              setExpiredError(null);
            }}
            onUnlock={(e) => void handleUnlock(e)}
            onAutofillPin={(pin) => void handleAutofillPin(pin)}
            onShowToast={onShowToast}
          />
        ) : (
          <PortalSessionWorkspace
            currentLang={currentLang}
            t={t}
            activeSession={activeSession}
            isCloudSession={isCloudSession}
            isIsolatedMode={isIsolatedMode}
            selectedCount={selectedCount}
            filterMode={filterMode}
            favorites={favorites}
            notes={notes}
            ratings={ratings}
            activeNotePhotoId={activeNotePhotoId}
            noteDraft={noteDraft}
            downloadingZip={downloadingZip}
            onChangeFilterMode={setFilterMode}
            onCopyDirectLink={() => void handleCopyDirectLink()}
            onDownloadAll={() => void handleDownloadAll()}
            onSubmitProofs={handleSubmitProofs}
            onToggleIsolatedMode={onToggleIsolatedMode}
            onLogout={handleLogout}
            onOpenLightbox={handleOpenPhotoInLightbox}
            onToggleFavorite={toggleFavorite}
            onRatePhoto={handleRatePhoto}
            onOpenNote={handleOpenNote}
            onChangeNoteDraft={setNoteDraft}
            onCancelNote={() => setActiveNotePhotoId(null)}
            onSaveNote={handleSaveNote}
            onDownloadSingle={handleDownloadSingle}
          />
        )}
      </div>
    </section>
  );
};
