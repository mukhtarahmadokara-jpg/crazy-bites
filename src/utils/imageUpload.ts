import { PRODUCT_LIMITS } from '../types';

export interface CompressOptions {
  maxDimension?: number;
  maxChars?: number;
}

const DEFAULT_MAX_DIMENSION = 640;
const DEFAULT_MAX_CHARS = 165000;
const MAX_RAW_FILE_BYTES = 12 * 1024 * 1024; // 12 MB safety cap before client-side resize

export function toCatalogSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

export function isValidImageValue(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > PRODUCT_LIMITS.imageMaxLength) return false;
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(trimmed)
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the selected image. Please try a JPG, PNG, or WebP photo.'));
    img.src = src;
  });
}

function renderCompressedJpeg(img: HTMLImageElement, maxDimension: number, quality: number): string {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) {
    throw new Error('Selected image has invalid dimensions.');
  }

  let targetW = srcW;
  let targetH = srcH;
  if (Math.max(srcW, srcH) > maxDimension) {
    if (srcW >= srcH) {
      targetW = maxDimension;
      targetH = Math.max(1, Math.round((srcH / srcW) * maxDimension));
    } else {
      targetH = maxDimension;
      targetW = Math.max(1, Math.round((srcW / srcH) * maxDimension));
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for image compression.');
  }

  // Fill white behind transparent PNG/WebP before encoding to JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Compresses a user-selected image file into a compact JPEG data URL
 * so it can be stored reliably inside Firestore (shared live for all customers
 * without needing Firebase Storage provisioning).
 */
export async function compressImageFile(
  file: File,
  options: CompressOptions = {}
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Image file is too large (max 12 MB). Please pick a smaller photo.');
  }

  const maxChars = options.maxChars ?? DEFAULT_MAX_CHARS;
  const initialDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);

  const dimensionSteps = Array.from(new Set([initialDimension, 520, 420, 320]));
  const qualitySteps = [0.76, 0.66, 0.56, 0.46, 0.36];

  for (const dim of dimensionSteps) {
    for (const q of qualitySteps) {
      const candidate = renderCompressedJpeg(img, dim, q);
      if (candidate.length <= maxChars) {
        return candidate;
      }
    }
  }

  throw new Error('Image is still too large after compression. Please choose a simpler or smaller photo.');
}
