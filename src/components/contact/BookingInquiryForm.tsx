import React, { useEffect, useMemo, useState } from 'react';
import { Language } from '../../types';
import { useSiteCMS } from '../../context/SiteCMSContext';
import { submitBookingInquiry } from '../../services/cmsService';
import { safeRun } from '../../utils/errorDiagnostics';
import {
  DEFAULT_CATALOG_CONFIG,
  DEFAULT_LAYOUT_CONFIG,
  DEFAULT_SEO_CONFIG,
} from '../../types/cms';
import { LuxeSelectDropdown, LuxeSelectOption } from './LuxeSelectDropdown';

export interface PreselectedGenrePayload {
  genreId: string;
  serviceTitle?: string;
  tick: number;
}

interface BookingInquiryFormProps {
  currentLang: Language;
  onShowToast: (message: string) => void;
  preselectedGenre?: PreselectedGenrePayload | null;
}

export const BookingInquiryForm: React.FC<BookingInquiryFormProps> = ({
  currentLang,
  onShowToast,
  preselectedGenre,
}) => {
  const { getTranslation, seo, layout, catalog } = useSiteCMS();
  const t = getTranslation(currentLang);
  const isAr = currentLang === 'ar';
  const contactEmail = seo.contactEmail || DEFAULT_SEO_CONFIG.contactEmail;
  const waDigits = (seo.whatsappNumber || DEFAULT_SEO_CONFIG.whatsappNumber).replace(/[^\d]/g, '');
  const brandName = isAr
    ? layout.brandNameAr || DEFAULT_LAYOUT_CONFIG.brandNameAr
    : layout.brandNameEn || DEFAULT_LAYOUT_CONFIG.brandNameEn;

  const activeGenres = useMemo(() => {
    const visible = (catalog.coverageGenres || []).filter((item) => item.visible !== false);
    return visible.length > 0 ? visible : DEFAULT_CATALOG_CONFIG.coverageGenres;
  }, [catalog.coverageGenres]);

  const activeBudgets = useMemo(() => {
    const visible = (catalog.budgetTiers || []).filter((item) => item.visible !== false);
    return visible.length > 0 ? visible : DEFAULT_CATALOG_CONFIG.budgetTiers;
  }, [catalog.budgetTiers]);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    genre: activeGenres[0]?.id || 'humanitarian',
    budget: activeBudgets[1]?.id || activeBudgets[0]?.id || '800-2000',
    timeline: '',
    message: '',
  });
  const [submittingCloud, setSubmittingCloud] = useState(false);
  const [lastSubmittedSignature, setLastSubmittedSignature] = useState<string | null>(null);
  const [isGenreHighlighted, setIsGenreHighlighted] = useState(false);
  const [selectedServiceTitle, setSelectedServiceTitle] = useState<string | null>(null);

  // Sync selected genre/budget if Admin removes or hides a previously chosen tier
  useEffect(() => {
    if (!activeGenres.some((g) => g.id === formData.genre) && activeGenres[0]) {
      setFormData((prev) => ({ ...prev, genre: activeGenres[0].id }));
    }
  }, [activeGenres, formData.genre]);

  useEffect(() => {
    if (!activeBudgets.some((b) => b.id === formData.budget) && activeBudgets[0]) {
      setFormData((prev) => ({ ...prev, budget: activeBudgets[0].id }));
    }
  }, [activeBudgets, formData.budget]);

  // Smart Service-to-Booking pre-fill with visible service context & tactile highlight
  useEffect(() => {
    if (!preselectedGenre?.tick) return;
    const matchedGenre =
      activeGenres.find((g) => g.id === preselectedGenre.genreId) || activeGenres[0];
    const nextTitle = preselectedGenre.serviceTitle?.trim() || null;

    setSelectedServiceTitle(nextTitle);
    setFormData((prev) => {
      const nextGenreId = matchedGenre ? matchedGenre.id : prev.genre;
      const isBlankOrAutoPrefill =
        !prev.message.trim() ||
        prev.message.startsWith('طلب خدمة:') ||
        prev.message.startsWith('Service inquiry:');
      const starterBrief =
        nextTitle && isBlankOrAutoPrefill
          ? isAr
            ? `طلب خدمة: ${nextTitle} — `
            : `Service inquiry: ${nextTitle} — `
          : prev.message;
      return {
        ...prev,
        genre: nextGenreId,
        message: starterBrief,
      };
    });

    setIsGenreHighlighted(true);
    const timer = window.setTimeout(() => setIsGenreHighlighted(false), 1800);
    return () => window.clearTimeout(timer);
  }, [preselectedGenre, activeGenres, isAr]);

  const showAvailabilityStrip = layout.availabilityEnabled !== false;
  const availabilityCopy =
    (isAr ? layout.availabilityTextAr : layout.availabilityTextEn)?.trim() ||
    t.booking_availability_default;

  const genreDropdownOptions: LuxeSelectOption[] = useMemo(
    () =>
      activeGenres.map((item) => ({
        id: item.id,
        label: isAr ? item.labelAr : item.labelEn,
        description: isAr ? item.descriptionAr : item.descriptionEn,
      })),
    [activeGenres, isAr]
  );

  const budgetDropdownOptions: LuxeSelectOption[] = useMemo(
    () =>
      activeBudgets.map((item) => ({
        id: item.id,
        label: isAr ? item.labelAr : item.labelEn,
        badge: isAr ? item.priceTagAr : item.priceTagEn,
        description: isAr ? item.descriptionAr : item.descriptionEn,
      })),
    [activeBudgets, isAr]
  );

  const getGenreLabel = (key: string): string => {
    const found = activeGenres.find((item) => item.id === key) || activeGenres[0];
    if (!found) return key;
    return isAr ? found.labelAr : found.labelEn;
  };

  const getBudgetLabel = (key: string): string => {
    const found = activeBudgets.find((item) => item.id === key) || activeBudgets[0];
    if (!found) return isAr ? 'مرنة / وفق نطاق المهمة' : 'Flexible / Project-Based';
    const label = isAr ? found.labelAr : found.labelEn;
    const price = isAr ? found.priceTagAr : found.priceTagEn;
    return price ? `${price} (${label})` : label;
  };

  const dispatchExternalLink = (actionName: string, href: string): boolean => {
    return safeRun(
      'BookingInquiryForm',
      actionName,
      () => {
        const link = document.createElement('a');
        link.href = href;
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
  };

  const validateBookingForm = (): boolean => {
    const name = formData.name.trim();
    const email = formData.email.trim();
    const message = formData.message.trim();

    if (name.length < 2 || email.length < 5 || !email.includes('@') || message.length < 5) {
      onShowToast(
        isAr
          ? 'يرجى إدخال الاسم (حرفين على الأقل)، البريد الإلكتروني الصحيح، وموجز المهمة (5 أحرف على الأقل).'
          : 'Please enter your name (2+ chars), a valid email, and mission details (5+ chars).'
      );
      return false;
    }
    return true;
  };

  const getEffectiveServiceLabel = (genreId: string): string => {
    const genreLabel = getGenreLabel(genreId);
    if (selectedServiceTitle && selectedServiceTitle.toLowerCase() !== genreLabel.toLowerCase()) {
      return `${selectedServiceTitle} · ${genreLabel}`;
    }
    return genreLabel;
  };

  const persistLeadToCloud = async (): Promise<boolean> => {
    const signature = `${formData.name.trim()}|${formData.email.trim()}|${formData.message.trim()}|${formData.genre}|${formData.budget}|${selectedServiceTitle || ''}`;
    if (lastSubmittedSignature === signature) return true;

    try {
      await submitBookingInquiry({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || undefined,
        serviceType: getEffectiveServiceLabel(formData.genre),
        budget: getBudgetLabel(formData.budget),
        eventDate: formData.timeline.trim() || undefined,
        message: formData.message.trim(),
      });
      setLastSubmittedSignature(signature);
      return true;
    } catch {
      return false;
    }
  };

  const handleDirectCloudSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateBookingForm()) return;

    setSubmittingCloud(true);
    try {
      const saved = await persistLeadToCloud();
      if (saved) {
        onShowToast(
          isAr
            ? 'تم تسجيل طلب الحجز في نظام الاستوديو بنجاح! سنتواصل معك في أقرب وقت.'
            : 'Booking inquiry saved securely to our studio CRM! We will respond shortly.'
        );
        setSelectedServiceTitle(null);
        setFormData({
          name: '',
          email: '',
          phone: '',
          genre: activeGenres[0]?.id || 'humanitarian',
          budget: activeBudgets[1]?.id || activeBudgets[0]?.id || '800-2000',
          timeline: '',
          message: '',
        });
      } else {
        onShowToast(
          isAr
            ? 'تعذّر الحفظ السحابي حالياً، يمكنك الإرسال الفوري عبر واتساب أو البريد.'
            : 'Could not reach cloud inbox right now; please use WhatsApp or Email below.'
        );
      }
    } finally {
      setSubmittingCloud(false);
    }
  };

  const handleWhatsAppSubmit = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!validateBookingForm()) return;
    const { name, email, phone, genre, budget, timeline, message } = formData;

    void persistLeadToCloud();

    const text = isAr
      ? `*طلب حجز مهمة وتغطية بصرية — ${brandName}*\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `👤 *الاسم / الجهة:* ${name}\n` +
        `📧 *البريد:* ${email}\n` +
        `📱 *الهاتف:* ${phone || 'غير محدد'}\n` +
        `🎯 *الخدمة / النوع:* ${getEffectiveServiceLabel(genre)}\n` +
        `💰 *الميزانية:* ${getBudgetLabel(budget)}\n` +
        `🗓️ *التاريخ والمدة والموقع:* ${timeline || 'مرن'}\n` +
        `📝 *أهداف وتفاصيل المهمة:*\n${message}\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `_مرسل عبر المنصة الرسمية: ${brandName}_`
      : `*Mission Booking & Inquiry Brief — ${brandName}*\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `👤 *Name / Organization:* ${name}\n` +
        `📧 *Email:* ${email}\n` +
        `📱 *Phone / WhatsApp:* ${phone || 'Not specified'}\n` +
        `🎯 *Service / Genre:* ${getEffectiveServiceLabel(genre)}\n` +
        `💰 *Estimated Budget:* ${getBudgetLabel(budget)}\n` +
        `🗓️ *Timeline & Location:* ${timeline || 'Flexible'}\n` +
        `📝 *Mission Brief:*\n${message}\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `_Sent from ${brandName} Official Portfolio_`;

    const opened = dispatchExternalLink(
      'openWhatsAppBooking',
      `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`
    );

    onShowToast(
      opened
        ? isAr
          ? 'تم تسجيل الطلب وفتح واتساب مع موجز الحجز المنظم بنجاح!'
          : 'Inquiry archived & WhatsApp opened with your prefilled mission brief!'
        : isAr
        ? 'تم تسجيل الطلب في النظام؛ تعذّر فتح واتساب تلقائياً.'
        : 'Inquiry archived in system; could not launch WhatsApp automatically.'
    );
  };

  const handleEmailSubmit = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!validateBookingForm()) return;
    const { name, email, phone, genre, budget, timeline, message } = formData;

    void persistLeadToCloud();

    const subject = encodeURIComponent(
      isAr
        ? `طلب تغطية ومهمة بصرية من: ${name}`
        : `Visual Mission Inquiry from: ${name}`
    );

    const body = encodeURIComponent(
      `Name / Organization: ${name}\n` +
        `Email: ${email}\n` +
        `Phone: ${phone || 'N/A'}\n` +
        `Service / Genre: ${getEffectiveServiceLabel(genre)}\n` +
        `Budget: ${getBudgetLabel(budget)}\n` +
        `Timeline & Location: ${timeline || 'Flexible'}\n\n` +
        `Mission Details & Objectives:\n${message}\n\n` +
        `--- Sent via ${brandName} Portfolio ---`
    );

    const opened = dispatchExternalLink(
      'openEmailBooking',
      `mailto:${contactEmail}?subject=${subject}&body=${body}`
    );

    onShowToast(
      opened
        ? isAr
          ? 'تم تسجيل الطلب وتجهيز مسودة البريد الرسمي بنجاح!'
          : 'Inquiry archived & official email draft prepared!'
        : isAr
        ? `تم تسجيل الطلب؛ يمكنك أيضاً المراسلة على ${contactEmail}`
        : `Inquiry archived; you can also email ${contactEmail}`
    );
  };

  return (
    <div className="contact-form-container reveal active">
      <div className="form-unified-header">
        <div className="form-header-title">
          <i className="fas fa-calendar-check" aria-hidden="true"></i>
          <h4>{t.booking_form_title}</h4>
        </div>
        <span className="form-header-badge">{t.booking_form_badge}</span>
      </div>

      {showAvailabilityStrip && (
        <div className="booking-availability-pill" role="status">
          <span className="availability-live-dot" aria-hidden="true"></span>
          <span>{availabilityCopy}</span>
        </div>
      )}

      {selectedServiceTitle && (
        <div className="booking-selected-service-chip" role="status">
          <div className="selected-service-info">
            <i className="fas fa-sparkles" aria-hidden="true"></i>
            <span>
              <strong>{isAr ? 'الخدمة المختارة:' : 'Selected Service:'}</strong>{' '}
              {selectedServiceTitle}
            </span>
          </div>
          <button
            type="button"
            className="selected-service-clear"
            onClick={() => setSelectedServiceTitle(null)}
            aria-label={isAr ? 'إلغاء تحديد الخدمة' : 'Clear selected service'}
          >
            <i className="fas fa-times" aria-hidden="true"></i>
          </button>
        </div>
      )}

      <form
        className="contact-form-inner unified-booking-form"
        onSubmit={(e) => void handleDirectCloudSubmit(e)}
      >
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="bookingName">
              {t.form_name} <span className="text-accent">*</span>
            </label>
            <input
              type="text"
              id="bookingName"
              name="name"
              required
              placeholder={t.booking_name_placeholder}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="bookingEmail">
              {t.form_email} <span className="text-accent">*</span>
            </label>
            <input
              type="email"
              id="bookingEmail"
              name="email"
              required
              placeholder={t.booking_email_placeholder}
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="bookingPhone">{t.booking_phone_label}</label>
            <input
              type="tel"
              id="bookingPhone"
              name="phone"
              dir="ltr"
              placeholder="+249 ... / +1 ..."
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="bookingTimeline">{t.booking_timeline}</label>
            <input
              type="text"
              id="bookingTimeline"
              name="timeline"
              placeholder={t.booking_timeline_placeholder}
              value={formData.timeline}
              onChange={(e) => setFormData({ ...formData, timeline: e.target.value })}
            />
          </div>
        </div>

        <div className={`form-group ${isGenreHighlighted ? 'is-genre-highlighted' : ''}`}>
          <label id="bookingGenreLabel" htmlFor="bookingGenre">
            {t.booking_genre} <span className="text-accent">*</span>
          </label>
          <LuxeSelectDropdown
            id="bookingGenre"
            labelId="bookingGenreLabel"
            currentLang={currentLang}
            value={formData.genre}
            options={genreDropdownOptions}
            onChange={(nextGenre) => setFormData((prev) => ({ ...prev, genre: nextGenre }))}
            iconClass="fa-camera"
          />
        </div>

        <div className="form-group">
          <label id="bookingBudgetLabel" htmlFor="bookingBudget">
            {t.booking_budget}
          </label>
          <LuxeSelectDropdown
            id="bookingBudget"
            labelId="bookingBudgetLabel"
            currentLang={currentLang}
            value={formData.budget}
            options={budgetDropdownOptions}
            onChange={(nextBudget) => setFormData((prev) => ({ ...prev, budget: nextBudget }))}
            iconClass="fa-coins"
          />
        </div>

        <div className="form-group">
          <label htmlFor="bookingMessage">
            {t.booking_scope_label} <span className="text-accent">*</span>
          </label>
          <textarea
            id="bookingMessage"
            name="message"
            required
            rows={4}
            placeholder={t.booking_scope_placeholder}
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          ></textarea>
        </div>

        <div className="unified-form-actions">
          <button type="submit" className="btn btn-primary" disabled={submittingCloud}>
            <i
              className={`fas ${submittingCloud ? 'fa-spinner fa-spin' : 'fa-paper-plane'}`}
              aria-hidden="true"
            ></i>
            <span>{submittingCloud ? t.booking_submitting_btn : t.form_submit}</span>
          </button>

          {layout.featureSwitches?.showBookingWhatsappBtn !== false && (
            <button
              type="button"
              onClick={(e) => void handleWhatsAppSubmit(e)}
              className="btn btn-secondary-luxe btn-whatsapp-direct"
              title={t.btn_send_whatsapp}
            >
              <i className="fab fa-whatsapp" aria-hidden="true"></i>
              <span>{t.btn_send_whatsapp}</span>
            </button>
          )}

          {layout.featureSwitches?.showBookingEmailBtn !== false && (
            <button
              type="button"
              onClick={handleEmailSubmit}
              className="btn btn-secondary-luxe"
              title={t.booking_email_btn}
            >
              <i className="fas fa-envelope" aria-hidden="true"></i>
              <span>{t.booking_email_btn}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
