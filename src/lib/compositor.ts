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
}

export function renderComposite({
  targetCanvas,
  originalImage,
  maskCanvas,
  background,
  bgImage,
  shadow,
  forceOpaqueWhite = false,
}: RenderCompositeOptions): void {
  const width = maskCanvas.width;
  const height = maskCanvas.height;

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
    // Slightly overscale to avoid blurred dark edge artifacts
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

  // 2. Build masked foreground on a scratch canvas
  const fgCanvas = document.createElement('canvas');
  fgCanvas.width = width;
  fgCanvas.height = height;
  const fgCtx = fgCanvas.getContext('2d');
  if (!fgCtx) return;

  fgCtx.drawImage(originalImage, 0, 0, width, height);
  fgCtx.globalCompositeOperation = 'destination-in';
  fgCtx.drawImage(maskCanvas, 0, 0, width, height);
  fgCtx.globalCompositeOperation = 'source-over';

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
  options: Omit<RenderCompositeOptions, 'targetCanvas' | 'forceOpaqueWhite'> & {
    format: ExportFormat;
    quality: number;
    autoCrop: boolean;
  },
): Promise<Blob> {
  const fullCanvas = document.createElement('canvas');
  renderComposite({
    ...options,
    targetCanvas: fullCanvas,
    forceOpaqueWhite: options.format === 'image/jpeg',
  });

  let outputCanvas = fullCanvas;

  if (options.autoCrop) {
    const bbox = computeMaskBoundingBox(options.maskCanvas);
    if (bbox && bbox.width > 0 && bbox.height > 0) {
      const cropped = document.createElement('canvas');
      cropped.width = bbox.width;
      cropped.height = bbox.height;
      const cropCtx = cropped.getContext('2d');
      if (cropCtx) {
        cropCtx.drawImage(
          fullCanvas,
          bbox.x,
          bbox.y,
          bbox.width,
          bbox.height,
          0,
          0,
          bbox.width,
          bbox.height,
        );
        outputCanvas = cropped;
      }
    }
  }

  return new Promise((resolve, reject) => {
    outputCanvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode image blob'));
      },
      options.format,
      options.format === 'image/png' ? undefined : options.quality,
    );
  });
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
