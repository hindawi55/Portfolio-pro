import { Language } from '../types';
import { CVData } from '../data/cvData';
import {
  DEFAULT_LAYOUT_CONFIG,
  DEFAULT_SEO_CONFIG,
  SiteLayoutConfig,
  SiteSeoConfig,
} from '../types/cms';

interface CVPdfExportOptions {
  lang: Language;
  cvDossier: CVData;
  layout: SiteLayoutConfig;
  seo: SiteSeoConfig;
}

const PAGE_W = 1240;
const PAGE_H = 1754;
const RENDER_SCALE = 1.5;
const RENDER_W = Math.round(PAGE_W * RENDER_SCALE);
const RENDER_H = Math.round(PAGE_H * RENDER_SCALE);
const MARGIN_X = 84;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const FOOTER_Y = PAGE_H - 64;
const SAFE_BOTTOM_Y = FOOTER_Y - 26;

function dataUrlToUint8Array(dataUrl: string): Uint8Array<ArrayBuffer> {
  if (!dataUrl || !dataUrl.startsWith('data:image/jpeg')) {
    throw new Error('Invalid JPEG canvas output while generating CV PDF.');
  }
  const base64 = dataUrl.split(',')[1] || '';
  if (!base64 || base64.length < 128) {
    throw new Error('Generated PDF page image was unexpectedly empty.');
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  // Verify JPEG Start-Of-Image marker (0xFF 0xD8) so corrupt/blank buffers are rejected
  if (bytes.length < 1024 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error('JPEG page encoding verification failed.');
  }
  return bytes;
}

function encodeAscii(str: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(str.length));
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i) & 0xff;
  }
  return out;
}

