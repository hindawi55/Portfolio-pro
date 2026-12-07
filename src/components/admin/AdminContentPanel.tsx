import React, { useEffect, useMemo, useState } from 'react';
import { Language } from '../../types';
import { translations, TranslationDictionary } from '../../data/translations';
import { useSiteCMS } from '../../context/SiteCMSContext';
import { SiteContentOverrides } from '../../types/cms';
import { AdminPortraitStudioCard } from './AdminPortraitStudioCard';
import { AdminHeroBgCard } from './AdminHeroBgCard';

interface AdminContentPanelProps {
  currentLang: Language;
  onShowToast: (message: string) => void;
}

interface ContentGroup {
  id: string;
  labelAr: string;
  labelEn: string;
  keys: { key: keyof TranslationDictionary; labelAr: string; labelEn: string; multiline?: boolean }[];
}

const CONTENT_GROUPS: ContentGroup[] = [
  {
    id: 'header_hero',
    labelAr: 'الهيدر والقسم الافتتاحي (Header & Hero)',
    labelEn: 'Header & Hero Section',
    keys: [
      { key: 'pageTitle', labelAr: 'عنوان المتصفح الافتراضي', labelEn: 'Browser Page Title' },
      { key: 'langText', labelAr: 'تسمية زر تبديل اللغة', labelEn: 'Language Toggle Label' },
      { key: 'nav_home', labelAr: 'رابط الرئيسية', labelEn: 'Nav: Home' },
      { key: 'nav_about', labelAr: 'رابط عني', labelEn: 'Nav: About' },
      { key: 'nav_portfolio', labelAr: 'رابط الأعمال', labelEn: 'Nav: Works' },
      { key: 'nav_cv', labelAr: 'رابط السيرة الذاتية', labelEn: 'Nav: CV' },
      { key: 'nav_quick_cv', labelAr: 'زر ملف السيرة بالهيدر', labelEn: 'Navbar: Quick CV Button' },
      { key: 'nav_client_portal', labelAr: 'زر بوابة العملاء', labelEn: 'Navbar: Client Portal' },
      { key: 'nav_mission', labelAr: 'رابط الرسالة', labelEn: 'Nav: Mission' },
      { key: 'nav_services', labelAr: 'رابط الخدمات', labelEn: 'Nav: Services' },
      { key: 'nav_contact', labelAr: 'رابط التواصل', labelEn: 'Nav: Contact' },
      { key: 'nav_studio_subtitle', labelAr: 'وصف القائمة الجانبية للموبايل', labelEn: 'Mobile Drawer Subtitle' },
      { key: 'hero_label', labelAr: 'شارة الهيرو العلوية', labelEn: 'Hero Top Badge' },
      { key: 'hero_name_ar', labelAr: 'الجزء الأول من العنوان', labelEn: 'Hero Title Part 1' },
      { key: 'hero_name_en', labelAr: 'الجزء الثاني من العنوان', labelEn: 'Hero Title Part 2' },
      { key: 'hero_subtitle', labelAr: 'الوصف الافتتاحي', labelEn: 'Hero Subtitle', multiline: true },
      { key: 'btn_works', labelAr: 'زر الأعمال الرئيسي', labelEn: 'Primary CTA Button' },
      { key: 'btn_contact', labelAr: 'زر التواصل الثانوي', labelEn: 'Secondary CTA Button' },
      { key: 'scroll', labelAr: 'نص التمرير السفلي', labelEn: 'Scroll Indicator Text' },
      { key: 'loader_subtitle', labelAr: 'الوصف الفرعي لشاشة الإقلاع', labelEn: 'Loader Archive Subtitle' },
      { key: 'loader_status_stopping', labelAr: 'حالة الإقلاع (1)', labelEn: 'Loader Status (Stage 1)' },
      { key: 'loader_status_focus', labelAr: 'حالة الإقلاع (2)', labelEn: 'Loader Status (Stage 2)' },
      { key: 'loader_status_ready', labelAr: 'حالة الإقلاع (جاهز)', labelEn: 'Loader Status (Ready)' },
    ],
  },
  {
    id: 'about',
    labelAr: 'نبذة عن المصورة والإحصائيات (About)',
    labelEn: 'About, Portrait & Stats',
    keys: [
      { key: 'about_label', labelAr: 'وسم القسم', labelEn: 'Section Label' },
      { key: 'about_title', labelAr: 'عنوان القسم', labelEn: 'Section Title' },
      { key: 'about_desc', labelAr: 'وصف القسم', labelEn: 'Section Description', multiline: true },
      { key: 'arch_name', labelAr: 'اسم التوثيق أسفل البورتريه', labelEn: 'Portrait Colophon Name' },
      { key: 'arch_role', labelAr: 'التخصص أسفل البورتريه', labelEn: 'Portrait Colophon Role' },
      { key: 'arch_code_prefix', labelAr: 'بادئة الأرشيف (مثال EAO)', labelEn: 'Archive Code Prefix' },
      { key: 'arch_code_num', labelAr: 'رقم الأرشيف (مثال ARCHIVE 01)', labelEn: 'Archive Code Number' },
      { key: 'about_heading', labelAr: 'العنوان الفرعي', labelEn: 'Bio Heading' },
      { key: 'about_p1', labelAr: 'الفقرة الأولى', labelEn: 'Bio Paragraph 1', multiline: true },
      { key: 'about_p2', labelAr: 'الفقرة الثانية', labelEn: 'Bio Paragraph 2', multiline: true },
      { key: 'stat_years_val', labelAr: 'رقم سنوات الخبرة', labelEn: 'Stat: Years Number' },
      { key: 'stat_years', labelAr: 'تسمية سنوات الخبرة', labelEn: 'Stat: Years Label' },
      { key: 'stat_projects_val', labelAr: 'رقم المشاريع المنجزة', labelEn: 'Stat: Projects Number' },
      { key: 'stat_projects', labelAr: 'تسمية المشاريع', labelEn: 'Stat: Projects Label' },
      { key: 'stat_workshops_val', labelAr: 'رقم الورش التدريبية', labelEn: 'Stat: Workshops Number' },
      { key: 'stat_workshops', labelAr: 'تسمية الورش', labelEn: 'Stat: Workshops Label' },
      { key: 'about_focus_btn', labelAr: 'زر عزل العدسة f/1.4', labelEn: 'Lens Focus Button (f/1.4)' },
      { key: 'about_focus_reset_btn', labelAr: 'زر إعادة ضبط العدسة f/2.8', labelEn: 'Lens Reset Button (f/2.8)' },
      { key: 'about_film_label', labelAr: 'تسمية شريط الفيلم', labelEn: 'Film Strip Label' },
      { key: 'about_film_color', labelAr: 'خيار الألوان', labelEn: 'Film Option: Color' },
      { key: 'about_film_mono', labelAr: 'خيار الأبيض والأسود', labelEn: 'Film Option: B&W' },
    ],
  },
  {
    id: 'portfolio_cv',
    labelAr: 'المعرض والسيرة الذاتية (Portfolio & CV)',
    labelEn: 'Portfolio & CV Section',
    keys: [
      { key: 'cv_label', labelAr: 'وسم السيرة الذاتية', labelEn: 'CV Label' },
      { key: 'cv_title', labelAr: 'عنوان السيرة الذاتية', labelEn: 'CV Title' },
      { key: 'cv_desc', labelAr: 'وصف السيرة الذاتية', labelEn: 'CV Description', multiline: true },
      { key: 'cv_tab_statement', labelAr: 'تبويب السيرة: البيان الفني', labelEn: 'CV Tab: Statement' },
      { key: 'cv_tab_exhibitions', labelAr: 'تبويب السيرة: المعارض', labelEn: 'CV Tab: Exhibitions' },
      { key: 'cv_tab_awards', labelAr: 'تبويب السيرة: الجوائز', labelEn: 'CV Tab: Awards' },
      { key: 'cv_tab_gear', labelAr: 'تبويب السيرة: العتاد', labelEn: 'CV Tab: Field Gear' },
      { key: 'cv_tab_clients', labelAr: 'تبويب السيرة: الشركاء', labelEn: 'CV Tab: Partners' },
      { key: 'btn_download_cv', labelAr: 'زر تحميل PDF', labelEn: 'CV Download Button' },
      { key: 'btn_print_cv', labelAr: 'زر طباعة السيرة', labelEn: 'CV Print Button' },
      { key: 'cv_download_notice', labelAr: 'إشعار تحميل السيرة', labelEn: 'CV Download Notice' },
      { key: 'portfolio_label', labelAr: 'وسم المعرض', labelEn: 'Portfolio Label' },
      { key: 'portfolio_title', labelAr: 'عنوان المعرض', labelEn: 'Portfolio Title' },
      { key: 'portfolio_desc', labelAr: 'وصف المعرض', labelEn: 'Portfolio Description', multiline: true },
      { key: 'filter_all', labelAr: 'فلتر: الكل', labelEn: 'Filter: All' },
      { key: 'filter_humanitarian', labelAr: 'فلتر: إنساني', labelEn: 'Filter: Humanitarian' },
      { key: 'filter_community', labelAr: 'فلتر: مجتمعي', labelEn: 'Filter: Community' },
      { key: 'filter_documentary', labelAr: 'فلتر: وثائقي', labelEn: 'Filter: Documentary' },
      { key: 'filter_workshops', labelAr: 'فلتر: ورش عمل', labelEn: 'Filter: Workshops' },
      { key: 'btn_prev', labelAr: 'زر السابق في المعرض', labelEn: 'Gallery Prev Button' },
      { key: 'btn_next', labelAr: 'زر التالي في المعرض', labelEn: 'Gallery Next Button' },
      { key: 'photos_count_suffix', labelAr: 'لاحقة عدد الصور (مثال: صورة)', labelEn: 'Photos Count Suffix' },
      { key: 'fullscreen_title', labelAr: 'تلميح ملء الشاشة', labelEn: 'Fullscreen Tooltip' },
      { key: 'portfolio_wallart_btn', labelAr: 'زر معاينة الجدارية بالبطاقة', labelEn: 'Card Toolbar: Wall Art' },
      { key: 'portfolio_exif_btn', labelAr: 'زر بيانات الكاميرا EXIF', labelEn: 'Card Toolbar: EXIF' },
      { key: 'portfolio_exif_title', labelAr: 'عنوان درج بيانات EXIF', labelEn: 'EXIF Drawer Header' },
      { key: 'portfolio_exif_camera', labelAr: 'تسمية الكاميرا (EXIF)', labelEn: 'EXIF Field: Camera' },
      { key: 'portfolio_exif_lens', labelAr: 'تسمية العدسة (EXIF)', labelEn: 'EXIF Field: Lens' },
      { key: 'portfolio_exif_exposure', labelAr: 'تسمية التعريض (EXIF)', labelEn: 'EXIF Field: Exposure' },
      { key: 'portfolio_exif_location', labelAr: 'تسمية الموقع (EXIF)', labelEn: 'EXIF Field: Location' },
      { key: 'portfolio_exif_empty', labelAr: 'نص عدم توفر EXIF', labelEn: 'EXIF Not Embedded Text' },
      { key: 'portfolio_empty_category', labelAr: 'رسالة فراغ التصنيف', labelEn: 'Empty Category Message' },
      { key: 'portfolio_empty_photos', labelAr: 'رسالة فراغ صور السلسلة', labelEn: 'Empty Series Photos Message' },
      { key: 'portfolio_share_btn', labelAr: 'زر مشاركة السلسلة', labelEn: 'Share Series Button' },
    ],
  },
  {
    id: 'cv_executive',
    labelAr: 'بطاقات السيرة المختصرة (CV Cards)',
    labelEn: 'CV Summary Cards & Banner',
    keys: [
      { key: 'cv_card1_tag', labelAr: 'البطاقة 1 (التأهيل) — الوسم', labelEn: 'Card 1 (Education) — Tag' },
      { key: 'cv_card1_title', labelAr: 'البطاقة 1 — العنوان', labelEn: 'Card 1 — Title' },
      { key: 'cv_card1_desc', labelAr: 'البطاقة 1 — الوصف', labelEn: 'Card 1 — Description', multiline: true },
      { key: 'cv_card1_badge', labelAr: 'البطاقة 1 — الشارة السفلية', labelEn: 'Card 1 — Footer Badge' },
      { key: 'cv_card2_tag', labelAr: 'البطاقة 2 (الجوائز) — الوسم', labelEn: 'Card 2 (Grants) — Tag' },
      { key: 'cv_card2_title', labelAr: 'البطاقة 2 — العنوان', labelEn: 'Card 2 — Title' },
      { key: 'cv_card2_desc', labelAr: 'البطاقة 2 — الوصف', labelEn: 'Card 2 — Description', multiline: true },
      { key: 'cv_card2_badge', labelAr: 'البطاقة 2 — الشارة السفلية', labelEn: 'Card 2 — Footer Badge' },
      { key: 'cv_card3_tag', labelAr: 'البطاقة 3 (العتاد) — الوسم', labelEn: 'Card 3 (Gear Kit) — Tag' },
      { key: 'cv_card3_title', labelAr: 'البطاقة 3 — العنوان', labelEn: 'Card 3 — Title' },
      { key: 'cv_card3_desc', labelAr: 'البطاقة 3 — الوصف', labelEn: 'Card 3 — Description', multiline: true },
      { key: 'cv_card3_badge', labelAr: 'البطاقة 3 — الشارة السفلية', labelEn: 'Card 3 — Footer Badge' },
      { key: 'cv_card4_tag', labelAr: 'البطاقة 4 (الشركاء) — الوسم', labelEn: 'Card 4 (Partners) — Tag' },
      { key: 'cv_card4_title', labelAr: 'البطاقة 4 — العنوان', labelEn: 'Card 4 — Title' },
      { key: 'cv_card4_desc', labelAr: 'البطاقة 4 — الوصف', labelEn: 'Card 4 — Description', multiline: true },
      { key: 'cv_card4_badge', labelAr: 'البطاقة 4 — الشارة السفلية', labelEn: 'Card 4 — Footer Badge' },
      { key: 'cv_banner_title', labelAr: 'بنر السيرة الكاملة — العنوان', labelEn: 'CV Banner — Title' },
      { key: 'cv_banner_desc', labelAr: 'بنر السيرة الكاملة — الوصف', labelEn: 'CV Banner — Description', multiline: true },
      { key: 'cv_banner_btn_open', labelAr: 'بنر السيرة — زر فتح الملف', labelEn: 'CV Banner — Open File CTA' },
      { key: 'cv_banner_btn_pdf', labelAr: 'بنر السيرة — زر تحميل PDF', labelEn: 'CV Banner — Download PDF CTA' },
      { key: 'cv_banner_btn_pdf_loading', labelAr: 'بنر السيرة — نص جاري التحميل', labelEn: 'CV Banner — Exporting PDF Label' },
    ],
  },
  {
    id: 'lightbox_wallart',
    labelAr: 'العارض السينمائي والجداريات (Lightbox & Wall Art)',
    labelEn: 'Lightbox & Wall Art Studio',
    keys: [
      { key: 'lightbox_close', labelAr: 'زر إغلاق العارض', labelEn: 'Lightbox: Close' },
      { key: 'lightbox_fullscreen', labelAr: 'زر ملء الشاشة', labelEn: 'Lightbox: Fullscreen' },
      { key: 'lightbox_exif', labelAr: 'زر بيانات الكاميرا EXIF', labelEn: 'Lightbox: EXIF Data' },
      { key: 'lightbox_wallart', labelAr: 'زر معاينة الجدارية', labelEn: 'Lightbox: Wall Art' },
      { key: 'wallart_title', labelAr: 'عنوان محاكي الجداريات', labelEn: 'Wall Art Simulator Title' },
      { key: 'wallart_frame_black', labelAr: 'إطار أسود مطفي', labelEn: 'Frame: Matte Black' },
      { key: 'wallart_frame_wood', labelAr: 'إطار خشبي دافئ', labelEn: 'Frame: Warm Oak' },
      { key: 'wallart_frame_gold', labelAr: 'إطار ذهبي مصقول', labelEn: 'Frame: Brushed Gold' },
      { key: 'wallart_size_small', labelAr: 'مقاس صغير (50x70)', labelEn: 'Print Size: Small' },
      { key: 'wallart_size_large', labelAr: 'مقاس متحفي كبير (90x120)', labelEn: 'Print Size: Large' },
      { key: 'wallart_order_btn', labelAr: 'زر طلب طباعة فنية', labelEn: 'Wall Art Order Button' },
    ],
  },
  {
    id: 'mission_services',
    labelAr: 'الرسالة والخدمات (Mission & Services)',
    labelEn: 'Mission & Services',
    keys: [
      { key: 'mission_label', labelAr: 'وسم قسم الرسالة', labelEn: 'Mission Label' },
      { key: 'mission_title', labelAr: 'عنوان الرسالة', labelEn: 'Mission Title' },
      { key: 'mission_desc', labelAr: 'وصف الرسالة', labelEn: 'Mission Description', multiline: true },
      { key: 'mission_1_title', labelAr: 'الركيزة 1 — العنوان', labelEn: 'Mission 1 Title' },
      { key: 'mission_1_desc', labelAr: 'الركيزة 1 — الوصف', labelEn: 'Mission 1 Desc', multiline: true },
      { key: 'mission_2_title', labelAr: 'الركيزة 2 — العنوان', labelEn: 'Mission 2 Title' },
      { key: 'mission_2_desc', labelAr: 'الركيزة 2 — الوصف', labelEn: 'Mission 2 Desc', multiline: true },
      { key: 'mission_3_title', labelAr: 'الركيزة 3 — العنوان', labelEn: 'Mission 3 Title' },
      { key: 'mission_3_desc', labelAr: 'الركيزة 3 — الوصف', labelEn: 'Mission 3 Desc', multiline: true },
      { key: 'mission_4_title', labelAr: 'الركيزة 4 — العنوان', labelEn: 'Mission 4 Title' },
      { key: 'mission_4_desc', labelAr: 'الركيزة 4 — الوصف', labelEn: 'Mission 4 Desc', multiline: true },
      { key: 'services_label', labelAr: 'وسم قسم الخدمات', labelEn: 'Services Label' },
      { key: 'services_title', labelAr: 'عنوان الخدمات', labelEn: 'Services Title' },
      { key: 'services_desc', labelAr: 'وصف الخدمات', labelEn: 'Services Description', multiline: true },
      { key: 'service_1_title', labelAr: 'الخدمة 1 — العنوان', labelEn: 'Service 1 Title' },
      { key: 'service_1_desc', labelAr: 'الخدمة 1 — الوصف', labelEn: 'Service 1 Desc', multiline: true },
      { key: 'service_2_title', labelAr: 'الخدمة 2 — العنوان', labelEn: 'Service 2 Title' },
      { key: 'service_2_desc', labelAr: 'الخدمة 2 — الوصف', labelEn: 'Service 2 Desc', multiline: true },
      { key: 'service_3_title', labelAr: 'الخدمة 3 — العنوان', labelEn: 'Service 3 Title' },
      { key: 'service_3_desc', labelAr: 'الخدمة 3 — الوصف', labelEn: 'Service 3 Desc', multiline: true },
      { key: 'service_4_title', labelAr: 'الخدمة 4 — العنوان', labelEn: 'Service 4 Title' },
      { key: 'service_4_desc', labelAr: 'الخدمة 4 — الوصف', labelEn: 'Service 4 Desc', multiline: true },
      { key: 'service_5_title', labelAr: 'الخدمة 5 — العنوان', labelEn: 'Service 5 Title' },
      { key: 'service_5_desc', labelAr: 'الخدمة 5 — الوصف', labelEn: 'Service 5 Desc', multiline: true },
      { key: 'service_6_title', labelAr: 'الخدمة 6 — العنوان', labelEn: 'Service 6 Title' },
      { key: 'service_6_desc', labelAr: 'الخدمة 6 — الوصف', labelEn: 'Service 6 Desc', multiline: true },
      { key: 'service_request_cta', labelAr: 'رابط طلب تغطية مماثلة بالبطاقة', labelEn: 'Service Card Request CTA' },
    ],
  },
  {
    id: 'client_portal',
    labelAr: 'بوابة العملاء السرية (Client Portal)',
    labelEn: 'VIP Client Portal',
    keys: [
      { key: 'portal_label', labelAr: 'وسم بوابة العملاء', labelEn: 'Portal Label' },
      { key: 'portal_title', labelAr: 'عنوان بوابة العملاء', labelEn: 'Portal Title' },
      { key: 'portal_desc', labelAr: 'وصف بوابة العملاء', labelEn: 'Portal Description', multiline: true },
      { key: 'portal_enter_pin', labelAr: 'عنوان إدخال رمز الجلسة', labelEn: 'Enter PIN Heading' },
      { key: 'portal_pin_placeholder', labelAr: 'تلميح خانة الرمز', labelEn: 'PIN Input Placeholder' },
      { key: 'portal_unlock_btn', labelAr: 'زر فتح الجلسة', labelEn: 'Unlock Button Text' },
      { key: 'portal_demo_hint', labelAr: 'تلميح الجلسات التجريبية', labelEn: 'Demo Hint Text', multiline: true },
      { key: 'portal_invalid_pin', labelAr: 'رسالة رمز غير صحيح', labelEn: 'Invalid PIN Message' },
      { key: 'portal_welcome_client', labelAr: 'عبارة الترحيب بالعميل', labelEn: 'Client Welcome Text' },
      { key: 'portal_favorites_count', labelAr: 'تسمية عداد المختارات', labelEn: 'Favorites Count Label' },
      { key: 'portal_download_all', labelAr: 'زر تحميل الأرشيف الكامل', labelEn: 'Download All Button' },
      { key: 'portal_export_selection', labelAr: 'زر إرسال المختارات', labelEn: 'Export Selection Button' },
      { key: 'portal_logout', labelAr: 'زر خروج الجلسة', labelEn: 'Portal Logout Label' },
      { key: 'portal_photo_id', labelAr: 'تسمية معرف الصورة', labelEn: 'Photo ID Label' },
      { key: 'portal_add_note', labelAr: 'زر إضافة ملاحظة', labelEn: 'Add Note Button' },
      { key: 'portal_note_placeholder', labelAr: 'تلميح خانة الملاحظة', labelEn: 'Note Input Placeholder' },
      { key: 'portal_save_note', labelAr: 'زر حفظ الملاحظة', labelEn: 'Save Note Button' },
      { key: 'portal_favorites_only', labelAr: 'فلتر المفضلات فقط', labelEn: 'Filter: Favorites Only' },
      { key: 'portal_all_photos', labelAr: 'فلتر كل الصور', labelEn: 'Filter: All Photos' },
      { key: 'portal_submit_success', labelAr: 'رسالة نجاح إرسال المختارات', labelEn: 'Submit Success Toast' },
      { key: 'portal_isolated_badge', labelAr: 'شارة الوضع المعزول', labelEn: 'Isolated Workspace Badge' },
      { key: 'portal_view_wallart', labelAr: 'زر معاينة الجدارية بالبوابة', labelEn: 'Portal Wall Art Label' },
      { key: 'portal_view_exif', labelAr: 'زر بيانات الكاميرا بالبوابة', labelEn: 'Portal EXIF Label' },
      { key: 'portal_approved_tag', labelAr: 'شارة الصورة المعتمدة', labelEn: 'Approved Tag Text' },
      { key: 'portal_select_tag', labelAr: 'شارة تحديد الصورة', labelEn: 'Select Tag Text' },
      { key: 'portal_switch_public', labelAr: 'زر العودة للموقع العام', labelEn: 'Switch to Public Site' },
      { key: 'portal_switch_isolated', labelAr: 'زر وضع المعرض المعزول', labelEn: 'Switch to Isolated Mode' },
      { key: 'portal_lock_and_exit', labelAr: 'زر القفل والخروج', labelEn: 'Lock & Exit Button' },
      { key: 'portal_package_info', labelAr: 'تسمية حزمة التحميل', labelEn: 'Package Info Label' },
    ],
  },
  {
    id: 'contact_footer',
    labelAr: 'التواصل والحجز والتذييل (Contact & Footer)',
    labelEn: 'Contact, Booking & Footer',
    keys: [
      { key: 'contact_label', labelAr: 'وسم قسم التواصل', labelEn: 'Contact Label' },
      { key: 'contact_title', labelAr: 'عنوان التواصل', labelEn: 'Contact Title' },
      { key: 'contact_desc', labelAr: 'وصف التواصل', labelEn: 'Contact Description', multiline: true },
      { key: 'contact_badge', labelAr: 'شارة الحجز الميداني العلوية', labelEn: 'Contact Info Top Badge' },
      { key: 'contact_heading', labelAr: 'عنوان عمود المعلومات', labelEn: 'Contact Heading' },
      { key: 'contact_p', labelAr: 'فقرة التواصل', labelEn: 'Contact Paragraph', multiline: true },
      { key: 'contact_email_label', labelAr: 'تسمية البريد', labelEn: 'Email Label' },
      { key: 'contact_phone_label', labelAr: 'تسمية الواتساب/الهاتف', labelEn: 'WhatsApp/Phone Label' },
      { key: 'contact_location_label', labelAr: 'تسمية الموقع', labelEn: 'Location Label' },
      { key: 'contact_location', labelAr: 'الموقع الجغرافي', labelEn: 'Location Text' },
      { key: 'contact_trust_title', labelAr: 'بطاقة الالتزام الأخلاقي — العنوان', labelEn: 'Ethical Trust Card — Title' },
      { key: 'contact_trust_desc', labelAr: 'بطاقة الالتزام الأخلاقي — النص', labelEn: 'Ethical Trust Card — Description', multiline: true },
      { key: 'form_name', labelAr: 'تسمية حقل الاسم', labelEn: 'Form: Name Label' },
      { key: 'form_email', labelAr: 'تسمية حقل البريد', labelEn: 'Form: Email Label' },
      { key: 'form_project', labelAr: 'تسمية حقل نوع المشروع', labelEn: 'Form: Project Label' },
      { key: 'form_message', labelAr: 'تسمية حقل الرسالة', labelEn: 'Form: Message Label' },
      { key: 'form_submit', labelAr: 'زر إرسال الطلب للنظام', labelEn: 'Submit Booking Request CTA' },
      { key: 'booking_tab_quick', labelAr: 'تبويب الرسالة السريعة', labelEn: 'Booking Tab: Quick Message' },
      { key: 'booking_tab_quote', labelAr: 'تبويب طلب عرض السعر', labelEn: 'Booking Tab: Formal Quote' },
      { key: 'booking_form_title', labelAr: 'عنوان نموذج الحجز الموحد', labelEn: 'Booking Form Header Title' },
      { key: 'booking_form_badge', labelAr: 'شارة النموذج الجانبية', labelEn: 'Booking Form Header Badge' },
      { key: 'booking_phone_label', labelAr: 'تسمية حقل الهاتف/الواتساب', labelEn: 'Booking: Phone Field Label' },
      { key: 'booking_genre', labelAr: 'تسمية مجال التوثيق', labelEn: 'Booking: Assignment Genre' },
      { key: 'booking_budget', labelAr: 'تسمية الميزانية التقديرية', labelEn: 'Booking: Budget Label' },
      { key: 'booking_timeline', labelAr: 'تسمية الإطار الزمني', labelEn: 'Booking: Timeline Label' },
      { key: 'booking_scope_label', labelAr: 'تسمية موجز وأهداف المهمة', labelEn: 'Booking: Scope Label' },
      { key: 'booking_scope_placeholder', labelAr: 'تلميح حقل موجز المهمة', labelEn: 'Booking: Scope Placeholder', multiline: true },
      { key: 'booking_email_btn', labelAr: 'زر الإرسال بالبريد الإلكتروني', labelEn: 'Send via Email CTA' },
      { key: 'btn_send_whatsapp', labelAr: 'زر الإرسال عبر واتساب', labelEn: 'WhatsApp Button Text' },
      { key: 'booking_name_placeholder', labelAr: 'تلميح خانة الاسم', labelEn: 'Booking: Name Placeholder' },
      { key: 'booking_email_placeholder', labelAr: 'تلميح خانة البريد', labelEn: 'Booking: Email Placeholder' },
      { key: 'booking_timeline_placeholder', labelAr: 'تلميح خانة الإطار الزمني', labelEn: 'Booking: Timeline Placeholder' },
      { key: 'booking_submitting_btn', labelAr: 'نص زر الإرسال أثناء التحميل', labelEn: 'Booking: Submitting Label' },
      { key: 'booking_availability_default', labelAr: 'النص الافتراضي لتوفر الحجز', labelEn: 'Default Availability Strip Text' },
      { key: 'footer_client_access', labelAr: 'نص رابط بوابة العملاء بالتذييل', labelEn: 'Footer Client Portal Access Label' },
      { key: 'footer_tagline', labelAr: 'السطر التعريفي بالتذييل', labelEn: 'Footer Brand Tagline' },
      { key: 'footer_back_top', labelAr: 'زر العودة للأعلى بالتذييل', labelEn: 'Footer Back-to-Top Label' },
      { key: 'footer_copy', labelAr: 'نص حقوق الملكية بالتذييل', labelEn: 'Footer Copyright Text' },
    ],
  },
];

