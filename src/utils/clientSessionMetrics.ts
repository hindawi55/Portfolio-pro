import { Language } from '../types';
import { ClientProofPhoto } from '../data/clientPortalData';
import { getPhotoUrl } from '../data/portfolioData';

export interface ProbedImageMetrics {
  width?: number;
  height?: number;
  byteSize?: number;
}

export interface SessionMetricsSummary {
  totalBytes: number;
  formattedTotal: string;
  packageSizeLabel: string;
  resolutionSummary: string;
  knownByteCount: number;
  anyMasterUrl: boolean;
  isWebProofPackage: boolean;
}

export function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) {
    return `${mb >= 10 ? mb.toFixed(1) : mb.toFixed(2)} MB`;
  }
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function parseSizeLabelToBytes(label: string | undefined): number | null {
  if (!label) return null;
  const match = label.trim().match(/^([\d.,]+)\s*(b|kb|mb|gb)$/i);
  if (!match) return null;
  const numeric = Number(match[1].replace(/,/g, ''));
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  const unit = match[2].toLowerCase();
  if (unit === 'b') return Math.round(numeric);
  if (unit === 'kb') return Math.round(numeric * 1024);
  if (unit === 'mb') return Math.round(numeric * 1024 * 1024);
  if (unit === 'gb') return Math.round(numeric * 1024 * 1024 * 1024);
  return null;
}

export function parseResolutionLabel(
  label: string | undefined
): { width: number; height: number } | null {
  if (!label) return null;
  const match = label.match(/(\d{2,5})\s*[×xX]\s*(\d{2,5})/);
  if (!match) return null;
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return null;
  }
  return { width, height };
}

export function formatMegapixels(width: number, height: number): string {
  const mp = (width * height) / 1_000_000;
  return mp >= 1 ? `${mp.toFixed(1)} MP` : `${mp.toFixed(2)} MP`;
}

export function formatResolutionLabel(width: number, height: number): string {
  return `${width} × ${height} (${formatMegapixels(width, height)})`;
}

