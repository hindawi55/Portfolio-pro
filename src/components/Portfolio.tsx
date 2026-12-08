import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FilterCategory, Language, PhotoSeries } from '../types';
import { getPhotoUrl } from '../data/portfolioData';
import { useSiteCMS } from '../context/SiteCMSContext';
import { FALLBACK_IMAGE_URL } from '../utils/assets';
import { safeRun } from '../utils/errorDiagnostics';

interface PortfolioProps {
  currentLang: Language;
  onOpenLightbox: (
    series: PhotoSeries,
    photoIndex: number,
    mode?: 'default' | 'exif' | 'wallart'
  ) => void;
  onShowToast?: (message: string) => void;
}

export const Portfolio: React.FC<PortfolioProps> = ({
  currentLang,
  onOpenLightbox,
  onShowToast,
}) => {
  const [activeFilter, setActiveFilter] = useState<FilterCategory>('all');
  const [seriesActiveIndex, setSeriesActiveIndex] = useState<Record<string, number>>({});
  const [inlineExifSeriesId, setInlineExifSeriesId] = useState<string | null>(null);
  const [canScrollFiltersMore, setCanScrollFiltersMore] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const handledDeepLinkRef = useRef<string | null>(null);
  const { portfolioSeries, catalog, layout, getTranslation } = useSiteCMS();
  const t = getTranslation(currentLang);
  const showWallArt = layout.featureSwitches?.showWallArtSimulator !== false;
  const showExif = layout.featureSwitches?.showExifMetadata !== false;
  const showShare = layout.featureSwitches?.showPortfolioShareBtn !== false;

  const visibleCategories = useMemo(
    () => (catalog.portfolioCategories || []).filter((cat) => cat.visible !== false),
    [catalog.portfolioCategories]
  );

  useEffect(() => {
    if (activeFilter !== 'all' && !visibleCategories.some((cat) => cat.id === activeFilter)) {
      setActiveFilter('all');
    }
  }, [activeFilter, visibleCategories]);

  const updateFilterScrollCue = useCallback(() => {
    const el = filterRef.current;
    if (!el) return;
    const hasOverflow = el.scrollWidth - el.clientWidth > 12;
    if (!hasOverflow) {
      setCanScrollFiltersMore(false);
      return;
    }
    const maxScroll = el.scrollWidth - el.clientWidth;
    const scrolled = Math.abs(el.scrollLeft);
    setCanScrollFiltersMore(scrolled < maxScroll - 10);
  }, []);

  useEffect(() => {
    updateFilterScrollCue();
    window.addEventListener('resize', updateFilterScrollCue, { passive: true });
    return () => window.removeEventListener('resize', updateFilterScrollCue);
  }, [updateFilterScrollCue, visibleCategories, currentLang]);

  // Shareable Deep-Link resolution: ?series=<id>&photo=<1-based-index>
  useEffect(() => {
    safeRun(
      'Portfolio.DeepLink',
      'resolveSeriesDeepLink',
      () => {
        const params = new URLSearchParams(window.location.search);
        const seriesParam = params.get('series');
        if (!seriesParam) return;
        const deepLinkKey = `${seriesParam}|${params.get('photo') || ''}`;
        if (handledDeepLinkRef.current === deepLinkKey) return;

        const safeSeriesList = Array.isArray(portfolioSeries) ? portfolioSeries : [];
        const targetSeries = safeSeriesList.find(
          (item) => item && item.visible !== false && item.id === seriesParam
        );
        if (!targetSeries) return;

        handledDeepLinkRef.current = deepLinkKey;
        setActiveFilter('all');

        const targetPhotos = Array.isArray(targetSeries.photos) ? targetSeries.photos : [];
        const photoRaw = Number(params.get('photo'));
        if (
          Number.isFinite(photoRaw) &&
          photoRaw >= 1 &&
          targetPhotos.length > 0
        ) {
          const clampedIdx = Math.min(Math.floor(photoRaw) - 1, targetPhotos.length - 1);
          setSeriesActiveIndex((prev) => ({ ...prev, [targetSeries.id]: clampedIdx }));
        }

        window.setTimeout(() => {
          const cardEl = document.getElementById(targetSeries.id);
          if (cardEl) {
            cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 120);
      },
      undefined,
      'warning'
    );
  }, [portfolioSeries]);

  const handleScrollFiltersHint = () => {
    const el = filterRef.current;
    if (!el) return;
    const delta = currentLang === 'ar' ? -140 : 140;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handleShareSeries = async (series: PhotoSeries, currentIndex: number) => {
    const isAr = currentLang === 'ar';
    const url = `${window.location.origin}${window.location.pathname}?series=${encodeURIComponent(
      series.id
    )}&photo=${currentIndex + 1}`;
    const seriesTitle = isAr ? series.titleAr : series.titleEn;

    try {
      const canNativeShare =
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof window !== 'undefined' &&
        window.matchMedia('(pointer: coarse)').matches;

      if (canNativeShare) {
        await navigator.share({
          title: seriesTitle,
          url,
        });
        return;
      }

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
        onShowToast?.(
          isAr
            ? `تم نسخ رابط السلسلة (${seriesTitle}) بنجاح!`
            : `Direct link copied for "${seriesTitle}"!`
        );
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }

    // Clipboard fallback for non-secure contexts
    try {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      onShowToast?.(
        isAr
          ? `تم نسخ رابط السلسلة (${seriesTitle}) بنجاح!`
          : `Direct link copied for "${seriesTitle}"!`
      );
    } catch {
      onShowToast?.(
        isAr ? 'تعذّر نسخ الرابط تلقائياً.' : 'Unable to copy link automatically.'
      );
    }
  };

  const getActiveIndex = (seriesId: string) => seriesActiveIndex[seriesId] || 0;

  const handleSelectPhoto = (seriesId: string, index: number, max: number) => {
    let nextIndex = index;
    if (nextIndex < 0) nextIndex = max - 1;
    if (nextIndex >= max) nextIndex = 0;
    setSeriesActiveIndex((prev) => ({ ...prev, [seriesId]: nextIndex }));
  };

  const safeSeriesList = Array.isArray(portfolioSeries) ? portfolioSeries : [];
  const filteredSeries = safeSeriesList.filter((series) => {
    if (!series || series.visible === false) return false;
    if (activeFilter === 'all') return true;
    const safeTags = Array.isArray(series.tags) ? series.tags : [];
    return series.category === activeFilter || safeTags.includes(activeFilter);
  });

  return (
    <section className="section portfolio" id="portfolio">
      <div className="section-header reveal active">
        <div className="section-label">{t.portfolio_label}</div>
        <h2 className="section-title">{t.portfolio_title}</h2>
        <p className="section-desc">{t.portfolio_desc}</p>
      </div>

      {/* Filter Tabs with subtle horizontal scroll hint on mobile */}
      <div className="portfolio-filter-shell reveal active">
        <div
          ref={filterRef}
          className="portfolio-filter"
          role="group"
          aria-label={t.portfolio_title}
          onScroll={updateFilterScrollCue}
        >
          <button
            type="button"
            className={`filter-btn ${activeFilter === 'all' ? 'active' : ''}`}
            aria-pressed={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          >
            {t.filter_all}
          </button>
          {visibleCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`filter-btn ${activeFilter === cat.id ? 'active' : ''}`}
              aria-pressed={activeFilter === cat.id}
              onClick={() => setActiveFilter(cat.id)}
            >
              {currentLang === 'ar' ? cat.labelAr : cat.labelEn}
            </button>
          ))}
        </div>
        {canScrollFiltersMore && (
          <button
            type="button"
            className="portfolio-filter-hint"
            onClick={handleScrollFiltersHint}
            aria-label={currentLang === 'ar' ? 'عرض المزيد من التصنيفات' : 'Scroll categories'}
          >
            <i className="fas fa-chevron-right" aria-hidden="true"></i>
          </button>
        )}
      </div>

      {/* Series Cards Container */}
      <div className="portfolio-series-container" id="portfolioSeriesContainer">
        {filteredSeries.length === 0 && (
          <div className="portfolio-empty-state" role="status">
            <i className="fas fa-images" aria-hidden="true"></i>
            <p>{t.portfolio_empty_category}</p>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setActiveFilter('all')}
            >
              {t.filter_all}
            </button>
          </div>
        )}
        {filteredSeries.map((series) => {
          const safePhotos = Array.isArray(series.photos) ? series.photos : [];
          const safeMax = safePhotos.length;
          const currentIndex = safeMax > 0 ? Math.min(getActiveIndex(series.id), safeMax - 1) : 0;
          const currentPhoto = safeMax > 0 ? safePhotos[currentIndex] || safePhotos[0] : null;
          const photoUrl = currentPhoto ? getPhotoUrl(series.folder, currentPhoto.file) : '';
          const caption = currentPhoto
            ? currentLang === 'ar'
              ? currentPhoto.captionAr
              : currentPhoto.captionEn
            : '';
          const title = currentLang === 'ar' ? series.titleAr : series.titleEn;
          const subtitle = currentLang === 'ar' ? series.subtitleAr : series.subtitleEn;
          const location = currentLang === 'ar' ? series.locationAr : series.locationEn;

          return (
            <article key={series.id} className="series-card reveal active" id={series.id}>
              {/* Series Header */}
              <div className="series-header">
                <span className="series-number">{series.number}</span>
                <h3 className="series-title">{title}</h3>
                <p className="series-subtitle">{subtitle}</p>
                <div className="series-meta-strip">
                  <span className="series-meta-item">
                    <i className="fas fa-map-marker-alt"></i>
                    <span className="series-meta-loc">{location}</span>
                  </span>
                  <span className="series-meta-item">
                    <i className="far fa-calendar-alt"></i>
                    <span>{series.date}</span>
                  </span>
                  <span className="series-meta-item">
                    <i className="fas fa-camera"></i>
                    <span className="series-meta-count">
                      {safeMax} {t.photos_count_suffix}
                    </span>
                  </span>
                </div>
              </div>

              {!currentPhoto ? (
                <div className="series-viewer-stage series-empty-stage">
                  <span>{t.portfolio_empty_photos}</span>
                </div>
              ) : (
                <>
                  {/* Main Viewing Stage */}
                  <div className="series-viewer-stage">
                    <img
                      className="series-main-img"
                      src={photoUrl}
                      alt={caption}
                      loading="eager"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const target = e.currentTarget;
                        target.onerror = null;
                        target.src = FALLBACK_IMAGE_URL;
                      }}
                    />
                  </div>

                  {/* Dedicated Pro Photo Action Toolbar */}
                  <div className="series-photo-actionbar" onClick={(e) => e.stopPropagation()}>
                    <div className="photo-action-capsule">
                      {showWallArt && (
                        <>
                          <button
                            type="button"
                            className="actionbar-btn btn-tool-wallart"
                            onClick={() => onOpenLightbox(series, currentIndex, 'wallart')}
                            title={
                              currentLang === 'ar'
                                ? 'معاينة كلوحة جدارية في صالة معيشة فاخرة'
                                : 'Preview as framed wall art'
                            }
                          >
                            <i className="fas fa-couch"></i>
                            <span>{t.portfolio_wallart_btn}</span>
                          </button>
                          <div className="actionbar-divider"></div>
                        </>
                      )}

                      {showExif && (
                        <>
                          <button
                            type="button"
                            className={`actionbar-btn btn-tool-exif ${
                              inlineExifSeriesId === series.id ? 'active' : ''
                            }`}
                            onClick={() =>
                              setInlineExifSeriesId((prev) => (prev === series.id ? null : series.id))
                            }
                            title={
                              currentLang === 'ar'
                                ? 'بيانات الكاميرا والعدسة EXIF (عرض فوري)'
                                : 'Toggle camera EXIF metadata'
                            }
                            aria-expanded={inlineExifSeriesId === series.id}
                          >
                            <i className="fas fa-camera"></i>
                            <span>{t.portfolio_exif_btn}</span>
                          </button>
                          <div className="actionbar-divider"></div>
                        </>
                      )}

                      {showShare && (
                        <>
                          <button
                            type="button"
                            className="actionbar-btn actionbar-btn-icon btn-tool-share"
                            onClick={() => void handleShareSeries(series, currentIndex)}
                            title={t.portfolio_share_btn}
                            aria-label={t.portfolio_share_btn}
                          >
                            <i className="fas fa-share-alt" aria-hidden="true"></i>
                          </button>
                          <div className="actionbar-divider"></div>
                        </>
                      )}

                      <button
                        type="button"
                        className="actionbar-btn actionbar-btn-icon btn-tool-expand"
                        onClick={() => onOpenLightbox(series, currentIndex)}
                        title={t.fullscreen_title}
                        aria-label={t.fullscreen_title}
                      >
                        <i className="fas fa-expand"></i>
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* Inline Collapsible Technical EXIF Panel */}
              {currentPhoto && showExif && inlineExifSeriesId === series.id && (
                <div className="series-inline-exif-drawer" role="region" aria-label="Camera EXIF">
                  <div className="inline-exif-header">
                    <div className="inline-exif-title">
                      <i className="fas fa-camera-retro text-gold"></i>
                      <span>{t.portfolio_exif_title}</span>
                    </div>
                    <button
                      type="button"
                      className="inline-exif-close"
                      onClick={() => setInlineExifSeriesId(null)}
                      aria-label="Close EXIF"
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                  <div className="inline-exif-grid">
                    <div className="inline-exif-item">
                      <span className="inline-exif-label">
                        <i className="fas fa-camera"></i>
                        {t.portfolio_exif_camera}
                      </span>
                      <span className="inline-exif-val">
                        {currentPhoto.camera || t.portfolio_exif_empty}
                      </span>
                    </div>
                    <div className="inline-exif-item">
                      <span className="inline-exif-label">
                        <i className="fas fa-circle-notch"></i>
                        {t.portfolio_exif_lens}
                      </span>
                      <span className="inline-exif-val">
                        {currentPhoto.lens || t.portfolio_exif_empty}
                      </span>
                    </div>
                    <div className="inline-exif-item">
                      <span className="inline-exif-label">
                        <i className="fas fa-sliders-h"></i>
                        {t.portfolio_exif_exposure}
                      </span>
                      <span className="inline-exif-val">
                        {currentPhoto.settings || t.portfolio_exif_empty}
                      </span>
                    </div>
                    <div className="inline-exif-item">
                      <span className="inline-exif-label">
                        <i className="fas fa-map-marker-alt"></i>
                        {t.portfolio_exif_location}
                      </span>
                      <span className="inline-exif-val">
                        {currentLang === 'ar'
                          ? currentPhoto.locationAr || series.locationAr
                          : currentPhoto.locationEn || series.locationEn}
                      </span>
                    </div>
                    {((currentLang === 'ar' && currentPhoto.contextNoteAr) ||
                      (currentLang === 'en' && currentPhoto.contextNoteEn)) && (
                      <div className="inline-exif-note-box">
                        <i className="fas fa-info-circle text-gold"></i>
                        <span>
                          {currentLang === 'ar'
                            ? currentPhoto.contextNoteAr
                            : currentPhoto.contextNoteEn}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {currentPhoto && (
                <>
                  {/* Series Navigation Controls */}
                  <div className="series-controls">
                    <button
                      className="btn-series-nav btn-prev"
                      onClick={() =>
                        handleSelectPhoto(series.id, currentIndex - 1, safeMax)
                      }
                      aria-label={t.btn_prev}
                    >
                      <i
                        className={`fas ${
                          currentLang === 'ar' ? 'fa-arrow-right' : 'fa-arrow-left'
                        }`}
                      ></i>
                      <span className="nav-text">{t.btn_prev}</span>
                    </button>
                    <div className="series-counter-big">
                      <span className="current-num">
                        {String(currentIndex + 1).padStart(2, '0')}
                      </span>{' '}
                      /{' '}
                      <span className="total-num">
                        {String(safeMax).padStart(2, '0')}
                      </span>
                    </div>
                    <button
                      className="btn-series-nav btn-next"
                      onClick={() =>
                        handleSelectPhoto(series.id, currentIndex + 1, safeMax)
                      }
                      aria-label={t.btn_next}
                    >
                      <span className="nav-text">{t.btn_next}</span>
                      <i
                        className={`fas ${
                          currentLang === 'ar' ? 'fa-arrow-left' : 'fa-arrow-right'
                        }`}
                      ></i>
                    </button>
                  </div>

                  {/* Filmstrip Thumbnails */}
                  <div
                    className="series-filmstrip"
                    role="tablist"
                    aria-label={title}
                  >
                    {safePhotos.map((photo, pIdx) => (
                      <button
                        type="button"
                        role="tab"
                        aria-selected={pIdx === currentIndex}
                        aria-label={
                          currentLang === 'ar'
                            ? photo.captionAr || `صورة ${pIdx + 1}`
                            : photo.captionEn || `Photo ${pIdx + 1}`
                        }
                        key={pIdx}
                        className={`series-thumb-item ${pIdx === currentIndex ? 'active' : ''}`}
                        onClick={() => handleSelectPhoto(series.id, pIdx, safeMax)}
                        title={currentLang === 'ar' ? photo.captionAr : photo.captionEn}
                      >
                        <img
                          className="series-thumb-img"
                          src={getPhotoUrl(series.folder, photo.file)}
                          alt={currentLang === 'ar' ? photo.captionAr : photo.captionEn}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const target = e.currentTarget;
                            target.onerror = null;
                            target.src = FALLBACK_IMAGE_URL;
                          }}
                        />
                      </button>
                    ))}
                  </div>

                  {/* Clean Typographic Caption Bar */}
                  <div className="series-caption-bar">
                    <div className="series-caption-info">
                      <span className="series-caption-idx">
                        {String(currentIndex + 1).padStart(2, '0')}
                      </span>
                      <span className="series-caption-line"></span>
                      <i className="fas fa-quote-right series-caption-quote"></i>
                      <span className="series-caption-text">{caption}</span>
                    </div>
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
