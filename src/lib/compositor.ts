import { releaseCanvas } from './bgRemoval';
import type {
  BackgroundConfig,
  ExportFormat,
  GradientPreset,
  ShadowConfig,
} from '../types/editor';

export const SOLID_COLOR_PRESETS: string[] = [
  '#FFFFFF',
  '#0F172A',
  '#EF4444',
  '#F59E0B',
  '#10B981',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
];

export const GRADIENT_PRESETS: GradientPreset[] = [
  {
    id: 'ocean',
    label: 'Ocean Blue',
    css: 'linear-gradient(135deg, #2563EB 0%, #06B6D4 100%)',
    angleDeg: 135,
    stops: [
      { offset: 0, color: '#2563EB' },
      { offset: 1, color: '#06B6D4' },
    ],
  },
  {
    id: 'sunset',
    label: 'Sunset Peach',
    css: 'linear-gradient(135deg, #F97316 0%, #EC4899 100%)',
    angleDeg: 135,
    stops: [
      { offset: 0, color: '#F97316' },
      { offset: 1, color: '#EC4899' },
    ],
  },
  {
    id: 'aurora',
    label: 'Emerald Mint',
    css: 'linear-gradient(135deg, #10B981 0%, #3B82F6 100%)',
    angleDeg: 135,
    stops: [
      { offset: 0, color: '#10B981' },
      { offset: 1, color: '#3B82F6' },
    ],
  },
  {
    id: 'lavender',
    label: 'Studio Violet',
    css: 'linear-gradient(135deg, #6366F1 0%, #A855F7 100%)',
    angleDeg: 135,
    stops: [
      { offset: 0, color: '#6366F1' },
      { offset: 1, color: '#A855F7' },
    ],
  },
  {
    id: 'slate',
    label: 'Dark Studio',
    css: 'linear-gradient(135deg, #0F172A 0%, #334155 100%)',
    angleDeg: 135,
    stops: [
      { offset: 0, color: '#0F172A' },
      { offset: 1, color: '#334155' },
    ],
  },
  {
    id: 'silk',
    label: 'Soft Paper',
    css: 'linear-gradient(135deg, #F8FAFC 0%, #E2E8F0 100%)',
    angleDeg: 135,
    stops: [
      { offset: 0, color: '#F8FAFC' },
      { offset: 1, color: '#E2E8F0' },
    ],
  },
];

let scratchCanvas: HTMLCanvasElement | null = null;

function getScratchCanvas(width: number, height: number): HTMLCanvasElement {
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
  }
  if (scratchCanvas.width !== width || scratchCanvas.height !== height) {
    scratchCanvas.width = width;
    scratchCanvas.height = height;
  }
  return scratchCanvas;
}

export function releaseScratchCanvas(): void {
  releaseCanvas(scratchCanvas);
  scratchCanvas = null;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
): void {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const targetRatio = targetW / Math.max(1, targetH);

  let drawW = targetW;
  let drawH = targetH;
  let offsetX = 0;
  let offsetY = 0;

  if (imgRatio > targetRatio) {
    drawH = targetH;
    drawW = targetH * imgRatio;
    offsetX = (targetW - drawW) / 2;
  } else {
    drawW = targetW;
    drawH = targetW / imgRatio;
    offsetY = (targetH - drawH) / 2;
  }

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function drawGradientBackground(
  ctx: CanvasRenderingContext2D,
  preset: GradientPreset,
  width: number,
  height: number,
): void {
  const rad = ((preset.angleDeg - 90) * Math.PI) / 180;
  const cx = width / 2;
  const cy = height / 2;
  const len = Math.sqrt(width * width + height * height) / 2;
  const x0 = cx - Math.cos(rad) * len;
  const y0 = cy - Math.sin(rad) * len;
  const x1 = cx + Math.cos(rad) * len;
  const y1 = cy + Math.sin(rad) * len;

  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const stop of preset.stops) {
    grad.addColorStop(stop.offset, stop.color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

export interface RenderCompositeOptions {
  targetCanvas: HTMLCanvasElement;
  originalImage: HTMLImageElement;
  maskCanvas: HTMLCanvasElement;
  background: BackgroundConfig;
  bgImage?: HTMLImageElement | null;
  shadow: ShadowConfig;
  forceOpaqueWhite?: boolean;
  outputWidth?: number;
  outputHeight?: number;
}

export function renderComposite({
  targetCanvas,
  originalImage,
  maskCanvas,
  background,
  bgImage,
  shadow,
  forceOpaqueWhite = false,
  outputWidth,
  outputHeight,
}: RenderCompositeOptions): void {
  const width = outputWidth ?? (originalImage.naturalWidth || maskCanvas.width);
  const height = outputHeight ?? (originalImage.naturalHeight || maskCanvas.height);

  if (width <= 0 || height <= 0) return;

  if (targetCanvas.width !== width || targetCanvas.height !== height) {
    targetCanvas.width = width;
    targetCanvas.height = height;
  }

  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, width, height);

  // 1. Background layer
  if (background.type === 'transparent') {
    if (forceOpaqueWhite) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
    }
  } else if (background.type === 'color') {
    ctx.fillStyle = background.color;
    ctx.fillRect(0, 0, width, height);
  } else if (background.type === 'gradient') {
    const preset =
      GRADIENT_PRESETS.find((g) => g.id === background.gradientId) ?? GRADIENT_PRESETS[0];
    drawGradientBackground(ctx, preset, width, height);
  } else if (background.type === 'blur') {
    ctx.save();
    const scaleFactor = Math.max(width, height) / 1000;
    const blurPx = Math.max(1, background.blurAmount * Math.max(0.75, scaleFactor));
    ctx.filter = `blur(${blurPx}px)`;
    const pad = blurPx * 2;
    ctx.drawImage(originalImage, -pad, -pad, width + pad * 2, height + pad * 2);
    ctx.restore();
  } else if (background.type === 'image') {
    if (bgImage) {
      drawCoverImage(ctx, bgImage, width, height);
    } else if (forceOpaqueWhite) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
    }
  }

  // 2. Build masked foreground on a single reusable scratch canvas
  const fgCanvas = getScratchCanvas(width, height);
  const fgCtx = fgCanvas.getContext('2d');
  if (!fgCtx) return;

  fgCtx.save();
  fgCtx.globalCompositeOperation = 'source-over';
  fgCtx.clearRect(0, 0, width, height);
  fgCtx.imageSmoothingEnabled = true;
  fgCtx.imageSmoothingQuality = 'high';
  fgCtx.drawImage(originalImage, 0, 0, width, height);
  fgCtx.globalCompositeOperation = 'destination-in';
  fgCtx.drawImage(maskCanvas, 0, 0, width, height);
  fgCtx.restore();

  // 3. Optional drop shadow under foreground
  if (shadow.enabled) {
    ctx.save();
    const scale = Math.max(width, height) / 1000;
    ctx.shadowColor = `rgba(15, 23, 42, ${shadow.opacity})`;
    ctx.shadowBlur = shadow.blur * Math.max(0.8, scale);
    ctx.shadowOffsetX = shadow.offsetX * Math.max(0.8, scale);
    ctx.shadowOffsetY = shadow.offsetY * Math.max(0.8, scale);
    ctx.drawImage(fgCanvas, 0, 0);
    ctx.restore();
  }

  // 4. Composite crisp foreground
  ctx.drawImage(fgCanvas, 0, 0);
}

