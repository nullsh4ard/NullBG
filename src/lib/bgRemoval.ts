import { removeBackground, type Config } from '@imgly/background-removal';
import type { DeviceMode, ModelPreset, ProgressStage } from '../types/editor';

export interface RemovalProgress {
  stage: ProgressStage;
  progress: number;
}

export function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile/i.test(ua)) {
    return true;
  }
  if (typeof window !== 'undefined' && typeof screen !== 'undefined') {
    return navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) <= 1024;
  }
  return false;
}

export function supportsWebGPU(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator;
}

export function releaseCanvas(canvas: HTMLCanvasElement | null | undefined): void {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

function fitDimensions(
  srcW: number,
  srcH: number,
  maxDim: number,
): { width: number; height: number; scaled: boolean } {
  const longest = Math.max(srcW, srcH);
  if (longest <= maxDim || longest <= 0) {
    return { width: srcW, height: srcH, scaled: false };
  }
  const scale = maxDim / longest;
  return {
    width: Math.max(1, Math.round(srcW * scale)),
    height: Math.max(1, Math.round(srcH * scale)),
    scaled: true,
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode resized image blob'));
      },
      mimeType,
      quality,
    );
  });
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = src;
  });
}

/**
 * Caps working image dimensions (2048px on mobile, 4096px on desktop) so 12MP-48MP
 * phone camera photos do not blow past mobile browser tab memory limits.
 * Returns the original blob untouched if already within bounds.
 */
export async function normalizeImageForWorkingResolution(
  blob: Blob,
): Promise<{ blob: Blob; width: number; height: number }> {
  const maxDim = isMobileDevice() ? 2048 : 4096;
  const tempUrl = URL.createObjectURL(blob);
  const canvas = document.createElement('canvas');

  try {
    const img = await loadImageElement(tempUrl);
    const srcW = img.naturalWidth;
    const srcH = img.naturalHeight;
    const { width, height, scaled } = fitDimensions(srcW, srcH, maxDim);

    if (!scaled) {
      return { blob, width: srcW, height: srcH };
    }

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { blob, width: srcW, height: srcH };
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    const outputMime =
      blob.type === 'image/png' || blob.type === 'image/webp' ? blob.type : 'image/jpeg';
    const resizedBlob = await canvasToBlob(
      canvas,
      outputMime,
      outputMime === 'image/png' ? undefined : 0.94,
    );
    return { blob: resizedBlob, width, height };
  } finally {
    releaseCanvas(canvas);
    URL.revokeObjectURL(tempUrl);
  }
}

/**
 * Prepares a compact JPEG input sized to match ISNet's inference window (<= 896px mobile,
 * <= 1024px desktop) before invoking @imgly/background-removal, reducing WASM heap spikes ~15x.
 */
export async function prepareAiInputBlob(
  imageUrl: string,
  maxDim: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  const img = await loadImageElement(imageUrl);
  const { width, height } = fitDimensions(img.naturalWidth, img.naturalHeight, maxDim);

  const canvas = document.createElement('canvas');
  try {
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D context for AI input preparation');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
    return { blob, width, height };
  } finally {
    releaseCanvas(canvas);
  }
}

function mapProgress(key: string, current: number, total: number): RemovalProgress {
  const ratio = total > 0 ? Math.min(1, Math.max(0, current / total)) : 0;
  const pct = Math.round(ratio * 100);
  const lower = key.toLowerCase();
  const isFetching = lower.includes('fetch') || lower.includes('download');
  return {
    stage: isFetching ? 'downloading_model' : 'processing',
    progress: pct,
  };
}

/**
 * Quickly checks whether a cutout PNG is completely blank/transparent (e.g. WebGPU FP16 NaN output).
 */
async function isCutoutEmpty(cutoutBlob: Blob): Promise<boolean> {
  const tempUrl = URL.createObjectURL(cutoutBlob);
  const canvas = document.createElement('canvas');
  try {
    const img = await loadImageElement(tempUrl);
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.drawImage(img, 0, 0, 64, 64);
    const data = ctx.getImageData(0, 0, 64, 64).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] > 12) return false;
    }
    return true;
  } finally {
    releaseCanvas(canvas);
    URL.revokeObjectURL(tempUrl);
  }
}

