import React, { useCallback, useEffect, useState } from 'react';
import { Language } from '../../types';
import { useSiteCMS } from '../../context/SiteCMSContext';
import { auth, checkFirestoreReachable } from '../../lib/firebase';
import firebaseConfig from '../../../firebase-applet-config.json';
import {
  copyTextSafely,
  DiagnosticErrorReport,
  formatDiagnosticReport,
} from '../../utils/errorDiagnostics';

interface AdminDeveloperPanelProps {
  currentLang: Language;
  onShowToast: (message: string) => void;
  onOpenClientSession?: (pin: string) => void;
}

interface ProbeSnapshot {
  firestoreOk: boolean | null;
  firestoreMs: number | null;
  serverHealthOk: boolean | null;
  serverMode: string | null;
  serverMs: number | null;
  checkedAt: string | null;
}

const ROUTE_SHORTCUTS = [
  {
    id: 'admin',
    path: '/admin',
    titleAr: 'بوابة لوحة التحكم الرئيسية',
    titleEn: 'Primary Admin Studio Entry',
    descAr: 'يفتح مساحة عمل Luxe Studio OS بعد المصادقة السحابية.',
    descEn: 'Opens the Luxe Studio OS workspace behind Google Auth.',
  },
  {
    id: 'developer',
    path: '/developer',
    titleAr: 'تبويب المطور والتشخيص المباشر',
    titleEn: 'Direct Developer Console Tab',
    descAr: 'يوجّه مباشرةً إلى هذا التبويب لفحص المسارات والسحابة والسجلات.',
    descEn: 'Deep-links directly to this diagnostics and routing console.',
  },
  {
    id: 'studio',
    path: '/studio',
    titleAr: 'مسار Studio المختصر',
    titleEn: 'Legacy Studio Alias',
    descAr: 'يُعاد توجيهه برمجياً إلى /admin بسلاسة بدون خطأ 404.',
    descEn: 'Seamlessly normalizes to /admin with zero 404 fallback errors.',
  },
  {
    id: 'panel-entry',
    path: '/panel',
    titleAr: 'صفحة العميل الخاصة (/panel)',
    titleEn: 'Private Client Panel (/panel)',
    descAr: 'يفتح بوابة اعتماد وتسليم الصور الخاصة بالعملاء مباشرة على /panel.',
    descEn: 'Opens the private client delivery & proofing gate directly at /panel.',
  },
  {
    id: 'portal-entry',
    path: '/portal',
    titleAr: 'مسار بوابة العميل البديل (/portal)',
    titleEn: 'Alternate Client Portal (/portal)',
    descAr: 'مسار بديل لبوابة اعتماد وتسليم الصور الخاصة بالعملاء لإدخال رمز الـ PIN.',
    descEn: 'Alternate route to open the private client delivery & proofing gate.',
  },
  {
    id: 'portal-demo',
    path: '/panel?pin=202601',
    titleAr: 'رابط بوابة العميل المباشر بالرمز (تجريبي)',
    titleEn: 'Client Proofing Direct Link (Sample PIN)',
    descAr: 'يفتح جلسة العميل الخاصة مباشرة مع تعبئة الرمز تلقائياً.',
    descEn: 'Directly unlocks the private client gallery session via URL PIN.',
    pin: '202601',
  },
];

