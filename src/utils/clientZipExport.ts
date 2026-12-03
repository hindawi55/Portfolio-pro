import { ClientProofPhoto } from '../data/clientPortalData';
import { getPhotoUrl } from '../data/portfolioData';

export interface ZipExportResult {
  downloadedCount: number;
  totalCount: number;
  skippedCount: number;
  filename: string;
}

// Standard IEEE 802.3 CRC-32 lookup table for ZIP Store archive integrity
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function inferExtension(url: string, mimeType: string): string {
  const cleanMime = mimeType.toLowerCase();
  if (cleanMime.includes('png')) return 'png';
  if (cleanMime.includes('webp')) return 'webp';
  if (cleanMime.includes('jpeg') || cleanMime.includes('jpg')) return 'jpg';
  const cleanPath = url.split('?')[0].split('#')[0];
  const extMatch = cleanPath.match(/\.([a-z0-9]{2,5})$/i);
  return extMatch ? extMatch[1].toLowerCase() : 'jpg';
}

function buildDosTimestamp(date: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, date.getFullYear());
  const dosTime =
    ((date.getHours() & 0x1f) << 11) |
    ((date.getMinutes() & 0x3f) << 5) |
    ((date.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((year - 1980) & 0x7f) << 9) |
    (((date.getMonth() + 1) & 0x0f) << 5) |
    (date.getDate() & 0x1f);
  return { dosTime, dosDate };
}

interface ZipEntry {
  nameBytes: Uint8Array;
  data: Uint8Array;
  crc32: number;
  offset: number;
}

function assembleZipBlob(entries: ZipEntry[]): Blob {
  const encoder = new TextEncoder();
  const now = buildDosTimestamp(new Date());
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  entries.forEach((entry) => {
    entry.offset = offset;
    const localHeader = new Uint8Array(30 + entry.nameBytes.length);
    const view = new DataView(localHeader.buffer);

    view.setUint32(0, 0x04034b50, true); // Local file header signature
    view.setUint16(4, 20, true); // Version needed to extract (2.0)
    view.setUint16(6, 0x0800, true); // UTF-8 filename flag
    view.setUint16(8, 0, true); // Compression method 0 (Store)
    view.setUint16(10, now.dosTime, true);
    view.setUint16(12, now.dosDate, true);
    view.setUint32(14, entry.crc32, true);
    view.setUint32(18, entry.data.length, true);
    view.setUint32(22, entry.data.length, true);
    view.setUint16(26, entry.nameBytes.length, true);
    view.setUint16(28, 0, true);
    localHeader.set(entry.nameBytes, 30);

    localParts.push(localHeader, entry.data);
    offset += localHeader.length + entry.data.length;

    const centralHeader = new Uint8Array(46 + entry.nameBytes.length);
    const cView = new DataView(centralHeader.buffer);
    cView.setUint32(0, 0x02014b50, true); // Central directory signature
    cView.setUint16(4, 20, true);
    cView.setUint16(6, 20, true);
    cView.setUint16(8, 0x0800, true);
    cView.setUint16(10, 0, true);
    cView.setUint16(12, now.dosTime, true);
    cView.setUint16(14, now.dosDate, true);
    cView.setUint32(16, entry.crc32, true);
    cView.setUint32(20, entry.data.length, true);
    cView.setUint32(24, entry.data.length, true);
    cView.setUint16(28, entry.nameBytes.length, true);
    cView.setUint16(30, 0, true);
    cView.setUint16(32, 0, true);
    cView.setUint16(34, 0, true);
    cView.setUint16(36, 0, true);
    cView.setUint32(38, 0, true);
    cView.setUint32(42, entry.offset, true);
    centralHeader.set(entry.nameBytes, 46);

    centralParts.push(centralHeader);
  });

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const eocd = new Uint8Array(22);
  const eView = new DataView(eocd.buffer);
  eView.setUint32(0, 0x06054b50, true);
  eView.setUint16(4, 0, true);
  eView.setUint16(6, 0, true);
  eView.setUint16(8, entries.length, true);
  eView.setUint16(10, entries.length, true);
  eView.setUint32(12, centralSize, true);
  eView.setUint32(16, offset, true);
  eView.setUint16(20, 0, true);

  void encoder;
  const blobParts: BlobPart[] = [
    ...localParts.map((part) => new Uint8Array(part)),
    ...centralParts.map((part) => new Uint8Array(part)),
    new Uint8Array(eocd),
  ];
  return new Blob(blobParts, { type: 'application/zip' });
}

export async function createAndDownloadSessionZip(
  pin: string,
  photos: ClientProofPhoto[]
): Promise<ZipExportResult> {
  const encoder = new TextEncoder();
  const entries: ZipEntry[] = [];
  let skippedCount = 0;

  for (let i = 0; i < photos.length; i++) {
    const photo = photos[i];
    const sourceUrl = photo.masterUrl?.trim() || getPhotoUrl(photo.folder, photo.file);
    try {
      const response = await fetch(sourceUrl, { mode: 'cors' });
      if (!response.ok) {
        skippedCount += 1;
        continue;
      }
      const buffer = await response.arrayBuffer();
      const data = new Uint8Array(buffer);
      if (data.length === 0) {
        skippedCount += 1;
        continue;
      }
      const ext = inferExtension(sourceUrl, response.headers.get('content-type') || '');
      const safeId = (photo.id || `photo-${i + 1}`).replace(/[^\w.-]+/g, '_');
      const entryName = `${String(i + 1).padStart(2, '0')}_${safeId}.${ext}`;

      entries.push({
        nameBytes: encoder.encode(entryName),
        data,
        crc32: computeCrc32(data),
        offset: 0,
      });
    } catch {
      skippedCount += 1;
    }
  }

  const safePin = pin.replace(/[^\w-]+/g, '') || 'gallery';
  const filename = `EAO-Session-${safePin}.zip`;

  if (entries.length > 0) {
    const zipBlob = assembleZipBlob(entries);
    const objectUrl = URL.createObjectURL(zipBlob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
  }

  return {
    downloadedCount: entries.length,
    totalCount: photos.length,
    skippedCount,
    filename,
  };
}