export const AdminContentPanel: React.FC<AdminContentPanelProps> = ({
  currentLang,
  onShowToast,
}) => {
  const { content, saveContent } = useSiteCMS();
  const [draft, setDraft] = useState<SiteContentOverrides>(content);
  const [activeGroupId, setActiveGroupId] = useState<string>(CONTENT_GROUPS[0].id);
  const [search, setSearch] = useState('');
  const [showModifiedOnly, setShowModifiedOnly] = useState(false);
  const [saving, setSaving] = useState(false);

  const isAr = currentLang === 'ar';

  useEffect(() => {
    setDraft(content);
  }, [content]);

  const activeGroup = useMemo(
    () => CONTENT_GROUPS.find((g) => g.id === activeGroupId) || CONTENT_GROUPS[0],
    [activeGroupId]
  );

  const totalKeysCount = useMemo(
    () => CONTENT_GROUPS.reduce((sum, g) => sum + g.keys.length, 0),
    []
  );

  const modifiedKeysCount = useMemo(() => {
    const allKeys = CONTENT_GROUPS.flatMap((g) => g.keys);
    return allKeys.filter(
      (item) => draft.ar?.[item.key] !== undefined || draft.en?.[item.key] !== undefined
    ).length;
  }, [draft]);

  const visibleFields = useMemo(() => {
    const q = search.trim().toLowerCase();
    const baseList = q || showModifiedOnly ? CONTENT_GROUPS.flatMap((g) => g.keys) : activeGroup.keys;

    return baseList.filter((item) => {
      if (showModifiedOnly) {
        const isMod = draft.ar?.[item.key] !== undefined || draft.en?.[item.key] !== undefined;
        if (!isMod) return false;
      }
      if (!q) return true;
      return (
        item.labelAr.toLowerCase().includes(q) ||
        item.labelEn.toLowerCase().includes(q) ||
        String(item.key).toLowerCase().includes(q) ||
        (translations.ar[item.key] || '').toLowerCase().includes(q) ||
        (translations.en[item.key] || '').toLowerCase().includes(q)
      );
    });
  }, [activeGroup, draft, search, showModifiedOnly]);

  const updateField = (lang: Language, key: keyof TranslationDictionary, value: string) => {
    setDraft((prev) => ({
      ...prev,
      [lang]: {
        ...(prev[lang] || {}),
        [key]: value,
      },
    }));
  };

  const resetField = (key: keyof TranslationDictionary) => {
    setDraft((prev) => {
      const nextAr = { ...(prev.ar || {}) };
      const nextEn = { ...(prev.en || {}) };
      delete nextAr[key];
      delete nextEn[key];
      return { ar: nextAr, en: nextEn };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveContent(draft);
      onShowToast(
        isAr
          ? 'تم حفظ كافة التعديلات النصية الشاملة وتحديث الموقع حياً بنجاح.'
          : 'All bilingual content overrides published live to cloud.'
      );
    } catch {
      onShowToast(
        isAr ? 'تعذّر حفظ التعديلات النصية.' : 'Failed to save content overrides.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-panel-stack">
      <AdminPortraitStudioCard currentLang={currentLang} onShowToast={onShowToast} />
      <AdminHeroBgCard currentLang={currentLang} onShowToast={onShowToast} />

      <form onSubmit={handleSave} className="admin-panel-stack">
        <section className="admin-card-group">
          <div className="admin-card-group-head">
            <div>
              <h3>
                {isAr
                  ? 'محرر التعديل الحر الشامل (100% من الهيدر إلى التذييل)'
                  : 'Complete Visual Content Editor (Header to Footer)'}
              </h3>
              <p>
                {isAr
                  ? `تغطية كاملة لـ ${totalKeysCount} نصاً وعنصراً باللغتين — المعدّل حالياً: ${modifiedKeysCount}`
                  : `Full coverage across ${totalKeysCount} bilingual copy keys — active overrides: ${modifiedKeysCount}`}
              </p>
            </div>
            <div className="admin-inline-actions">
              <button
                type="button"
                className={`admin-sub-pill ${showModifiedOnly ? 'active' : ''}`}
                onClick={() => setShowModifiedOnly((prev) => !prev)}
              >
                <i className="fas fa-sliders-h"></i>
                <span>
                  {isAr
                    ? `المعدّلة فقط (${modifiedKeysCount})`
                    : `Modified Only (${modifiedKeysCount})`}
                </span>
              </button>
            </div>
          </div>

          <div className="admin-field">
            <input
              type="search"
              placeholder={
                isAr
                  ? `ابحث عن أي نص أو عنوان أو زر أو مفتاح عبر ${totalKeysCount} عنصراً...`
                  : `Search any text, heading, portal label, or key across all ${totalKeysCount} items...`
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {!search.trim() && !showModifiedOnly && (
            <div className="admin-pill-strip">
              {CONTENT_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`admin-sub-pill ${activeGroupId === g.id ? 'active' : ''}`}
                  onClick={() => setActiveGroupId(g.id)}
                >
                  {isAr ? g.labelAr : g.labelEn} ({g.keys.length})
                </button>
              ))}
            </div>
          )}

          {visibleFields.length === 0 ? (
            <div className="admin-empty-box">
              <i className="fas fa-search"></i>
              <p>
                {showModifiedOnly
                  ? isAr
                    ? 'لا توجد نصوص معدّلة يدوياً بعد — جميع النصوص تستخدم الصياغة الافتراضية.'
                    : 'No custom overrides yet — all copy currently uses default translations.'
                  : isAr
                  ? 'لم يتم العثور على نصوص مطابقة لبحثك.'
                  : 'No translation fields match your search query.'}
              </p>
            </div>
          ) : (
            <div className="admin-bilingual-list">
              {visibleFields.map((field) => {
              const arVal =
                draft.ar?.[field.key] !== undefined
                  ? draft.ar[field.key]
                  : translations.ar[field.key];
              const enVal =
                draft.en?.[field.key] !== undefined
                  ? draft.en[field.key]
                  : translations.en[field.key];
              const isModified =
                draft.ar?.[field.key] !== undefined || draft.en?.[field.key] !== undefined;

              return (
                <div key={String(field.key)} className="admin-bilingual-row">
                  <div className="admin-bilingual-row-head">
                    <strong>{isAr ? field.labelAr : field.labelEn}</strong>
                    {isModified && (
                      <button
                        type="button"
                        className="admin-btn-ghost admin-btn-sm"
                        onClick={() => resetField(field.key)}
                      >
                        <i className="fas fa-undo"></i>
                        <span>{isAr ? 'استعادة الافتراضي' : 'Reset'}</span>
                      </button>
                    )}
                  </div>

                  <div className="admin-form-grid">
                    <div className="admin-field">
                      <label>{isAr ? 'النص العربي (AR)' : 'Arabic Text (AR)'}</label>
                      {field.multiline ? (
                        <textarea
                          rows={3}
                          dir="rtl"
                          value={arVal}
                          onChange={(e) => updateField('ar', field.key, e.target.value)}
                        />
                      ) : (
                        <input
                          type="text"
                          dir="rtl"
                          value={arVal}
                          onChange={(e) => updateField('ar', field.key, e.target.value)}
                        />
                      )}
                    </div>
                    <div className="admin-field">
                      <label>{isAr ? 'النص الإنجليزي (EN)' : 'English Text (EN)'}</label>
                      {field.multiline ? (
                        <textarea
                          rows={3}
                          dir="ltr"
                          value={enVal}
                          onChange={(e) => updateField('en', field.key, e.target.value)}
                        />
                      ) : (
                        <input
                          type="text"
                          dir="ltr"
                          value={enVal}
                          onChange={(e) => updateField('en', field.key, e.target.value)}
                        />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            </div>
          )}
        </section>

        <div className="admin-save-bar">
          <button type="submit" className="admin-btn-primary" disabled={saving}>
            <i className={`fas ${saving ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'}`}></i>
            <span>
              {saving
                ? isAr
                  ? 'جاري النشر السحابي...'
                  : 'Publishing Content...'
                : isAr
                ? 'حفظ ونشر كافة التعديلات النصية'
                : 'Publish All Content Changes'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
