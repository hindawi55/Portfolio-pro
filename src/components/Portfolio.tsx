import React, { useState } from 'react';
import { FilterCategory, Language, PhotoSeries } from '../types';
import { getPhotoUrl } from '../data/portfolioData';
import { useSiteCMS } from '../context/SiteCMSContext';
import { FALLBACK_IMAGE_URL } from '../utils/assets';

interface PortfolioProps {
  currentLang: Language;
  onOpenLightbox: (
    series: PhotoSeries,
    photoIndex: number,
    mode?: 'default' | 'exif' | 'wallart'
  ) => void;
}

export const Portfolio: React.FC<PortfolioProps> = ({ currentLang, onOpenLightbox }) => {
  const [activeFilter, setActiveFilter] = useState<FilterCategory>('all');
  const [seriesActiveIndex, setSeriesActiveIndex] = useState<Record<string, number>>({});
  const [inlineExifSeriesId, setInlineExifSeriesId] = useState<string | null>(null);
  const { portfolioSeries, getTranslation } = useSiteCMS();
  const t = getTranslation(currentLang);

  const getActiveIndex = (seriesId: string) => seriesActiveIndex[seriesId] || 0;

  const handleSelectPhoto = (seriesId: string, index: number, max: number) => {
    let nextIndex = index;
    if (nextIndex < 0) nextIndex = max - 1;
    if (nextIndex >= max) nextIndex = 0;
    setSeriesActiveIndex((prev) => ({ ...prev, [seriesId]: nextIndex }));
  };

  const filteredSeries = portfolioSeries.filter((series) => {
    if (series.visible === false) return false;
    if (activeFilter === 'all') return true;
    return series.category === activeFilter || series.tags.includes(activeFilter);
  });

  return (
    <section className="section portfolio" id="portfolio">
      <div className="section-header reveal active">
        <div className="section-label">{t.portfolio_label}</div>
        <h2 className="section-title">{t.portfolio_title}</h2>
        <p className="section-desc">{t.portfolio_desc}</p>
      </div>

      {/* Filter Tabs */}
      <div className="portfolio-filter reveal active" role="group" aria-label={t.portfolio_title}>
        <button
          type="button"
          className={`filter-btn ${activeFilter === 'all' ? 'active' : ''}`}
          aria-pressed={activeFilter === 'all'}
          onClick={() => setActiveFilter('all')}
        >
          {t.filter_all}
        </button>
        <button
          type="button"
          className={`filter-btn ${activeFilter === 'humanitarian' ? 'active' : ''}`}
          aria-pressed={activeFilter === 'humanitarian'}
          onClick={() => setActiveFilter('humanitarian')}
        >
          {t.filter_humanitarian}
        </button>
        <button
          type="button"
          className={`filter-btn ${activeFilter === 'community' ? 'active' : ''}`}
          aria-pressed={activeFilter === 'community'}
          onClick={() => setActiveFilter('community')}
        >
          {t.filter_community}
        </button>
        <button
          type="button"
          className={`filter-btn ${activeFilter === 'documentary' ? 'active' : ''}`}
          aria-pressed={activeFilter === 'documentary'}
          onClick={() => setActiveFilter('documentary')}
        >
          {t.filter_documentary}
        </button>
        <button
          type="button"
          className={`filter-btn ${activeFilter === 'workshops' ? 'active' : ''}`}
          aria-pressed={activeFilter === 'workshops'}
          onClick={() => setActiveFilter('workshops')}
        >
          {t.filter_workshops}
        </button>
      </div>

      {/* Series Cards Container */}
      <div className="portfolio-series-container" id="portfolioSeriesContainer">
        {filteredSeries.length === 0 && (
          <div className="portfolio-empty-state" role="status">
            <i className="fas fa-images" aria-hidden="true"></i>
            <p>
              {currentLang === 'ar'
                ? 'لا توجد سلاسل مصوّرة ضمن هذا التصنيف حالياً.'
                : 'No photography series found in this category yet.'}
            </p>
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
          const safeMax = series.photos.length;
          const currentIndex = safeMax > 0 ? Math.min(getActiveIndex(series.id), safeMax - 1) : 0;
          const currentPhoto = safeMax > 0 ? series.photos[currentIndex] || series.photos[0] : null;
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
                      {series.photos.length} {t.photos_count_suffix}
                    </span>
                  </span>
                </div>
              </div>

              {!currentPhoto ? (
                <div className="series-viewer-stage series-empty-stage">
                  <span>
                    {currentLang === 'ar'
                      ? 'لا توجد صور منشورة في هذه السلسلة بعد.'
                      : 'No photographs published in this series yet.'}
                  </span>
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
                        <span>{currentLang === 'ar' ? 'جدارية' : 'Wall Art'}</span>
                      </button>

                      <div className="actionbar-divider"></div>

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
                        <span>EXIF</span>
                      </button>

                      <div className="actionbar-divider"></div>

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
              {currentPhoto && inlineExifSeriesId === series.id && (
                <div className="series-inline-exif-drawer" role="region" aria-label="Camera EXIF">
                  <div className="inline-exif-header">
                    <div className="inline-exif-title">
                      <i className="fas fa-camera-retro text-gold"></i>
                      <span>
                        {currentLang === 'ar'
                          ? 'البيانات التقنية للكادر (EXIF)'
                          : 'Technical Capture Data (EXIF)'}
                      </span>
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
                        {currentLang === 'ar' ? 'الكاميرا' : 'Camera'}
                      </span>
                      <span className="inline-exif-val">
                        {currentPhoto.camera || (currentLang === 'ar' ? 'غير مضمّن في الملف' : 'Not embedded')}
                      </span>
                    </div>
                    <div className="inline-exif-item">
                      <span className="inline-exif-label">
                        <i className="fas fa-circle-notch"></i>
                        {currentLang === 'ar' ? 'العدسة' : 'Lens'}
                      </span>
                      <span className="inline-exif-val">
                        {currentPhoto.lens || (currentLang === 'ar' ? 'غير مضمّن في الملف' : 'Not embedded')}
                      </span>
                    </div>
                    <div className="inline-exif-item">
                      <span className="inline-exif-label">
                        <i className="fas fa-sliders-h"></i>
                        {currentLang === 'ar' ? 'التعريض' : 'Exposure'}
                      </span>
                      <span className="inline-exif-val">
                        {currentPhoto.settings || (currentLang === 'ar' ? 'غير مضمّن في الملف' : 'Not embedded')}
                      </span>
                    </div>
                    <div className="inline-exif-item">
                      <span className="inline-exif-label">
                        <i className="fas fa-map-marker-alt"></i>
                        {currentLang === 'ar' ? 'الموقع' : 'Location'}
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
                        handleSelectPhoto(series.id, currentIndex - 1, series.photos.length)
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
                        {String(series.photos.length).padStart(2, '0')}
                      </span>
                    </div>
                    <button
                      className="btn-series-nav btn-next"
                      onClick={() =>
                        handleSelectPhoto(series.id, currentIndex + 1, series.photos.length)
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
                    {series.photos.map((photo, pIdx) => (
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
                        onClick={() => handleSelectPhoto(series.id, pIdx, series.photos.length)}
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