export function computeMaskBoundingBox(
  maskCanvas: HTMLCanvasElement,
): { x: number; y: number; width: number; height: number } | null {
  const ctx = maskCanvas.getContext('2d');
  if (!ctx) return null;
  const { width, height } = maskCanvas;
  if (width <= 0 || height <= 0) return null;

  const data = ctx.getImageData(0, 0, width, height).data;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width * 4;
    for (let x = 0; x < width; x++) {
      const alpha = data[rowOffset + x * 4 + 3];
      if (alpha > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return null;
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };
}

export async function exportCompositeBlob(
  options: Omit<
    RenderCompositeOptions,
    'targetCanvas' | 'forceOpaqueWhite' | 'outputWidth' | 'outputHeight'
  > & {
    format: ExportFormat;
    quality: number;
    autoCrop: boolean;
  },
): Promise<Blob> {
  const fullWidth = options.originalImage.naturalWidth || options.maskCanvas.width;
  const fullHeight = options.originalImage.naturalHeight || options.maskCanvas.height;

  const fullCanvas = document.createElement('canvas');
  let croppedCanvas: HTMLCanvasElement | null = null;

  try {
    renderComposite({
      ...options,
      targetCanvas: fullCanvas,
      forceOpaqueWhite: options.format === 'image/jpeg',
      outputWidth: fullWidth,
      outputHeight: fullHeight,
    });

    let outputCanvas = fullCanvas;

    if (options.autoCrop) {
      const bbox = computeMaskBoundingBox(options.maskCanvas);
      if (bbox && bbox.width > 0 && bbox.height > 0) {
        const scaleX = fullWidth / Math.max(1, options.maskCanvas.width);
        const scaleY = fullHeight / Math.max(1, options.maskCanvas.height);

        const sx = Math.max(0, Math.floor(bbox.x * scaleX));
        const sy = Math.max(0, Math.floor(bbox.y * scaleY));
        const sw = Math.min(fullWidth - sx, Math.max(1, Math.ceil(bbox.width * scaleX)));
        const sh = Math.min(fullHeight - sy, Math.max(1, Math.ceil(bbox.height * scaleY)));

        croppedCanvas = document.createElement('canvas');
        croppedCanvas.width = sw;
        croppedCanvas.height = sh;
        const cropCtx = croppedCanvas.getContext('2d');
        if (cropCtx) {
          cropCtx.drawImage(fullCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
          outputCanvas = croppedCanvas;
        }
      }
    }

    return await new Promise<Blob>((resolve, reject) => {
      outputCanvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to encode image blob'));
        },
        options.format,
        options.format === 'image/png' ? undefined : options.quality,
      );
    });
  } finally {
    releaseCanvas(fullCanvas);
    releaseCanvas(croppedCanvas);
    releaseScratchCanvas();
  }
}

export function getExtensionForFormat(format: ExportFormat): string {
  switch (format) {
    case 'image/webp':
      return 'webp';
    case 'image/jpeg':
      return 'jpg';
    default:
      return 'png';
  }
}

export function stripFileExtension(filename: string): string {
  return filename.replace(/\.[^/.]+$/, '') || 'image';
}