export function estimateDataUrlBytes(dataUrl: string): number | null {
  if (!dataUrl.startsWith('data:')) return null;
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;
  const meta = dataUrl.slice(0, commaIdx);
  const payload = dataUrl.slice(commaIdx + 1).trim();
  if (!meta.includes(';base64')) {
    return new TextEncoder().encode(decodeURIComponent(payload)).length;
  }
  const clean = payload.replace(/\s/g, '');
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

export async function readFileImageDimensions(
  file: File
): Promise<{ width?: number; height?: number }> {
  if (typeof URL === 'undefined' || typeof Image === 'undefined') return {};
  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise<{ width?: number; height?: number }>((resolve) => {
      const img = new Image();
      img.onload = () =>
        resolve({
          width: img.naturalWidth || undefined,
          height: img.naturalHeight || undefined,
        });
      img.onerror = () => resolve({});
      img.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImageDimensions(url: string): Promise<{ width?: number; height?: number }> {
  if (typeof Image === 'undefined') return Promise.resolve({});
  return new Promise((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    const timer = window.setTimeout(() => resolve({}), 5000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve({
        width: img.naturalWidth || undefined,
        height: img.naturalHeight || undefined,
      });
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve({});
    };
    img.src = url;
  });
}

function isSameOriginAssetUrl(url: string): boolean {
  if (url.startsWith('/') || url.startsWith('./') || url.startsWith('../')) return true;
  if (typeof window === 'undefined') return false;
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.origin === window.location.origin;
  } catch {
    return false;
  }
}

async function probeAssetByteSize(url: string): Promise<number | undefined> {
  const dataBytes = estimateDataUrlBytes(url);
  if (dataBytes !== null) return dataBytes;
  if (typeof fetch === 'undefined') return undefined;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? window.setTimeout(() => controller.abort(), 4500) : undefined;
  try {
    const headRes = await fetch(url, {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller?.signal,
    });
    if (headRes.ok) {
      const lenHeader = headRes.headers.get('content-length');
      const parsed = lenHeader ? Number(lenHeader) : NaN;
      if (Number.isFinite(parsed) && parsed > 0) {
        return Math.round(parsed);
      }
    }

    // Some static dev servers omit Content-Length on HEAD; read exact Blob size for same-origin images
    if (isSameOriginAssetUrl(url)) {
      const getRes = await fetch(url, {
        cache: 'no-store',
        signal: controller?.signal,
      });
      if (getRes.ok) {
        const contentType = (getRes.headers.get('content-type') || '').toLowerCase();
        if (!contentType || contentType.startsWith('image/')) {
          const blob = await getRes.blob();
          if (blob.size > 0) return blob.size;
        }
      }
    }
    return undefined;
  } catch {
    return undefined;
  } finally {
    if (timer) window.clearTimeout(timer);
  }
}

export async function probePhotoUrlMetrics(url: string): Promise<ProbedImageMetrics> {
  if (!url) return {};
  const [dims, byteSize] = await Promise.all([
    loadImageDimensions(url),
    probeAssetByteSize(url),
  ]);
  return {
    width: dims.width,
    height: dims.height,
    byteSize,
  };
}

export function resolvePhotoByteSize(photo: ClientProofPhoto): number {
  if (typeof photo.byteSize === 'number' && Number.isFinite(photo.byteSize) && photo.byteSize > 0) {
    return photo.byteSize;
  }
  return parseSizeLabelToBytes(photo.filesize) || 0;
}

export function resolvePhotoDimensions(
  photo: ClientProofPhoto
): { width: number; height: number } | null {
  if (
    typeof photo.width === 'number' &&
    typeof photo.height === 'number' &&
    photo.width > 0 &&
    photo.height > 0
  ) {
    return { width: photo.width, height: photo.height };
  }
  return parseResolutionLabel(photo.resolution);
}

export function computeSessionMetricsSummary(
  photos: ClientProofPhoto[],
  lang: Language
): SessionMetricsSummary {
  const isAr = lang === 'ar';
  let totalBytes = 0;
  let knownByteCount = 0;
  let minPixels = Infinity;
  let maxPixels = 0;
  let minDims: { width: number; height: number } | null = null;
  let maxDims: { width: number; height: number } | null = null;
  let maxEdge = 0;

  photos.forEach((photo) => {
    const b = resolvePhotoByteSize(photo);
    if (b > 0) {
      totalBytes += b;
      knownByteCount += 1;
    }

    const dims = resolvePhotoDimensions(photo);
    if (dims) {
      const pixels = dims.width * dims.height;
      maxEdge = Math.max(maxEdge, dims.width, dims.height);
      if (pixels < minPixels) {
        minPixels = pixels;
        minDims = dims;
      }
      if (pixels > maxPixels) {
        maxPixels = pixels;
        maxDims = dims;
      }
    }
  });

  const formattedTotal = totalBytes > 0 ? formatByteSize(totalBytes) : '—';
  const count = photos.length;
  const anyMasterUrl = photos.some((p) => Boolean(p.masterUrl?.trim()));

  let packageSizeLabel: string;
  if (count === 0) {
    packageSizeLabel = isAr ? '0 صور' : '0 frames';
  } else if (knownByteCount === count) {
    packageSizeLabel = isAr
      ? `${formattedTotal} · ${count} ${count === 1 ? 'صورة' : 'صور'}`
      : `${formattedTotal} · ${count} ${count === 1 ? 'frame' : 'frames'}`;
  } else if (knownByteCount > 0) {
    packageSizeLabel = isAr
      ? `~${formattedTotal} (${knownByteCount}/${count} مقاسة)`
      : `~${formattedTotal} (${knownByteCount}/${count} sized)`;
  } else {
    packageSizeLabel = isAr
      ? `${count} ملفات مرتبطة`
      : `${count} linked files`;
  }

  let resolutionSummary: string;
  if (minDims && maxDims) {
    const minTyped = minDims as { width: number; height: number };
    const maxTyped = maxDims as { width: number; height: number };
    if (minTyped.width === maxTyped.width && minTyped.height === maxTyped.height) {
      resolutionSummary = formatResolutionLabel(minTyped.width, minTyped.height);
    } else {
      resolutionSummary = `${minTyped.width}×${minTyped.height} – ${maxTyped.width}×${maxTyped.height}`;
    }
  } else {
    resolutionSummary = isAr ? 'وفق دقة المصدر الأصلي' : 'Source Native Resolution';
  }

  return {
    totalBytes,
    formattedTotal,
    packageSizeLabel: packageSizeLabel.slice(0, 80),
    resolutionSummary,
    knownByteCount,
    anyMasterUrl,
    isWebProofPackage: !anyMasterUrl && maxEdge > 0 && maxEdge <= 1600,
  };
}

export async function hydrateMissingPhotoMetrics(
  photos: ClientProofPhoto[]
): Promise<{ photos: ClientProofPhoto[]; changed: boolean }> {
  let changed = false;

  const updated = await Promise.all(
    photos.map(async (photo) => {
      const needsBytes = typeof photo.byteSize !== 'number' || photo.byteSize <= 0;
      const needsDims =
        typeof photo.width !== 'number' ||
        typeof photo.height !== 'number' ||
        photo.width <= 0 ||
        photo.height <= 0;

      if (!needsBytes && !needsDims) {
        return photo;
      }

      const url = getPhotoUrl(photo.folder, photo.file);
      const probed = await probePhotoUrlMetrics(url);
      if (!probed.byteSize && !probed.width && !probed.height) {
        return photo;
      }

      changed = true;
      const nextWidth = probed.width || photo.width;
      const nextHeight = probed.height || photo.height;
      const nextByteSize = probed.byteSize || photo.byteSize;

      return {
        ...photo,
        ...(nextWidth && nextHeight
          ? {
              width: nextWidth,
              height: nextHeight,
              resolution: formatResolutionLabel(nextWidth, nextHeight),
            }
          : {}),
        ...(nextByteSize
          ? {
              byteSize: nextByteSize,
              filesize: formatByteSize(nextByteSize),
            }
          : {}),
      };
    })
  );

  return { photos: updated, changed };
}
