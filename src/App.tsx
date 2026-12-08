import React, { useState, useEffect, useRef } from 'react';
import { Language, PhotoSeries } from './types';
import { getPhotoUrl } from './data/portfolioData';
import { ClientSession } from './data/clientPortalData';
import { Loader } from './components/Loader';
import { CustomCursor } from './components/CustomCursor';
import { Particles } from './components/Particles';
import { Navigation } from './components/Navigation';
import { Hero } from './components/Hero';
import { About } from './components/About';
import { Portfolio } from './components/Portfolio';
import { CVSection } from './components/CVSection';
import { ClientPortal } from './components/ClientPortal';
import { Mission } from './components/Mission';
import { Services } from './components/Services';
import { Contact } from './components/Contact';
import { PreselectedGenrePayload } from './components/contact/BookingInquiryForm';
import { Footer } from './components/Footer';
import { BackToTopLens } from './components/BackToTopLens';
import { CinemaLightbox } from './components/CinemaLightbox';
import { CVDossierModal } from './components/CVDossierModal';
import { PrintableCVSheet } from './components/cv/PrintableCVSheet';
import { ClientSessionRibbon } from './components/ClientSessionRibbon';
import { ClientPortalHeader } from './components/ClientPortalHeader';
import { AdminStudioModal, AdminTab } from './components/admin/AdminStudioModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useSiteCMS } from './context/SiteCMSContext';
import { SiteSectionId } from './types/cms';
import { safeRun } from './utils/errorDiagnostics';

const APP_BASE_PATH = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');

function getRelativeRoutePath(pathname: string): string {
  const raw = pathname || '/';
  let stripped = raw;
  if (APP_BASE_PATH && raw.toLowerCase().startsWith(APP_BASE_PATH.toLowerCase())) {
    stripped = raw.slice(APP_BASE_PATH.length) || '/';
  }
  const normalized = stripped.replace(/\/+$/, '') || '/';
  return normalized.startsWith('/') ? normalized : `/${normalized}`;
}

function buildAppHref(subRoute: string = '/'): string {
  const cleanSub = subRoute.startsWith('/') ? subRoute : `/${subRoute}`;
  if (cleanSub === '/') {
    return APP_BASE_PATH ? `${APP_BASE_PATH}/` : '/';
  }
  return `${APP_BASE_PATH}${cleanSub}`;
}

function resolveInitialLanguage(): Language {
  // Purge legacy persistent keys so old cached Arabic sessions never override the English default
  safeRun(
    'App.Locale',
    'purgeLegacyStorageKeys',
    () => {
      localStorage.removeItem('eao_lang');
      localStorage.removeItem('eao_locale_v2');
    },
    undefined,
    'warning'
  );

  // Allow explicit URL query override (?lang=ar or ?lang=en) for direct shareable links
  const queryLang = safeRun<Language | null>(
    'App.Locale',
    'readUrlLanguageParam',
    () => {
      const params = new URLSearchParams(window.location.search);
      const urlLang = params.get('lang');
      if (urlLang === 'ar' || urlLang === 'en') {
        sessionStorage.setItem('eao_session_lang', urlLang);
        return urlLang;
      }
      return null;
    },
    null,
    'warning'
  );
  if (queryLang) return queryLang;

  // Preserve manual toggle within the active browser tab session only
  const sessionLang = safeRun<Language | null>(
    'App.Locale',
    'readSessionLanguage',
    () => {
      const sessionSaved = sessionStorage.getItem('eao_session_lang');
      return sessionSaved === 'ar' || sessionSaved === 'en' ? sessionSaved : null;
    },
    null,
    'warning'
  );
  if (sessionLang) return sessionLang;

  // Default every fresh visit strictly to English for international audiences & NGOs
  return 'en';
}

