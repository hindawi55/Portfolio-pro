import React, { useEffect, useState } from 'react';
import { Language } from '../../types';
import { ClientSession } from '../../data/clientPortalData';
import { BookingInquiryRecord } from '../../types/cms';
import { useSiteCMS } from '../../context/SiteCMSContext';
import { subscribeNewBookingCount, updateBookingInquiryStatus } from '../../services/cmsService';
import { AdminAuthGate } from './AdminAuthGate';
import { AdminThemePanel } from './AdminThemePanel';
import { AdminLayoutSeoPanel } from './AdminLayoutSeoPanel';
import { AdminBackupPanel } from './AdminBackupPanel';
import { AdminContentPanel } from './AdminContentPanel';
import { AdminPortfolioPanel } from './AdminPortfolioPanel';
import { AdminCVPanel } from './AdminCVPanel';
import { AdminBookingsPanel } from './AdminBookingsPanel';
import { AdminClientsPanel } from './AdminClientsPanel';
import { AdminCatalogPanel } from './AdminCatalogPanel';
import { AdminDeveloperPanel } from './AdminDeveloperPanel';
import { LanguageDualLabel } from '../LanguageDualLabel';

export type AdminTab =
  | 'content'
  | 'portfolio'
  | 'catalog'
  | 'cv'
  | 'bookings'
  | 'clients'
  | 'theme'
  | 'layout'
  | 'backups'
  | 'developer';

interface AdminStudioModalProps {
  currentLang: Language;
  initialTab?: AdminTab;
  onToggleLang: () => void;
  onClose: () => void;
  onShowToast: (message: string) => void;
  onOpenClientSession?: (pin: string) => void;
}

interface NavGroup {
  id: string;
  titleAr: string;
  titleEn: string;
  items: {
    id: AdminTab;
    icon: string;
    labelAr: string;
    labelEn: string;
  }[];
}

const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    id: 'content-media',
    titleAr: 'المحتوى والمعارض',
    titleEn: 'Content & Media',
    items: [
      {
        id: 'content',
        icon: 'fa-pen-nib',
        labelAr: 'التعديل الحر الشامل',
        labelEn: 'Free Content Editor',
      },
      {
        id: 'portfolio',
        icon: 'fa-images',
        labelAr: 'المعارض والصور و EXIF',
        labelEn: 'Portfolio & EXIF',
      },
      {
        id: 'catalog',
        icon: 'fa-tags',
        labelAr: 'الخدمات والأسعار والبطاقات',
        labelEn: 'Services, Pricing & Cards',
      },
      {
        id: 'cv',
        icon: 'fa-id-card',
        labelAr: 'السيرة الذاتية والعتاد',
        labelEn: 'CV & Field Gear',
      },
    ],
  },
  {
    id: 'client-ops',
    titleAr: 'العملاء والحجوزات',
    titleEn: 'Client Operations',
    items: [
      {
        id: 'bookings',
        icon: 'fa-inbox',
        labelAr: 'طلبات الحجز (CRM)',
        labelEn: 'Booking Inbox',
      },
      {
        id: 'clients',
        icon: 'fa-user-shield',
        labelAr: 'بوابة العملاء (Proofing)',
        labelEn: 'Client Proofing',
      },
    ],
  },
  {
    id: 'design-system',
    titleAr: 'الهوية والنظام',
    titleEn: 'Design & System',
    items: [
      {
        id: 'theme',
        icon: 'fa-palette',
        labelAr: 'التصميم والهندسة البصرية',
        labelEn: 'Design & Blueprint',
      },
      {
        id: 'layout',
        icon: 'fa-layer-group',
        labelAr: 'الهيكل، الأزرار و SEO',
        labelEn: 'Layout, Controls & SEO',
      },
      {
        id: 'backups',
        icon: 'fa-history',
        labelAr: 'النسخ الاحتياطي والاستنساخ',
        labelEn: 'Backups & Clone',
      },
      {
        id: 'developer',
        icon: 'fa-terminal',
        labelAr: 'المطور والتشخيص',
        labelEn: 'Developer Console',
      },
    ],
  },
];