function buildPdfFromJpegPages(jpegPages: Uint8Array<ArrayBuffer>[]): Blob {
  // Standard PDF 1.4 object layout:
  // 1: Catalog, 2: Pages, then per page (3 + i*3): Page, Content, Image XObject
  const chunks: BlobPart[] = [];
  const offsets: number[] = [];
  let cursor = 0;

  const pushBytes = (bytes: Uint8Array<ArrayBuffer>) => {
    chunks.push(bytes);
    cursor += bytes.length;
  };
  const pushStr = (text: string) => pushBytes(encodeAscii(text));

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const pageObjectIds: number[] = [];
  for (let i = 0; i < jpegPages.length; i++) {
    pageObjectIds.push(3 + i * 3);
  }

  // Object 1: Catalog
  offsets[1] = cursor;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Object 2: Pages root
  offsets[2] = cursor;
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${jpegPages.length} >>\nendobj\n`
  );

  // Page dimensions in PDF points (A4: 595.28 x 841.89)
  const ptW = '595.28';
  const ptH = '841.89';

  jpegPages.forEach((jpegBytes, idx) => {
    const pageId = 3 + idx * 3;
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    const streamCmd = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/Im${idx} Do\nQ\n`;

    // Page object with explicit ProcSet for broad mobile & desktop PDF viewer support
    offsets[pageId] = cursor;
    pushStr(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /ProcSet [/PDF /ImageC] /XObject << /Im${idx} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );

    // Content stream object
    offsets[contentId] = cursor;
    pushStr(
      `${contentId} 0 obj\n<< /Length ${streamCmd.length} >>\nstream\n${streamCmd}endstream\nendobj\n`
    );

    // Hi-DPI JPEG XObject (1860x2631 mapped cleanly onto A4)
    offsets[imageId] = cursor;
    pushStr(
      `${imageId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${RENDER_W} /Height ${RENDER_H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');
  });

  const totalObjects = 2 + jpegPages.length * 3;
  const xrefStart = cursor;
  pushStr(`xref\n0 ${totalObjects + 1}\n0000000000 65535 f \n`);
  for (let id = 1; id <= totalObjects; id++) {
    const off = String(offsets[id] || 0).padStart(10, '0');
    pushStr(`${off} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`
  );

  return new Blob(chunks, { type: 'application/pdf' });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = String(text || '').split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

class EditorialPdfComposer {
  private pages: HTMLCanvasElement[] = [];
  private ctx!: CanvasRenderingContext2D;
  private y = 0;
  private isRtl: boolean;
  private fontStack: string;
  private brandTitle: string;

  constructor(isRtl: boolean, brandTitle: string) {
    this.isRtl = isRtl;
    this.brandTitle = brandTitle;
    this.fontStack = isRtl
      ? "'Cairo', 'IBM Plex Sans Arabic', sans-serif"
      : "'Plus Jakarta Sans', 'Inter', Arial, sans-serif";
    this.startNewPage(true);
  }

  private get anchorX(): number {
    return this.isRtl ? PAGE_W - MARGIN_X : MARGIN_X;
  }

  private setupContext(ctx: CanvasRenderingContext2D) {
    ctx.direction = this.isRtl ? 'rtl' : 'ltr';
    ctx.textAlign = this.isRtl ? 'right' : 'left';
    ctx.textBaseline = 'top';
  }

  private startNewPage(isFirstPage = false) {
    const canvas = document.createElement('canvas');
    canvas.width = RENDER_W;
    canvas.height = RENDER_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    // Scale drawing plane 1.5x (225 DPI) for laser-sharp typography on retina & print
    ctx.scale(RENDER_SCALE, RENDER_SCALE);
    this.ctx = ctx;
    this.pages.push(canvas);

    // Crisp museum-grade archival ivory paper
    ctx.fillStyle = '#fcfbf8';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    this.setupContext(ctx);

    if (!isFirstPage) {
      ctx.fillStyle = '#0c0e12';
      ctx.fillRect(0, 0, PAGE_W, 54);
      ctx.fillStyle = '#e2b170';
      ctx.fillRect(0, 54, PAGE_W, 3);
      ctx.font = `700 18px ${this.fontStack}`;
      ctx.fillStyle = '#e2b170';
      ctx.fillText(this.brandTitle, this.anchorX, 17);
      this.y = 82;
    } else {
      this.y = 0;
    }
  }

  private ensureSpace(neededHeight: number) {
    if (this.y + neededHeight > SAFE_BOTTOM_Y) {
      this.startNewPage(false);
    }
  }

  addSectionGap(extra = 10) {
    if (this.y > 120) {
      this.y += extra;
    }
  }

  drawHeroBanner(subtitle: string, contactLine: string, stamp: string) {
    const ctx = this.ctx;
    const bannerH = 224;
    ctx.fillStyle = '#0c0e12';
    ctx.fillRect(0, 0, PAGE_W, bannerH);

    // Gold accent hairline
    ctx.fillStyle = '#e2b170';
    ctx.fillRect(0, bannerH, PAGE_W, 5);

    // Stamp badge
    ctx.font = `700 15.5px ${this.fontStack}`;
    ctx.fillStyle = '#e2b170';
    ctx.fillText(stamp.toUpperCase(), this.anchorX, 28);

    // Primary Name
    ctx.font = `700 48px ${this.fontStack}`;
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(this.brandTitle, this.anchorX, 60);

    // Role / Subtitle
    ctx.font = `500 22px ${this.fontStack}`;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(subtitle, this.anchorX, 122);

    // Contact Strip
    ctx.font = `500 17.5px ${this.fontStack}`;
    ctx.fillStyle = '#e2b170';
    ctx.fillText(contactLine, this.anchorX, 168);

    this.y = bannerH + 26;
  }

  drawStatsStrip(stats: { value: string; label: string }[]) {
    this.ensureSpace(106);
    const ctx = this.ctx;
    const colW = CONTENT_W / stats.length;
    const boxH = 88;

    ctx.fillStyle = '#f4efe6';
    ctx.strokeStyle = '#d6c5a9';
    ctx.lineWidth = 1.5;
    ctx.fillRect(MARGIN_X, this.y, CONTENT_W, boxH);
    ctx.strokeRect(MARGIN_X, this.y, CONTENT_W, boxH);

    stats.forEach((st, i) => {
      const idx = this.isRtl ? stats.length - 1 - i : i;
      const cellCenter = MARGIN_X + idx * colW + colW / 2;

      if (i > 0) {
        const divX = MARGIN_X + i * colW;
        ctx.beginPath();
        ctx.moveTo(divX, this.y + 15);
        ctx.lineTo(divX, this.y + boxH - 15);
        ctx.strokeStyle = '#d6c5a9';
        ctx.stroke();
      }

      ctx.save();
      ctx.textAlign = 'center';
      ctx.direction = 'ltr';
      ctx.font = `700 30px ${this.fontStack}`;
      ctx.fillStyle = '#744a14';
      ctx.fillText(st.value, cellCenter, this.y + 13);

      ctx.direction = this.isRtl ? 'rtl' : 'ltr';
      ctx.font = `600 15.5px ${this.fontStack}`;
      ctx.fillStyle = '#1e293b';
      ctx.fillText(st.label, cellCenter, this.y + 53);
      ctx.restore();
    });

    this.y += boxH + 28;
  }

  private renderSectionHeadingOnly(title: string) {
    const ctx = this.ctx;
    ctx.font = `700 26px ${this.fontStack}`;
    ctx.fillStyle = '#0b1120';
    ctx.fillText(title, this.anchorX, this.y);

    const lineY = this.y + 37;
    ctx.fillStyle = '#b88236';
    ctx.fillRect(this.isRtl ? PAGE_W - MARGIN_X - 82 : MARGIN_X, lineY, 82, 3.5);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(
      this.isRtl ? MARGIN_X : MARGIN_X + 86,
      lineY + 1,
      CONTENT_W - 86,
      1.5
    );

    this.y += 54;
  }

  drawSectionHeader(title: string, minFirstItemReserve = 110) {
    // Always reserve header + first item so headings are never orphaned at page bottom
    this.ensureSpace(54 + minFirstItemReserve);
    this.renderSectionHeadingOnly(title);
  }

  drawParagraph(text: string, fontSize = 18.5, color = '#1e293b', extraBottom = 18) {
    const ctx = this.ctx;
    ctx.font = `400 ${fontSize}px ${this.fontStack}`;
    const lines = wrapTextLines(ctx, text, CONTENT_W);
    const lineHeight = Math.round(fontSize * 1.65);

    for (const line of lines) {
      this.ensureSpace(lineHeight + 6);
      this.ctx.font = `400 ${fontSize}px ${this.fontStack}`;
      this.ctx.fillStyle = color;
      if (line) {
        this.ctx.fillText(line, this.anchorX, this.y);
      }
      this.y += lineHeight;
    }
    this.y += extraBottom;
  }

  drawMilestoneItem(meta: string, title: string, sub?: string, desc?: string) {
    const ctx = this.ctx;
    const railInset = 20;
    const availW = CONTENT_W - railInset;

    // Pre-measure exact lines for atomic page-break protection (zero mid-item splits)
    ctx.font = `700 21px ${this.fontStack}`;
    const titleLines = wrapTextLines(ctx, title, availW);

    ctx.font = `600 17.5px ${this.fontStack}`;
    const subLines = sub ? wrapTextLines(ctx, sub, availW) : [];

    ctx.font = `400 17px ${this.fontStack}`;
    const descLines = desc ? wrapTextLines(ctx, desc, availW) : [];

    const metaH = meta ? 24 : 0;
    const titleH = titleLines.length * 28;
    const subH = subLines.length > 0 ? 3 + subLines.length * 25 : 0;
    const descH = descLines.length > 0 ? 4 + descLines.length * 25 : 0;
    const totalItemH = metaH + titleH + subH + descH;

    this.ensureSpace(totalItemH + 18);

    const barX = this.isRtl ? PAGE_W - MARGIN_X - 3.5 : MARGIN_X;
    const textX = this.isRtl ? PAGE_W - MARGIN_X - railInset : MARGIN_X + railInset;
    const startY = this.y;

    if (meta) {
      this.ctx.font = `700 15px ${this.fontStack}`;
      this.ctx.fillStyle = '#744a14';
      this.ctx.fillText(meta, textX, this.y);
      this.y += 24;
    }

    this.ctx.font = `700 21px ${this.fontStack}`;
    this.ctx.fillStyle = '#0b1120';
    for (const tl of titleLines) {
      this.ctx.fillText(tl, textX, this.y);
      this.y += 28;
    }

    if (subLines.length > 0) {
      this.y += 3;
      this.ctx.font = `600 17.5px ${this.fontStack}`;
      this.ctx.fillStyle = '#1e293b';
      for (const sl of subLines) {
        this.ctx.fillText(sl, textX, this.y);
        this.y += 25;
      }
    }

    if (descLines.length > 0) {
      this.y += 4;
      this.ctx.font = `400 17px ${this.fontStack}`;
      this.ctx.fillStyle = '#334155';
      for (const dl of descLines) {
        this.ctx.fillText(dl, textX, this.y);
        this.y += 25;
      }
    }

    // Gold timeline rail aligned strictly with content block
    this.ctx.fillStyle = '#cc913d';
    this.ctx.fillRect(barX, startY + 3, 3.5, Math.max(22, this.y - startY - 5));
    this.y += 18;
  }

  drawGearCategory(
    categoryTitle: string,
    items: { name: string; description: string }[]
  ) {
    if (!items.length) return;
    const colGap = 28;
    const halfW = (CONTENT_W - colGap) / 2;
    const railInset = 16;

    const measureRow = (pair: { name: string; description: string }[]) => {
      const spanFull = pair.length === 1;
      const cellW = spanFull ? CONTENT_W : halfW;
      const availW = cellW - railInset;
      const measured = pair.map((item) => {
        this.ctx.font = `700 18.5px ${this.fontStack}`;
        const nameLines = wrapTextLines(this.ctx, item.name, availW);
        this.ctx.font = `400 16px ${this.fontStack}`;
        const descLines = item.description
          ? wrapTextLines(this.ctx, item.description, availW)
          : [];
        const h =
          nameLines.length * 25 +
          (descLines.length > 0 ? 4 + descLines.length * 23 : 0);
        return { item, nameLines, descLines, h };
      });
      return {
        spanFull,
        cellW,
        rowH: Math.max(...measured.map((m) => m.h)),
        measured,
      };
    };

    const firstRow = measureRow(items.slice(0, 2));
    const catHeaderH = 34;

    // Keep open category heading paired with its first row
    this.ensureSpace(catHeaderH + firstRow.rowH + 14);

    // Open archival subheading with thin underline rule (no heavy box/fill)
    this.ctx.font = `700 15.5px ${this.fontStack}`;
    this.ctx.fillStyle = '#744a14';
    this.ctx.fillText(categoryTitle.toUpperCase(), this.anchorX, this.y);

    const subRuleY = this.y + 23;
    this.ctx.fillStyle = '#cc913d';
    this.ctx.fillRect(
      this.isRtl ? PAGE_W - MARGIN_X - 42 : MARGIN_X,
      subRuleY,
      42,
      2
    );
    this.ctx.fillStyle = '#e5ddd0';
    this.ctx.fillRect(
      this.isRtl ? MARGIN_X : MARGIN_X + 46,
      subRuleY + 0.5,
      CONTENT_W - 46,
      1
    );
    this.y += catHeaderH;

    for (let i = 0; i < items.length; i += 2) {
      const pair = items.slice(i, i + 2);
      const row = i === 0 ? firstRow : measureRow(pair);
      if (i > 0) {
        this.ensureSpace(row.rowH + 14);
      }

      row.measured.forEach((m, colIdx) => {
        const visualCol = this.isRtl && !row.spanFull ? 1 - colIdx : colIdx;
        const colX = MARGIN_X + (row.spanFull ? 0 : visualCol * (halfW + colGap));
        const itemStartY = this.y;

        const railX = this.isRtl ? colX + row.cellW - 3.5 : colX;
        const textAnchorX = this.isRtl
          ? colX + row.cellW - railInset
          : colX + railInset;

        let curY = itemStartY;

        this.ctx.font = `700 18.5px ${this.fontStack}`;
        this.ctx.fillStyle = '#0b1120';
        for (const nl of m.nameLines) {
          this.ctx.fillText(nl, textAnchorX, curY);
          curY += 25;
        }

        if (m.descLines.length > 0) {
          curY += 4;
          this.ctx.font = `400 16px ${this.fontStack}`;
          this.ctx.fillStyle = '#334155';
          for (const dl of m.descLines) {
            this.ctx.fillText(dl, textAnchorX, curY);
            curY += 23;
          }
        }

        // Consistent gold side rail matching Sections 02-04 (zero card box)
        this.ctx.fillStyle = '#cc913d';
        this.ctx.fillRect(
          railX,
          itemStartY + 3,
          3.5,
          Math.max(20, curY - itemStartY - 5)
        );
      });

      this.y += row.rowH + 14;
    }

    this.y += 8;
  }

  drawPartnersSection(
    sectionTitle: string,
    partners: { category: string; name: string; role: string }[]
  ) {
    if (!partners.length) return;
    const colGap = 28;
    const halfW = (CONTENT_W - colGap) / 2;
    const railInset = 16;

    interface MeasuredPartnerRow {
      spanFull: boolean;
      cellW: number;
      rowH: number;
      measured: {
        p: { category: string; name: string; role: string };
        nameLines: string[];
        roleLines: string[];
      }[];
    }

    const rows: MeasuredPartnerRow[] = [];
    for (let i = 0; i < partners.length; i += 2) {
      const pair = partners.slice(i, i + 2);
      const spanFull = pair.length === 1;
      const cellW = spanFull ? CONTENT_W : halfW;
      const availW = cellW - railInset;

      const measured = pair.map((p) => {
        this.ctx.font = `700 18.5px ${this.fontStack}`;
        const nameLines = wrapTextLines(this.ctx, p.name, availW);
        this.ctx.font = `400 16px ${this.fontStack}`;
        const roleLines = p.role ? wrapTextLines(this.ctx, p.role, availW) : [];
        const h =
          21 +
          nameLines.length * 25 +
          (roleLines.length ? 3 + roleLines.length * 23 : 0);
        return { p, nameLines, roleLines, h };
      });

      rows.push({
        spanFull,
        cellW,
        rowH: Math.max(...measured.map((m) => m.h)),
        measured,
      });
    }

    const totalGridH = rows.reduce((sum, r) => sum + r.rowH + 16, 0);
    const fullSectionH = 54 + totalGridH;
    const maxPageBodyH = SAFE_BOTTOM_Y - 82;

    // Keep entire Partners section intact on one page whenever it fits comfortably
    if (fullSectionH <= maxPageBodyH) {
      this.ensureSpace(fullSectionH);
    } else if (rows.length > 0) {
      this.ensureSpace(54 + rows[0].rowH + 16);
    }

    this.renderSectionHeadingOnly(sectionTitle);

    rows.forEach((row, idx) => {
      if (idx > 0 && fullSectionH > maxPageBodyH) {
        this.ensureSpace(row.rowH + 16);
      }

      row.measured.forEach((m, colIdx) => {
        const visualCol = this.isRtl && !row.spanFull ? 1 - colIdx : colIdx;
        const colX = MARGIN_X + (row.spanFull ? 0 : visualCol * (halfW + colGap));
        const itemStartY = this.y;

        const railX = this.isRtl ? colX + row.cellW - 3.5 : colX;
        const textAnchorX = this.isRtl
          ? colX + row.cellW - railInset
          : colX + railInset;

        let curY = itemStartY;

        this.ctx.font = `700 14px ${this.fontStack}`;
        this.ctx.fillStyle = '#744a14';
        this.ctx.fillText(m.p.category.toUpperCase(), textAnchorX, curY);
        curY += 21;

        this.ctx.font = `700 18.5px ${this.fontStack}`;
        this.ctx.fillStyle = '#0b1120';
        for (const nl of m.nameLines) {
          this.ctx.fillText(nl, textAnchorX, curY);
          curY += 25;
        }

        if (m.roleLines.length > 0) {
          curY += 3;
          this.ctx.font = `400 16px ${this.fontStack}`;
          this.ctx.fillStyle = '#334155';
          for (const rl of m.roleLines) {
            this.ctx.fillText(rl, textAnchorX, curY);
            curY += 23;
          }
        }

        // Open borderless archival rail matching Sections 02-05
        this.ctx.fillStyle = '#cc913d';
        this.ctx.fillRect(
          railX,
          itemStartY + 3,
          3.5,
          Math.max(22, curY - itemStartY - 5)
        );
      });

      this.y += row.rowH + 16;
    });
  }

  finalizeToJpegs(footerBrand: string): Uint8Array<ArrayBuffer>[] {
    const total = this.pages.length;
    return this.pages.map((canvas, idx) => {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(MARGIN_X, FOOTER_Y - 15, CONTENT_W, 1.2);

        ctx.font = `500 16px ${this.fontStack}`;
        ctx.fillStyle = '#334155';
        ctx.direction = this.isRtl ? 'rtl' : 'ltr';
        ctx.textAlign = this.isRtl ? 'right' : 'left';
        ctx.fillText(footerBrand, this.anchorX, FOOTER_Y);

        ctx.direction = 'ltr';
        ctx.textAlign = this.isRtl ? 'left' : 'right';
        ctx.fillText(
          `${idx + 1} / ${total}`,
          this.isRtl ? MARGIN_X : PAGE_W - MARGIN_X,
          FOOTER_Y
        );
      }
      const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
      return dataUrlToUint8Array(dataUrl);
    });
  }
}

export async function downloadCVAsPdf({
  lang,
  cvDossier,
  layout,
  seo,
}: CVPdfExportOptions): Promise<string> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly even if FontFaceSet check fails
    }
  }

  const isRtl = lang === 'ar';
  const name = isRtl
    ? layout.brandNameAr || DEFAULT_LAYOUT_CONFIG.brandNameAr
    : (layout.brandNameEn || DEFAULT_LAYOUT_CONFIG.brandNameEn).toUpperCase();

  const subtitle = isRtl
    ? 'مصورة وثائقية · صحافة الصورة الإنسانية · مدربة توثيق مجتمعي'
    : 'Documentary Storyteller · Visual Journalist · Community Documentation Trainer';

  const email = seo.contactEmail || DEFAULT_SEO_CONFIG.contactEmail;
  const whatsappDigits = (seo.whatsappNumber || DEFAULT_SEO_CONFIG.whatsappNumber).replace(/^\+/, '');
  const whatsapp = `+${whatsappDigits}`;
  const contactLine = isRtl
    ? `${email}  |  واتساب: ${whatsapp}`
    : `${email}  |  WhatsApp: ${whatsapp}`;

  const stamp = isRtl
    ? 'ملف السيرة الذاتية المعتمد — الأرشيف التوثيقي'
    : 'Official Verified Curriculum Vitae — Documentary Archive';

  const composer = new EditorialPdfComposer(isRtl, name);
  composer.drawHeroBanner(subtitle, contactLine, stamp);

  composer.drawStatsStrip([
    { value: '8+', label: isRtl ? 'سنوات توثيق' : 'Years Field Work' },
    { value: '12+', label: isRtl ? 'معرضاً دولياً' : 'Exhibitions' },
    { value: '15+', label: isRtl ? 'شريكاً أممياً' : 'UN & NGO Partners' },
    { value: '100%', label: isRtl ? 'معايير الحماية' : 'Dignity Standard' },
  ]);

  // 1. Manifesto
  composer.drawSectionHeader(isRtl ? '01. البيان الفني والمنهج التوثيقي' : '01. Documentary Manifesto');
  const statementText =
    (isRtl ? cvDossier?.artistStatementAr : cvDossier?.artistStatementEn) ||
    (isRtl ? 'ممارسة وثائقية وإنسانية معتمدة.' : 'Verified documentary photography practice.');
  composer.drawParagraph(statementText);
  composer.addSectionGap(8);

  // 2. Education
  const educationList = Array.isArray(cvDossier?.education) ? cvDossier.education : [];
  if (educationList.length > 0) {
    composer.drawSectionHeader(isRtl ? '02. المؤهلات الأكاديمية والتدريب' : '02. Academic Education & Training');
    educationList.forEach((edu) => {
      composer.drawMilestoneItem(
        String(edu.year || ''),
        String((isRtl ? edu.degreeAr : edu.degreeEn) || ''),
        String((isRtl ? edu.institutionAr : edu.institutionEn) || '')
      );
    });
    composer.addSectionGap(8);
  }

  // 3. Exhibitions
  const exhibitionsList = Array.isArray(cvDossier?.exhibitions) ? cvDossier.exhibitions : [];
  if (exhibitionsList.length > 0) {
    composer.drawSectionHeader(isRtl ? '03. المعارض والمشاركات الدولية' : '03. Curated Exhibitions');
    exhibitionsList.forEach((ex) => {
      const type = String((isRtl ? ex.typeAr : ex.typeEn) || '');
      const role = String((isRtl ? ex.roleAr : ex.roleEn) || '');
      const meta = [ex.year, type].filter(Boolean).join(' · ');
      composer.drawMilestoneItem(
        meta,
        String((isRtl ? ex.titleAr : ex.titleEn) || ''),
        String((isRtl ? ex.locationAr : ex.locationEn) || ''),
        role
      );
    });
    composer.addSectionGap(8);
  }

  // 4. Awards
  const awardsList = Array.isArray(cvDossier?.awards) ? cvDossier.awards : [];
  if (awardsList.length > 0) {
    composer.drawSectionHeader(isRtl ? '04. المنح والجوائز والزمالات' : '04. Grants, Fellowships & Awards');
    awardsList.forEach((award) => {
      composer.drawMilestoneItem(
        `${award.year || ''}${award.badge ? ` · ${award.badge}` : ''}`.trim(),
        String((isRtl ? award.titleAr : award.titleEn) || ''),
        String((isRtl ? award.organizationAr : award.organizationEn) || ''),
        String((isRtl ? award.descriptionAr : award.descriptionEn) || '')
      );
    });
    composer.addSectionGap(8);
  }

  // 5. Field Gear (Open Borderless 2-Column Archival Format per Category)
  const gearList = Array.isArray(cvDossier?.gear) ? cvDossier.gear : [];
  if (gearList.length > 0) {
    composer.drawSectionHeader(isRtl ? '05. العتاد والتجهيزات الميدانية' : '05. Field Production Kit', 130);
    gearList.forEach((kit) => {
      const cat = String((isRtl ? kit.categoryAr : kit.categoryEn) || '');
      const items = (Array.isArray(kit.items) ? kit.items : []).map((item) => ({
        name: String(item.name || ''),
        description: String((isRtl ? item.descriptionAr : item.descriptionEn) || ''),
      }));
      composer.drawGearCategory(cat, items);
    });
    composer.addSectionGap(6);
  }

  // 6. Partners (Open Borderless 2-Column Archival Layout with Full Section Integrity)
  const clientsList = Array.isArray(cvDossier?.clients) ? cvDossier.clients : [];
  if (clientsList.length > 0) {
    composer.drawPartnersSection(
      isRtl ? '06. الشركاء والهيئات الدولية' : '06. Institutional Partners',
      clientsList.map((client) => ({
        category: String(client.category || 'partner'),
        name: String(client.name || ''),
        role: String((isRtl ? client.roleAr : client.roleEn) || ''),
      }))
    );
  }

  const footerText = isRtl
    ? `${name} — سيرة مهنية موثقة ومحدثة`
    : `${name} — Verified Documentary Portfolio CV`;

  const jpegPages = composer.finalizeToJpegs(footerText);
  if (!jpegPages.length) {
    throw new Error('No pages rendered for PDF export.');
  }

  const pdfBlob = buildPdfFromJpegPages(jpegPages);
  if (!pdfBlob || pdfBlob.size < 4096) {
    throw new Error('Assembled PDF document failed non-empty size verification.');
  }

  const slug =
    (layout.brandNameEn || DEFAULT_LAYOUT_CONFIG.brandNameEn)
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'Photographer';
  const fileName = `${slug}-CV-${isRtl ? 'AR' : 'EN'}.pdf`;
  const url = URL.createObjectURL(pdfBlob);
  const link = document.createElement('a');
  link.style.display = 'none';
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Keep blob URL alive long enough for slower mobile download managers
  setTimeout(() => URL.revokeObjectURL(url), 30000);

  return fileName;
}