export const App: React.FC = () => {
  const [currentLang, setCurrentLang] = useState<Language>(resolveInitialLanguage);
  const [lightboxSeries, setLightboxSeries] = useState<PhotoSeries | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number>(0);
  const [lightboxInitialMode, setLightboxInitialMode] = useState<'default' | 'exif' | 'wallart'>('default');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeClientSession, setActiveClientSession] = useState<ClientSession | null>(null);
  const [isCloudClientSession, setIsCloudClientSession] = useState<boolean>(false);
  const [clientFavorites, setClientFavorites] = useState<Record<string, boolean>>({});
  const [clientNotes, setClientNotes] = useState<Record<string, string>>({});
  const [clientRatings, setClientRatings] = useState<Record<string, number>>({});
  const [isClientIsolated, setIsClientIsolated] = useState<boolean>(false);
  const [isClientPortalOpen, setIsClientPortalOpen] = useState<boolean>(false);
  const [isCVDossierOpen, setIsCVDossierOpen] = useState<boolean>(false);
  const [isAdminStudioOpen, setIsAdminStudioOpen] = useState<boolean>(false);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('content');
  const [portalLaunchKey, setPortalLaunchKey] = useState<number>(0);
  const [preselectedBooking, setPreselectedBooking] = useState<PreselectedGenrePayload | null>(null);
  const preloadedUrlsRef = useRef<Set<string>>(new Set());

  const { cloudLoaded, layout, seo, portfolioSeries, getTranslation } = useSiteCMS();
  const activeDict = getTranslation(currentLang);
  const clientSelectedCount = Object.values(clientFavorites).filter(Boolean).length;

  useEffect(() => {
    if (!cloudLoaded) return;
    safeRun(
      'App.Locale',
      'applyDefaultCmsLanguage',
      () => {
        const hasUrlOverride = new URLSearchParams(window.location.search).get('lang');
        const hasSessionChoice = sessionStorage.getItem('eao_session_lang');
        if (!hasUrlOverride && !hasSessionChoice && (layout.defaultLang === 'ar' || layout.defaultLang === 'en')) {
          setCurrentLang(layout.defaultLang);
        }
      },
      undefined,
      'warning'
    );
  }, [cloudLoaded, layout.defaultLang]);

  // Sync document language, direction, and dynamic White-Label SEO metadata
  useEffect(() => {
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    document.body.setAttribute('dir', currentLang === 'ar' ? 'rtl' : 'ltr');

    const customTitle = (currentLang === 'ar' ? seo.siteTitleAr : seo.siteTitleEn) || activeDict.pageTitle;
    const customDesc = (currentLang === 'ar' ? seo.metaDescriptionAr : seo.metaDescriptionEn) || '';
    document.title = customTitle;

    const updateMeta = (selector: string, content: string, attrName: 'name' | 'property', attrVal: string) => {
      if (!content) return;
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, attrVal);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    updateMeta('meta[name="description"]', customDesc, 'name', 'description');
    updateMeta('meta[property="og:title"]', customTitle, 'property', 'og:title');
    updateMeta('meta[property="og:description"]', customDesc, 'property', 'og:description');
    if (seo.ogImageUrl) {
      updateMeta('meta[property="og:image"]', seo.ogImageUrl, 'property', 'og:image');
    }
  }, [
    currentLang,
    seo.siteTitleAr,
    seo.siteTitleEn,
    seo.metaDescriptionAr,
    seo.metaDescriptionEn,
    seo.ogImageUrl,
    activeDict.pageTitle,
  ]);

  // Listen for hash and pathname triggers: #portal?pin=..., /admin or /studio, #cv-dossier
  useEffect(() => {
    const handleNavigationRoutes = () => {
      safeRun(
        'App.Router',
        'handleNavigationRoutes',
        () => {
          const hash = (window.location.hash || '').toLowerCase();
          const path = getRelativeRoutePath(window.location.pathname).toLowerCase();

          const isDeveloperRoute =
            path === '/developer' ||
            path.startsWith('/developer/') ||
            path === '/admin/developer' ||
            hash.startsWith('#developer');

          const isLegacyStudioRoute =
            path === '/studio' || path.startsWith('/studio/') || hash.startsWith('#studio');

          const isAdminRoute =
            isDeveloperRoute ||
            isLegacyStudioRoute ||
            path === '/admin' ||
            path.startsWith('/admin/') ||
            hash.startsWith('#admin');

          if (isLegacyStudioRoute) {
            const subPath = path.startsWith('/studio/') ? path.slice('/studio'.length) : '';
            history.replaceState(null, '', `${buildAppHref(`/admin${subPath}`)}${window.location.search}`);
          }

          if (isAdminRoute) {
            const validTabs: AdminTab[] = [
              'content',
              'portfolio',
              'catalog',
              'cv',
              'bookings',
              'clients',
              'theme',
              'layout',
              'backups',
              'developer',
            ];
            let nextTab: AdminTab = 'content';
            if (isDeveloperRoute) {
              nextTab = 'developer';
            } else if (path.startsWith('/admin/')) {
              const seg = path.slice('/admin/'.length).split('/')[0] as AdminTab;
              if (validTabs.includes(seg)) nextTab = seg;
            }
            setAdminInitialTab(nextTab);
          }

          setIsAdminStudioOpen(isAdminRoute);

          if (!isAdminRoute) {
            const isCleanPortalPath =
              path === '/panel' ||
              path.startsWith('/panel/') ||
              path === '/portal' ||
              path.startsWith('/portal/') ||
              path === '/client' ||
              path.startsWith('/client/');

            if (hash.startsWith('#cv-dossier')) {
              setIsCVDossierOpen(true);
            } else if (
              isCleanPortalPath ||
              hash.startsWith('#panel') ||
              hash.startsWith('#client-portal') ||
              hash.startsWith('#portal')
            ) {
              setIsClientPortalOpen(true);
            }
          }
        },
        undefined,
        'warning'
      );
    };

    handleNavigationRoutes();
    window.addEventListener('hashchange', handleNavigationRoutes);
    window.addEventListener('popstate', handleNavigationRoutes);
    return () => {
      window.removeEventListener('hashchange', handleNavigationRoutes);
      window.removeEventListener('popstate', handleNavigationRoutes);
    };
  }, []);

  // Preload active CMS portfolio images in idle time without duplicate fetches
  useEffect(() => {
    let cancelled = false;
    let timerId: ReturnType<typeof globalThis.setTimeout> | undefined;
    let idleId: number | undefined;

    safeRun(
      'App.Preloader',
      'preloadPortfolioPhotos',
      () => {
        const urls: string[] = [];
        const safeSeries = Array.isArray(portfolioSeries) ? portfolioSeries : [];
        safeSeries.forEach((series) => {
          const photos = Array.isArray(series?.photos) ? series.photos : [];
          photos.forEach((photo) => {
            if (!photo?.file) return;
            const url = getPhotoUrl(series.folder, photo.file);
            if (url && !preloadedUrlsRef.current.has(url)) {
              preloadedUrlsRef.current.add(url);
              urls.push(url);
            }
          });
        });

        if (urls.length === 0) return;

        let qIdx = 0;
        const loadNext = () => {
          if (cancelled || qIdx >= urls.length) return;
          const img = new Image();
          img.src = urls[qIdx++];
          timerId = globalThis.setTimeout(loadNext, 40);
        };

        if (typeof window.requestIdleCallback === 'function') {
          idleId = window.requestIdleCallback(() => loadNext());
        } else {
          timerId = globalThis.setTimeout(loadNext, 200);
        }
      },
      undefined,
      'warning'
    );

    return () => {
      cancelled = true;
      if (timerId !== undefined) globalThis.clearTimeout(timerId);
      if (idleId !== undefined && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
    };
  }, [portfolioSeries]);

  const toggleLanguage = () => {
    setCurrentLang((prev) => {
      const next = prev === 'ar' ? 'en' : 'ar';
      safeRun(
        'App.Locale',
        'persistSessionLanguage',
        () => {
          sessionStorage.setItem('eao_session_lang', next);
        },
        undefined,
        'warning'
      );
      return next;
    });
  };

  const handleOpenLightbox = (
    series: PhotoSeries,
    photoIndex: number,
    mode: 'default' | 'exif' | 'wallart' = 'default'
  ) => {
    setLightboxSeries(series);
    setLightboxIndex(photoIndex);
    setLightboxInitialMode(mode);
  };

  const handleCloseLightbox = () => {
    setLightboxSeries(null);
    setLightboxInitialMode('default');
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 4000);
  };

  const handleSelectServiceForBooking = (genreId: string, serviceTitle: string) => {
    setPreselectedBooking((prev) => ({
      genreId,
      serviceTitle,
      tick: prev ? prev.tick + 1 : 1,
    }));
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    showToast(
      currentLang === 'ar'
        ? `تم تحديد الخدمة في نموذج الحجز أسفله: ${serviceTitle}`
        : `Service pre-selected in Booking Form: ${serviceTitle}`
    );
  };

  // Allows the photographer/admin to launch any client's live proofing portal in 1 click
  const handleOpenClientSessionFromAdmin = (pin: string) => {
    const trimmedPin = pin.trim();
    if (!trimmedPin) return;
    setActiveClientSession(null);
    setIsCloudClientSession(false);
    setClientFavorites({});
    setClientNotes({});
    setClientRatings({});
    setIsClientIsolated(false);
    setPortalLaunchKey((prev) => prev + 1);

    safeRun(
      'App.Router',
      'openClientSessionFromAdmin',
      () => {
        const path = getRelativeRoutePath(window.location.pathname).toLowerCase();
        const isWorkspacePath =
          path === '/admin' ||
          path.startsWith('/admin/') ||
          path === '/studio' ||
          path.startsWith('/studio/') ||
          path === '/developer' ||
          path.startsWith('/developer/');
        const basePath = isWorkspacePath ? buildAppHref('/') : window.location.pathname;
        const targetUrl = `${basePath}${window.location.search}#portal?pin=${encodeURIComponent(trimmedPin)}`;
        history.replaceState(null, '', targetUrl);
      },
      undefined,
      'warning'
    );

    setIsAdminStudioOpen(false);
    setIsClientPortalOpen(true);
  };

  return (
    <>
      {!isAdminStudioOpen && (
        <>
          <Loader currentLang={currentLang} />
          <CustomCursor />
          <Particles />

          {/* Persistent Client Session Status Ribbon ONLY when browsing public site (eliminates duplicate header) */}
          {activeClientSession && !isClientIsolated && (
            <ClientSessionRibbon
              currentLang={currentLang}
              session={activeClientSession}
              isIsolated={isClientIsolated}
              onToggleIsolated={() => setIsClientIsolated(!isClientIsolated)}
              onLockAndExit={() => {
                setActiveClientSession(null);
                setIsCloudClientSession(false);
                setClientFavorites({});
                setClientNotes({});
                setClientRatings({});
                setIsClientIsolated(false);
                setIsClientPortalOpen(false);
                showToast(
                  currentLang === 'ar' ? 'تم قفل جلسة العميل والخروج بأمان' : 'Client session locked'
                );
              }}
            />
          )}

          {activeClientSession && isClientIsolated ? (
            <ClientPortalHeader
              currentLang={currentLang}
              activeSession={activeClientSession}
              selectedCount={clientSelectedCount}
              onToggleLang={toggleLanguage}
              onToggleIsolated={() => setIsClientIsolated(false)}
              isIsolated={true}
              onLogout={() => {
                setActiveClientSession(null);
                setIsCloudClientSession(false);
                setClientFavorites({});
                setClientNotes({});
                setClientRatings({});
                setIsClientIsolated(false);
                setIsClientPortalOpen(false);
                showToast(currentLang === 'ar' ? 'تم قفل جلسة العميل والخروج بأمان' : 'Client session locked');
              }}
            />
          ) : (
            <ErrorBoundary scope="section" moduleName="Navigation" currentLang={currentLang}>
              <Navigation
                currentLang={currentLang}
                onToggleLang={toggleLanguage}
                onOpenCVDossier={() => setIsCVDossierOpen(true)}
                onOpenClientPortal={() => setIsClientPortalOpen(true)}
              />
            </ErrorBoundary>
          )}
        </>
      )}

      {!isAdminStudioOpen && (
      <main>
        {/* If in Isolated Client Mode, display only the Client Proofing Workspace */}
        {activeClientSession && isClientIsolated ? (
          <div className="isolated-client-view">
            <ErrorBoundary
              scope="section"
              moduleName="Client Portal"
              currentLang={currentLang}
              onReset={() => {
                setIsClientIsolated(false);
                setIsClientPortalOpen(false);
              }}
            >
              <ClientPortal
                currentLang={currentLang}
                onShowToast={showToast}
                onOpenLightbox={handleOpenLightbox}
                isIsolatedMode={true}
                onToggleIsolatedMode={setIsClientIsolated}
                sharedSession={activeClientSession}
                sharedIsCloudSession={isCloudClientSession}
                sharedFavorites={clientFavorites}
                sharedNotes={clientNotes}
                sharedRatings={clientRatings}
                onSessionStateChange={(session, isCloud) => {
                  setActiveClientSession(session);
                  if (typeof isCloud === 'boolean') setIsCloudClientSession(isCloud);
                  if (!session) {
                    setIsCloudClientSession(false);
                    setClientFavorites({});
                    setClientNotes({});
                    setClientRatings({});
                  }
                }}
                onFavoritesChange={setClientFavorites}
                onNotesChange={setClientNotes}
                onRatingsChange={setClientRatings}
                onClose={() => {
                  setIsClientIsolated(false);
                  setIsClientPortalOpen(false);
                }}
              />
            </ErrorBoundary>
          </div>
        ) : (
          /* Dynamic CMS-Controlled Public Website Layout */
          <>
            {(Array.isArray(layout.sectionOrder)
              ? layout.sectionOrder
              : (['hero', 'about', 'cv', 'portfolio', 'services', 'mission', 'contact'] as SiteSectionId[])
            )
              .filter(
                (sectionId) =>
                  !(Array.isArray(layout.hiddenSections) ? layout.hiddenSections : []).includes(
                    sectionId
                  )
              )
              .map((sectionId: SiteSectionId) => {
                switch (sectionId) {
                  case 'hero':
                    return (
                      <ErrorBoundary key="hero" scope="section" moduleName="Hero" currentLang={currentLang}>
                        <Hero currentLang={currentLang} />
                      </ErrorBoundary>
                    );
                  case 'about':
                    return (
                      <ErrorBoundary key="about" scope="section" moduleName="About" currentLang={currentLang}>
                        <About currentLang={currentLang} />
                      </ErrorBoundary>
                    );
                  case 'cv':
                    return (
                      <ErrorBoundary
                        key="cv"
                        scope="section"
                        moduleName="Curriculum Vitae"
                        currentLang={currentLang}
                      >
                        <CVSection
                          currentLang={currentLang}
                          onOpenFullDossier={() => setIsCVDossierOpen(true)}
                          onShowToast={showToast}
                        />
                      </ErrorBoundary>
                    );
                  case 'portfolio':
                    return (
                      <ErrorBoundary
                        key="portfolio"
                        scope="section"
                        moduleName="Portfolio Gallery"
                        currentLang={currentLang}
                      >
                        <Portfolio
                          currentLang={currentLang}
                          onOpenLightbox={handleOpenLightbox}
                          onShowToast={showToast}
                        />
                      </ErrorBoundary>
                    );
                  case 'mission':
                    return (
                      <ErrorBoundary key="mission" scope="section" moduleName="Mission" currentLang={currentLang}>
                        <Mission currentLang={currentLang} />
                      </ErrorBoundary>
                    );
                  case 'services':
                    return (
                      <ErrorBoundary key="services" scope="section" moduleName="Services" currentLang={currentLang}>
                        <Services
                          currentLang={currentLang}
                          onSelectService={handleSelectServiceForBooking}
                        />
                      </ErrorBoundary>
                    );
                  case 'contact':
                    return (
                      <ErrorBoundary
                        key="contact"
                        scope="section"
                        moduleName="Contact & Booking"
                        currentLang={currentLang}
                      >
                        <Contact
                          currentLang={currentLang}
                          onShowToast={showToast}
                          preselectedGenre={preselectedBooking}
                        />
                      </ErrorBoundary>
                    );
                  default:
                    return null;
                }
              })}
          </>
        )}
      </main>
      )}

      {/* Dedicated Client Portal Modal Workspace (Opened only on request) */}
      {isClientPortalOpen && !isClientIsolated && (
        <div className="portal-modal-overlay" role="dialog" aria-modal="true">
          <div className="portal-modal-dialog">
            <ErrorBoundary
              scope="modal"
              moduleName="Client Portal Modal"
              currentLang={currentLang}
              onReset={() => setIsClientPortalOpen(false)}
            >
              <ClientPortal
                key={portalLaunchKey}
                currentLang={currentLang}
                onShowToast={showToast}
                onOpenLightbox={handleOpenLightbox}
                isIsolatedMode={false}
                onToggleIsolatedMode={setIsClientIsolated}
                sharedSession={activeClientSession}
                sharedIsCloudSession={isCloudClientSession}
                sharedFavorites={clientFavorites}
                sharedNotes={clientNotes}
                sharedRatings={clientRatings}
                onSessionStateChange={(session, isCloud) => {
                  setActiveClientSession(session);
                  if (typeof isCloud === 'boolean') setIsCloudClientSession(isCloud);
                  if (!session) {
                    setIsCloudClientSession(false);
                    setClientFavorites({});
                    setClientNotes({});
                    setClientRatings({});
                  }
                }}
                onFavoritesChange={setClientFavorites}
                onNotesChange={setClientNotes}
                onRatingsChange={setClientRatings}
                onClose={() => {
                  setIsClientPortalOpen(false);
                  safeRun(
                    'App.Router',
                    'clearPortalRoute',
                    () => {
                      const path = getRelativeRoutePath(window.location.pathname).toLowerCase();
                      const hash = (window.location.hash || '').toLowerCase();
                      const isPortalPath =
                        path === '/panel' ||
                        path.startsWith('/panel/') ||
                        path === '/portal' ||
                        path.startsWith('/portal/') ||
                        path === '/client' ||
                        path.startsWith('/client/');
                      const isPortalHash =
                        hash.startsWith('#panel') ||
                        hash.startsWith('#client-portal') ||
                        hash.startsWith('#portal');
                      if (isPortalPath || isPortalHash) {
                        const params = new URLSearchParams(window.location.search);
                        params.delete('pin');
                        const nextSearch = params.toString() ? `?${params.toString()}` : '';
                        history.replaceState(null, '', `${buildAppHref('/')}${nextSearch}`);
                      }
                    },
                    undefined,
                    'warning'
                  );
                }}
              />
            </ErrorBoundary>
          </div>
        </div>
      )}

      {/* Dedicated Fullscreen CV Dossier Modal */}
      {isCVDossierOpen && (
        <ErrorBoundary
          scope="modal"
          moduleName="CV Dossier Modal"
          currentLang={currentLang}
          onReset={() => setIsCVDossierOpen(false)}
        >
          <CVDossierModal
            currentLang={currentLang}
            onClose={() => {
              setIsCVDossierOpen(false);
              safeRun(
                'App.Router',
                'clearCVHash',
                () => {
                  if (window.location.hash.startsWith('#cv-dossier')) {
                    history.replaceState(
                      null,
                      '',
                      window.location.pathname + window.location.search
                    );
                  }
                },
                undefined,
                'warning'
              );
            }}
            onShowToast={showToast}
          />
        </ErrorBoundary>
      )}

      {/* Luxe Studio OS Cloud Admin & Developer Panel (/admin, /developer, /studio, or #admin/#developer) */}
      {isAdminStudioOpen && (
        <ErrorBoundary
          scope="modal"
          moduleName="Luxe Studio OS"
          currentLang={currentLang}
          onReset={() => setIsAdminStudioOpen(false)}
        >
          <AdminStudioModal
            currentLang={currentLang}
            initialTab={adminInitialTab}
            onToggleLang={toggleLanguage}
            onShowToast={showToast}
            onOpenClientSession={handleOpenClientSessionFromAdmin}
            onClose={() => {
              setIsAdminStudioOpen(false);
              safeRun(
                'App.Router',
                'resetAdminRouteToRoot',
                () => {
                  const path = getRelativeRoutePath(window.location.pathname).toLowerCase();
                  const hash = (window.location.hash || '').toLowerCase();
                  if (
                    path === '/admin' ||
                    path.startsWith('/admin/') ||
                    path === '/studio' ||
                    path.startsWith('/studio/') ||
                    path === '/developer' ||
                    path.startsWith('/developer/') ||
                    hash.startsWith('#admin') ||
                    hash.startsWith('#studio') ||
                    hash.startsWith('#developer')
                  ) {
                    history.replaceState(null, '', `${buildAppHref('/')}${window.location.search}`);
                  }
                },
                undefined,
                'warning'
              );
            }}
          />
        </ErrorBoundary>
      )}

      {!isAdminStudioOpen && !isClientIsolated && (
        <ErrorBoundary scope="section" moduleName="Footer" currentLang={currentLang}>
          <Footer
            currentLang={currentLang}
            onOpenCVDossier={() => setIsCVDossierOpen(true)}
            onOpenClientPortal={() => setIsClientPortalOpen(true)}
          />
        </ErrorBoundary>
      )}

      <BackToTopLens
        currentLang={currentLang}
        hidden={
          isAdminStudioOpen ||
          isClientPortalOpen ||
          isCVDossierOpen ||
          Boolean(lightboxSeries)
        }
      />

      {!isAdminStudioOpen && lightboxSeries && (
        <ErrorBoundary
          scope="modal"
          moduleName="Cinema Lightbox & Wall Art"
          currentLang={currentLang}
          onReset={handleCloseLightbox}
        >
          <CinemaLightbox
            currentLang={currentLang}
            series={lightboxSeries}
            currentIndex={lightboxIndex}
            initialMode={lightboxInitialMode}
            onClose={handleCloseLightbox}
            onSelectPhoto={setLightboxIndex}
          />
        </ErrorBoundary>
      )}

      {!isAdminStudioOpen && <PrintableCVSheet currentLang={currentLang} />}

      {toastMessage && (
        <div className="toast-notice" role="alert">
          {toastMessage}
        </div>
      )}
    </>
  );
};

export default App;