export const AdminStudioModal: React.FC<AdminStudioModalProps> = ({
  currentLang,
  initialTab = 'content',
  onToggleLang,
  onClose,
  onShowToast,
  onOpenClientSession,
}) => {
  const { user, isAdmin, signOutAdmin } = useSiteCMS();
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [newBookingsCount, setNewBookingsCount] = useState<number>(0);
  const [bookingSessionDraft, setBookingSessionDraft] = useState<ClientSession | null>(null);

  const isAr = currentLang === 'ar';

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const handleCreateSessionFromBooking = async (inquiry: BookingInquiryRecord) => {
    const randomPin = String(Math.floor(100000 + Math.random() * 900000));
    const expiryIso = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const clientLabel = inquiry.organization
      ? `${inquiry.name} — ${inquiry.organization}`
      : inquiry.name;

    setBookingSessionDraft({
      pin: randomPin,
      clientNameAr: clientLabel,
      clientNameEn: clientLabel,
      projectTitleAr: inquiry.serviceType || 'تغطية توثيقية خاصة',
      projectTitleEn: inquiry.serviceType || 'Private Documentary Commission',
      date: inquiry.eventDate || new Date().getFullYear().toString(),
      statusAr: 'جاهز للاختيار والاعتماد النهائي',
      statusEn: 'Ready for Review & Proofing',
      expiryDate: expiryIso,
      totalPhotos: 0,
      packageSize: isAr ? '0 صور' : '0 frames',
      downloadUrl: '',
      photos: [],
    });

    // Automatically update booking inquiry status to 'booked' in CRM pipeline
    try {
      await updateBookingInquiryStatus(inquiry, 'booked', inquiry.adminNotes || (isAr ? 'تم تحويل الطلب إلى جلسة اعتماد عميل سحابية.' : 'Converted lead to secure client proofing session.'));
    } catch {
      // Non-fatal if offline
    }

    setActiveTab('clients');
    onShowToast(
      isAr
        ? `تم تجهيز جلسة للعميل ${inquiry.name} برمز #${randomPin} وتحويل الطلب إلى (تم الحجز)`
        : `Created client session #${randomPin} & moved inquiry to Booked`
    );
  };

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      setNewBookingsCount(0);
      return;
    }

    const unsubscribe = subscribeNewBookingCount(
      (count) => setNewBookingsCount(count),
      () => {
        // Non-fatal fallback if offline or listener drops
      }
    );

    return () => unsubscribe();
  }, [isAdmin]);

  return (
    <div
      className="admin-os-overlay"
      role="region"
      aria-label={isAr ? 'لوحة تحكم Luxe Studio OS' : 'Luxe Studio OS Admin Workspace'}
    >
      <div className="admin-os-shell">
        {!isAdmin ? (
          <AdminAuthGate
            currentLang={currentLang}
            onToggleLang={onToggleLang}
            onClose={onClose}
            onShowToast={onShowToast}
          />
        ) : (
          <>
            {/* Standalone Full-Screen Workspace Top Bar */}
            <header className="admin-os-topbar">
              <div className="admin-os-brand">
                <div className="admin-os-brand-icon">
                  <i className="fas fa-crown" aria-hidden="true"></i>
                </div>
                <div className="admin-os-brand-text">
                  <span className="admin-os-badge">LUXE STUDIO OS</span>
                  <h2>{isAr ? 'لوحة التحكم السحابية الشاملة' : 'Cloud Studio Control Panel'}</h2>
                </div>
              </div>

              <div className="admin-os-top-actions">
                <span className="admin-user-pill" title={user?.email || ''}>
                  <i className="fas fa-user-check" aria-hidden="true"></i>
                  <span>{user?.email?.split('@')[0] || 'Admin'}</span>
                </span>

                <button
                  type="button"
                  className="admin-btn-ghost admin-btn-sm"
                  onClick={onToggleLang}
                  aria-label={isAr ? 'Switch to English' : 'التبديل إلى العربية'}
                  title={isAr ? 'Switch to English' : 'التبديل إلى العربية'}
                >
                  <LanguageDualLabel currentLang={currentLang} />
                </button>

                <button
                  type="button"
                  className="admin-btn-ghost admin-btn-sm"
                  onClick={() => void signOutAdmin()}
                  title={isAr ? 'تسجيل الخروج' : 'Sign Out'}
                  aria-label={isAr ? 'تسجيل الخروج' : 'Sign Out'}
                >
                  <i className="fas fa-sign-out-alt" aria-hidden="true"></i>
                  <span className="admin-signout-label">
                    {isAr ? 'خروج' : 'Sign Out'}
                  </span>
                </button>

                <button
                  type="button"
                  className="admin-return-site-btn"
                  onClick={onClose}
                >
                  <i className="fas fa-home" aria-hidden="true"></i>
                  <span>{isAr ? 'العودة للموقع' : 'Return to Site'}</span>
                </button>
              </div>
            </header>

            {/* Body: 3-Group Sidebar Navigation + Active Module */}
            <div className="admin-os-body">
              <aside
                className="admin-os-sidebar"
                role="tablist"
                aria-label={isAr ? 'أقسام لوحة التحكم' : 'Admin Navigation'}
              >
                {ADMIN_NAV_GROUPS.map((group) => (
                  <div key={group.id} className="admin-nav-group">
                    <div className="admin-nav-group-label">
                      {isAr ? group.titleAr : group.titleEn}
                    </div>
                    <div className="admin-nav-group-items">
                      {group.items.map((item) => {
                        const active = activeTab === item.id;
                        const showBookingBadge = item.id === 'bookings' && newBookingsCount > 0;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            className={`admin-nav-item ${active ? 'active' : ''}`}
                            onClick={() => setActiveTab(item.id)}
                          >
                            <i className={`fas ${item.icon}`} aria-hidden="true"></i>
                            <span className="admin-nav-item-text">
                              {isAr ? item.labelAr : item.labelEn}
                            </span>
                            {showBookingBadge && (
                              <span
                                className="admin-nav-badge"
                                aria-label={
                                  isAr
                                    ? `${newBookingsCount} حجوزات جديدة`
                                    : `${newBookingsCount} new bookings`
                                }
                              >
                                {newBookingsCount}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </aside>

              <main className="admin-os-content">
                {activeTab === 'content' && (
                  <AdminContentPanel currentLang={currentLang} onShowToast={onShowToast} />
                )}
                {activeTab === 'portfolio' && (
                  <AdminPortfolioPanel currentLang={currentLang} onShowToast={onShowToast} />
                )}
                {activeTab === 'catalog' && (
                  <AdminCatalogPanel currentLang={currentLang} onShowToast={onShowToast} />
                )}
                {activeTab === 'cv' && (
                  <AdminCVPanel currentLang={currentLang} onShowToast={onShowToast} />
                )}
                {activeTab === 'bookings' && (
                  <AdminBookingsPanel
                    currentLang={currentLang}
                    onShowToast={onShowToast}
                    onCreateClientSession={handleCreateSessionFromBooking}
                  />
                )}
                {activeTab === 'clients' && (
                  <AdminClientsPanel
                    currentLang={currentLang}
                    onShowToast={onShowToast}
                    onOpenClientSession={onOpenClientSession}
                    draftSessionFromBooking={bookingSessionDraft}
                    onClearBookingDraft={() => setBookingSessionDraft(null)}
                  />
                )}
                {activeTab === 'theme' && (
                  <AdminThemePanel currentLang={currentLang} onShowToast={onShowToast} />
                )}
                {activeTab === 'layout' && (
                  <AdminLayoutSeoPanel currentLang={currentLang} onShowToast={onShowToast} />
                )}
                {activeTab === 'backups' && (
                  <AdminBackupPanel currentLang={currentLang} onShowToast={onShowToast} />
                )}
                {activeTab === 'developer' && (
                  <AdminDeveloperPanel
                    currentLang={currentLang}
                    onShowToast={onShowToast}
                    onOpenClientSession={onOpenClientSession}
                  />
                )}
              </main>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
