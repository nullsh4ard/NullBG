import { removeBackground, type Config } from '@imgly/background-removal';
import type { DeviceMode, ModelPreset, ProgressStage } from '../types/editor';

export interface RemovalProgress {
  stage: ProgressStage;
  progress: number;
}

export function supportsWebGPU(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator;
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

export async function runBackgroundRemoval(
  imageSource: string | Blob,
  options: {
    model: ModelPreset;
    device?: DeviceMode;
    onProgress?: (info: RemovalProgress) => void;
  },
): Promise<Blob> {
  const preferredDevice: 'gpu' | 'cpu' =
    options.device === 'cpu'
      ? 'cpu'
      : options.device === 'gpu'
        ? 'gpu'
        : supportsWebGPU()
          ? 'gpu'
          : 'cpu';

  const buildConfig = (device: 'gpu' | 'cpu'): Config => ({
    model: options.model,
    device,
    output: {
      format: 'image/png',
      quality: 1,
    },
    progress: (key: string, current: number, total: number) => {
      options.onProgress?.(mapProgress(key, current, total));
    },
  });

  try {
    return await removeBackground(imageSource, buildConfig(preferredDevice));
  } catch (err) {
    if (preferredDevice === 'gpu') {
      console.warn('WebGPU background removal failed, falling back to CPU WASM:', err);
      return await removeBackground(imageSource, buildConfig('cpu'));
    }
    throw err;
  }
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
 * Extracts the alpha channel of the AI cutout PNG into a dedicated grayscale-alpha mask canvas
 * matching the original image's exact pixel dimensions.
 * Storing alpha in a mask canvas allows fast non-destructive Erase/Restore brush strokes
 * and real-time background/shadow compositing.
 */
export async function extractAlphaMask(
  cutoutBlob: Blob,
  targetWidth: number,
  targetHeight: number,
): Promise<{ maskCanvas: HTMLCanvasElement; cutoutUrl: string }> {
  const cutoutUrl = URL.createObjectURL(cutoutBlob);
  try {
    const img = await loadImageElement(cutoutUrl);
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = targetWidth;
    maskCanvas.height = targetHeight;
    const ctx = maskCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D context for mask canvas');
    }
    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
    const data = imageData.data;
    // Convert pixels into a pure white RGBA mask preserving the exact alpha channel
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
    }
    ctx.putImageData(imageData, 0, 0);

    return { maskCanvas, cutoutUrl };
  } catch (err) {
    URL.revokeObjectURL(cutoutUrl);
    throw err;
  }
}