export const AdminDeveloperPanel: React.FC<AdminDeveloperPanelProps> = ({
  currentLang,
  onShowToast,
  onOpenClientSession,
}) => {
  const isAr = currentLang === 'ar';
  const { user, theme, layout, portfolioSeries } = useSiteCMS();

  const [probing, setProbing] = useState(false);
  const [probe, setProbe] = useState<ProbeSnapshot>({
    firestoreOk: null,
    firestoreMs: null,
    serverHealthOk: null,
    serverMode: null,
    serverMs: null,
    checkedAt: null,
  });
  const [diagnostics, setDiagnostics] = useState<DiagnosticErrorReport[]>([]);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [currentRouteText, setCurrentRouteText] = useState<string>(() =>
    typeof window !== 'undefined'
      ? `${window.location.pathname}${window.location.search}${window.location.hash}`
      : '/developer'
  );

  const refreshDiagnosticsList = useCallback(() => {
    const entries = window.__EAO_DIAGNOSTICS__?.getHistory() || [];
    setDiagnostics(entries);
  }, []);

  const runLiveProbes = useCallback(async () => {
    setProbing(true);
    try {
      const fsStart = performance.now();
      const firestoreOk = await checkFirestoreReachable(true);
      const firestoreMs = Math.round(performance.now() - fsStart);

      const srvStart = performance.now();
      let serverHealthOk = false;
      let serverMode: string | null = null;
      try {
        const res = await fetch('/api/health', { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as { ok?: boolean; mode?: string };
          serverHealthOk = Boolean(data?.ok);
          serverMode = data?.mode || 'express';
        }
      } catch {
        serverHealthOk = false;
      }
      const serverMs = Math.round(performance.now() - srvStart);

      setProbe({
        firestoreOk,
        firestoreMs,
        serverHealthOk,
        serverMode,
        serverMs,
        checkedAt: new Date().toLocaleTimeString(),
      });
    } finally {
      setProbing(false);
    }
  }, []);

  useEffect(() => {
    refreshDiagnosticsList();
    void runLiveProbes();
  }, [refreshDiagnosticsList, runLiveProbes]);

  const handleCopyValue = async (text: string, labelAr: string, labelEn: string) => {
    const ok = await copyTextSafely('AdminDeveloperPanel', text);
    onShowToast(
      ok
        ? isAr
          ? `تم نسخ ${labelAr}`
          : `Copied ${labelEn}`
        : isAr
          ? 'تعذّر النسخ للحافظة'
          : 'Could not copy to clipboard'
    );
  };

  const handleClearDiagnostics = () => {
    window.__EAO_DIAGNOSTICS__?.clearHistory();
    setDiagnostics([]);
    setExpandedLogId(null);
    onShowToast(
      isAr ? 'تم مسح سجل الأخطاء البرمجية بنجاح' : 'Runtime diagnostic log cleared'
    );
  };

  const handleReplayIntroLoader = () => {
    try {
      sessionStorage.removeItem('eao_intro_seen_v3');
      onShowToast(
        isAr
          ? 'تم تصفير ذاكرة شاشة العدسة الافتتاحية — أعد تحميل الموقع لمعاينتها'
          : 'Aperture intro flag cleared — reload site to preview'
      );
    } catch {
      onShowToast(isAr ? 'تعذّر الوصول لذاكرة الجلسة' : 'Session storage unavailable');
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const basePrefix = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const totalPhotos = portfolioSeries.reduce((acc, s) => acc + s.photos.length, 0);

  return (
    <div className="admin-panel-stack">
      {/* Live Health & Architecture Telemetry */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'تشخيص البنية السحابية والخادم المباشر'
                : 'Cloud, Router & Server Diagnostics'}
            </h3>
            <p>
              {isAr
                ? 'فحص فوري لاتصال Express SPA Fallback وقاعدة Cloud Firestore وجلسة المالك النشطة.'
                : 'Live inspection of Express SPA routing, Cloud Firestore reachability, and active owner credentials.'}
            </p>
          </div>
          <button
            type="button"
            className="admin-btn-secondary"
            onClick={() => void runLiveProbes()}
            disabled={probing}
          >
            <i
              className={`fas ${probing ? 'fa-spinner fa-spin' : 'fa-stethoscope'}`}
              aria-hidden="true"
            ></i>
            <span>{isAr ? 'إعادة الفحص الآن' : 'Re-run Live Probe'}</span>
          </button>
        </div>

        <div className="admin-kpi-strip">
          <div className="admin-kpi-cell">
            <span className="admin-kpi-label">
              {isAr ? 'خادم Express SPA' : 'Express SPA Server'}
            </span>
            <span className="admin-kpi-value" dir="ltr">
              {probe.serverHealthOk === null
                ? '...'
                : probe.serverHealthOk
                  ? `200 OK · ${probe.serverMs ?? 0}ms`
                  : 'Offline'}
            </span>
          </div>

          <div className="admin-kpi-cell">
            <span className="admin-kpi-label">
              {isAr ? 'اتصال Cloud Firestore' : 'Firestore REST Ping'}
            </span>
            <span className="admin-kpi-value" dir="ltr">
              {probe.firestoreOk === null
                ? '...'
                : probe.firestoreOk
                  ? `Live · ${probe.firestoreMs ?? 0}ms`
                  : 'Unreachable'}
            </span>
          </div>

          <div className="admin-kpi-cell">
            <span className="admin-kpi-label">
              {isAr ? 'الأخطاء المسجلة بالجلسة' : 'Runtime Logs'}
            </span>
            <span className="admin-kpi-value">{diagnostics.length}</span>
          </div>

          <div className="admin-kpi-cell">
            <span className="admin-kpi-label">
              {isAr ? 'الأرشيف المنشور' : 'Published Archive'}
            </span>
            <span className="admin-kpi-value">
              {portfolioSeries.length} / {totalPhotos}
            </span>
          </div>
        </div>

        <div className="admin-grouped-list">
          <div className="admin-grouped-row">
            <div className="admin-row-info">
              <strong>{isAr ? 'معرّف المشروع وقاعدة البيانات' : 'Firebase Project & Database'}</strong>
              <span className="admin-row-meta" dir="ltr">
                {firebaseConfig.projectId} · DB: {firebaseConfig.firestoreDatabaseId}
              </span>
            </div>
            <span className="admin-status-badge status-booked" dir="ltr">
              <i className="fas fa-database" aria-hidden="true"></i>
              <span>{probe.serverMode ? `mode:${probe.serverMode}` : 'firebase-sdk'}</span>
            </span>
          </div>

          <div className="admin-grouped-row">
            <div className="admin-row-info">
              <strong>{isAr ? 'المسار الحالي ومصادقة المالك' : 'Active Route & Owner Session'}</strong>
              <span className="admin-row-meta" dir="ltr">
                Route: {currentRouteText} · Auth: {user?.email || auth.currentUser?.email || '—'}
              </span>
            </div>
            <button
              type="button"
              className="admin-btn-ghost admin-btn-sm"
              onClick={() =>
                setCurrentRouteText(
                  `${window.location.pathname}${window.location.search}${window.location.hash}`
                )
              }
            >
              <i className="fas fa-sync" aria-hidden="true"></i>
              <span>{isAr ? 'تحديث المسار' : 'Sync URL'}</span>
            </button>
          </div>

          <div className="admin-grouped-row">
            <div className="admin-row-info">
              <strong>{isAr ? 'حالة الهوية السائلة والأقسام' : 'Active Theme & Layout Spec'}</strong>
              <span className="admin-row-meta" dir="ltr">
                Palette: {theme.paletteId} · Font: {theme.typographyId} · Rhythm: {theme.rhythmId} · Hidden:{' '}
                {layout.hiddenSections.length}
              </span>
            </div>
            {probe.checkedAt && (
              <span className="admin-row-meta" dir="ltr">
                Last probe: {probe.checkedAt}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Clean Route Entrypoints & Deep Links */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'نقاط الدخول ومسارات SPA النظيفة (بدون 404)'
                : 'SPA Route Entrypoints & Deep Links'}
            </h3>
            <p>
              {isAr
                ? 'جميع المسارات التالية مخدومة عبر Express Fallback وتفتح فواصل التطبيق دون إعادة تحميل خاطئ.'
                : 'All routes below are served with 200 OK by the Express fallback layer and preserve deep state.'}
            </p>
          </div>
        </div>

        <div className="admin-grouped-list">
          {ROUTE_SHORTCUTS.map((route) => {
            const fullUrl = `${origin}${basePrefix}${route.path}`;
            return (
              <div key={route.id} className="admin-grouped-row">
                <div className="admin-row-info">
                  <strong>{isAr ? route.titleAr : route.titleEn}</strong>
                  <p className="admin-row-sub">{isAr ? route.descAr : route.descEn}</p>
                  <code className="admin-dev-code-pill" dir="ltr">
                    {route.path}
                  </code>
                </div>

                <div className="admin-row-actions">
                  <button
                    type="button"
                    className="admin-btn-ghost admin-btn-sm"
                    onClick={() => void handleCopyValue(fullUrl, route.path, route.path)}
                  >
                    <i className="fas fa-copy" aria-hidden="true"></i>
                    <span>{isAr ? 'نسخ الرابط' : 'Copy URL'}</span>
                  </button>

                  {route.pin && onOpenClientSession && (
                    <button
                      type="button"
                      className="admin-btn-secondary admin-btn-sm"
                      onClick={() => onOpenClientSession(route.pin)}
                    >
                      <i className="fas fa-external-link-alt" aria-hidden="true"></i>
                      <span>{isAr ? 'فتح المعاينة' : 'Launch'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Runtime Diagnostics & Session Cache Controls */}
      <section className="admin-card-group">
        <div className="admin-card-group-head">
          <div>
            <h3>
              {isAr
                ? 'سجل تشخيص الأخطاء وأدوات الذاكرة المحلية'
                : 'Runtime Error Ledger & Session Cache'}
            </h3>
            <p>
              {isAr
                ? 'يعرض أي تحذيرات أو استثناءات التقطها ErrorBoundary أثناء الجلسة مع إمكانية النسخ أو التصفير.'
                : 'Real-time exceptions and guarded warnings captured by ErrorBoundary during this session.'}
            </p>
          </div>

          <div className="admin-inline-actions">
            <button
              type="button"
              className="admin-btn-ghost admin-btn-sm"
              onClick={handleReplayIntroLoader}
            >
              <i className="fas fa-camera" aria-hidden="true"></i>
              <span>{isAr ? 'تصفير عدسة الترحيب' : 'Reset Intro Loader'}</span>
            </button>

            <button
              type="button"
              className="admin-btn-ghost admin-btn-sm"
              onClick={refreshDiagnosticsList}
            >
              <i className="fas fa-redo" aria-hidden="true"></i>
              <span>{isAr ? 'تحديث السجل' : 'Refresh Logs'}</span>
            </button>

            {diagnostics.length > 0 && (
              <button
                type="button"
                className="admin-btn-danger admin-btn-sm"
                onClick={handleClearDiagnostics}
              >
                <i className="fas fa-trash-alt" aria-hidden="true"></i>
                <span>{isAr ? 'مسح السجل' : 'Clear Logs'}</span>
              </button>
            )}
          </div>
        </div>

        {diagnostics.length === 0 ? (
          <div className="admin-empty-box">
            <i className="fas fa-check-circle" aria-hidden="true"></i>
            <p>
              {isAr
                ? 'السجل نظيف تماماً — لم يتم رصد أي أخطاء وقت التشغيل في هذه الجلسة.'
                : 'Clean runtime — zero errors or uncaught rejections recorded in this session.'}
            </p>
          </div>
        ) : (
          <div className="admin-grouped-list">
            {diagnostics.map((item) => {
              const isExpanded = expandedLogId === item.id;
              return (
                <div key={item.id} className="admin-grouped-row admin-dev-log-row">
                  <div className="admin-row-info">
                    <div className="admin-inline-actions">
                      <span
                        className={`admin-status-badge ${
                          item.severity === 'warning' ? 'status-reviewed' : 'status-archived'
                        }`}
                        dir="ltr"
                      >
                        {item.severity.toUpperCase()} · {item.id}
                      </span>
                      <strong dir="ltr">
                        {item.module} :: {item.action}
                      </strong>
                    </div>
                    <p className="admin-row-sub" dir="ltr">
                      {item.message}
                    </p>
                    <span className="admin-row-meta" dir="ltr">
                      {new Date(item.timestamp).toLocaleString()}
                    </span>

                    {isExpanded && (item.stack || item.componentStack) && (
                      <pre className="admin-dev-stack" dir="ltr">
                        {item.stack || ''}
                        {item.componentStack ? `\n\nComponent Tree:\n${item.componentStack}` : ''}
                      </pre>
                    )}
                  </div>

                  <div className="admin-row-actions">
                    {(item.stack || item.componentStack) && (
                      <button
                        type="button"
                        className="admin-btn-ghost admin-btn-sm"
                        onClick={() =>
                          setExpandedLogId((prev) => (prev === item.id ? null : item.id))
                        }
                      >
                        <i
                          className={`fas ${isExpanded ? 'fa-chevron-up' : 'fa-code'}`}
                          aria-hidden="true"
                        ></i>
                        <span>{isAr ? 'التفاصيل' : 'Trace'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="admin-btn-secondary admin-btn-sm"
                      onClick={() =>
                        void handleCopyValue(
                          formatDiagnosticReport(item),
                          'تقرير الخطأ',
                          'Diagnostic Report'
                        )
                      }
                    >
                      <i className="fas fa-copy" aria-hidden="true"></i>
                      <span>{isAr ? 'نسخ' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