export async function runBackgroundRemoval(
  imageSource: string | Blob,
  options: {
    model: ModelPreset;
    device?: DeviceMode;
    onProgress?: (info: RemovalProgress) => void;
  },
): Promise<{ cutoutBlob: Blob; maskWidth: number; maskHeight: number }> {
  const mobile = isMobileDevice();
  const aiMaxDim = mobile ? 896 : 1024;

  // Never enable WebGPU on mobile browsers or for isnet_fp16 (WebGPU FP16 shaders can produce NaN/blank outputs).
  const preferredDevice: 'gpu' | 'cpu' =
    mobile || options.model === 'isnet_fp16' || options.device === 'cpu'
      ? 'cpu'
      : options.device === 'gpu' || supportsWebGPU()
        ? 'gpu'
        : 'cpu';

  let tempBlobUrl: string | null = null;
  let sourceUrl: string;
  if (typeof imageSource === 'string') {
    sourceUrl = imageSource;
  } else {
    tempBlobUrl = URL.createObjectURL(imageSource);
    sourceUrl = tempBlobUrl;
  }

  let prepared: { blob: Blob; width: number; height: number };
  try {
    prepared = await prepareAiInputBlob(sourceUrl, aiMaxDim);
  } finally {
    if (tempBlobUrl) URL.revokeObjectURL(tempBlobUrl);
  }

  const buildConfig = (model: ModelPreset, device: 'gpu' | 'cpu'): Config => ({
    model,
    device,
    proxyToWorker: false,
    output: {
      format: 'image/png',
      quality: 1,
    },
    progress: (key: string, current: number, total: number) => {
      options.onProgress?.(mapProgress(key, current, total));
    },
  });

  let lastError: unknown = null;

  const attemptRemoval = async (
    model: ModelPreset,
    device: 'gpu' | 'cpu',
  ): Promise<Blob | null> => {
    try {
      const blob = await removeBackground(prepared.blob, buildConfig(model, device));
      if (await isCutoutEmpty(blob)) {
        console.warn(`Empty transparent cutout from model=${model} on device=${device}`);
        lastError = new Error(`Model ${model} produced an empty cutout`);
        return null;
      }
      return blob;
    } catch (err) {
      console.warn(`Background removal failed for model=${model} device=${device}:`, err);
      lastError = err;
      return null;
    }
  };

  let cutoutBlob = await attemptRemoval(options.model, preferredDevice);

  if (!cutoutBlob && preferredDevice === 'gpu') {
    cutoutBlob = await attemptRemoval(options.model, 'cpu');
  }

  if (!cutoutBlob && options.model === 'isnet_fp16') {
    cutoutBlob = await attemptRemoval('isnet_quint8', 'cpu');
  }

  if (!cutoutBlob) {
    throw lastError instanceof Error
      ? lastError
      : new Error('Background removal failed');
  }

  return {
    cutoutBlob,
    maskWidth: prepared.width,
    maskHeight: prepared.height,
  };
}

/**
 * Extracts the alpha channel of the AI cutout PNG into a white-alpha mask canvas
 * at the compact AI resolution using Canvas 2D compositing (no ImageData heap copy).
 */
export async function extractAlphaMask(
  cutoutBlob: Blob,
  maskWidth: number,
  maskHeight: number,
): Promise<{ maskCanvas: HTMLCanvasElement; cutoutUrl: string }> {
  const cutoutUrl = URL.createObjectURL(cutoutBlob);
  try {
    const img = await loadImageElement(cutoutUrl);
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = maskWidth;
    maskCanvas.height = maskHeight;
    const ctx = maskCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D context for mask canvas');
    }

    ctx.clearRect(0, 0, maskWidth, maskHeight);
    ctx.drawImage(img, 0, 0, maskWidth, maskHeight);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, maskWidth, maskHeight);
    ctx.globalCompositeOperation = 'source-over';

    return { maskCanvas, cutoutUrl };
  } catch (err) {
    URL.revokeObjectURL(cutoutUrl);
    throw err;
  }
}
