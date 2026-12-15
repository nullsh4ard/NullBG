import * as ort from 'onnxruntime-web';
import { releaseCanvas } from './bgRemoval';
import type { SmartBrushPoint } from './smartBrush';

const VISION_ENCODER_URL =
  'https://huggingface.co/Xenova/slimsam-77-uniform/resolve/main/onnx/vision_encoder_quantized.onnx';
const MASK_DECODER_URL =
  'https://huggingface.co/Xenova/slimsam-77-uniform/resolve/main/onnx/prompt_encoder_mask_decoder_quantized.onnx';
const CACHE_NAME = 'nullbg-slimsam-v1';

const SAM_SIZE = 1024;
const IMAGENET_MEAN = [0.485, 0.456, 0.406] as const;
const IMAGENET_STD = [0.229, 0.224, 0.225] as const;

export type AiSelectStage = 'loading_model' | 'encoding' | 'decoding';

interface CachedEmbedding {
  imageUrl: string;
  imageEmbeddings: ort.Tensor;
  imagePositionalEmbeddings: ort.Tensor;
  scaledW: number;
  scaledH: number;
}

let encoderSession: ort.InferenceSession | null = null;
let decoderSession: ort.InferenceSession | null = null;
let sessionPromise: Promise<{
  encoder: ort.InferenceSession;
  decoder: ort.InferenceSession;
}> | null = null;

let cachedEmbedding: CachedEmbedding | null = null;

async function fetchCachedModel(url: string): Promise<ArrayBuffer> {
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await window.caches.open(CACHE_NAME);
      const cached = await cache.match(url);
      if (cached) {
        return await cached.arrayBuffer();
      }
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Failed to fetch model (${res.status})`);
      }
      const clone = res.clone();
      const buf = await res.arrayBuffer();
      await cache.put(url, clone).catch(() => {});
      return buf;
    } catch (err) {
      console.warn('Cache Storage unavailable for SlimSAM, fetching directly:', err);
    }
  }

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch model (${res.status})`);
  }
  return await res.arrayBuffer();
}

async function ensureSessions(
  onStatus?: (stage: AiSelectStage) => void,
): Promise<{ encoder: ort.InferenceSession; decoder: ort.InferenceSession }> {
  if (encoderSession && decoderSession) {
    return { encoder: encoderSession, decoder: decoderSession };
  }
  if (sessionPromise) {
    onStatus?.('loading_model');
    return await sessionPromise;
  }

  onStatus?.('loading_model');
  sessionPromise = (async () => {
    if (!ort.env.wasm.wasmPaths) {
      ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.21.0/dist/';
    }
    ort.env.wasm.proxy = false;
    if (typeof crossOriginIsolated !== 'undefined' && !crossOriginIsolated) {
      ort.env.wasm.numThreads = 1;
    }

    const [encoderBuf, decoderBuf] = await Promise.all([
      fetchCachedModel(VISION_ENCODER_URL),
      fetchCachedModel(MASK_DECODER_URL),
    ]);

    const sessionOptions: ort.InferenceSession.SessionOptions = {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
    };

    const [enc, dec] = await Promise.all([
      ort.InferenceSession.create(encoderBuf, sessionOptions),
      ort.InferenceSession.create(decoderBuf, sessionOptions),
    ]);

    encoderSession = enc;
    decoderSession = dec;
    return { encoder: enc, decoder: dec };
  })();

  try {
    return await sessionPromise;
  } catch (err) {
    sessionPromise = null;
    throw err;
  }
}

export function clearAiObjectEmbeddingCache(): void {
  if (!cachedEmbedding) return;
  try {
    cachedEmbedding.imageEmbeddings.dispose();
    cachedEmbedding.imagePositionalEmbeddings.dispose();
  } catch {
    // Ignore dispose errors
  }
  cachedEmbedding = null;
}

function preprocessForSam(originalImage: HTMLImageElement): {
  pixelValues: ort.Tensor;
  scaledW: number;
  scaledH: number;
} {
  const srcW = originalImage.naturalWidth || originalImage.width;
  const srcH = originalImage.naturalHeight || originalImage.height;
  const longest = Math.max(srcW, srcH, 1);
  const scale = SAM_SIZE / longest;
  const scaledW = Math.min(SAM_SIZE, Math.max(1, Math.round(srcW * scale)));
  const scaledH = Math.min(SAM_SIZE, Math.max(1, Math.round(srcH * scale)));

  const canvas = document.createElement('canvas');
  try {
    canvas.width = SAM_SIZE;
    canvas.height = SAM_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D context for SAM preprocessing');
    }
    ctx.clearRect(0, 0, SAM_SIZE, SAM_SIZE);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(originalImage, 0, 0, scaledW, scaledH);

    const rgba = ctx.getImageData(0, 0, SAM_SIZE, SAM_SIZE).data;
    const planeSize = SAM_SIZE * SAM_SIZE;
    const chw = new Float32Array(3 * planeSize);

    for (let y = 0; y < scaledH; y++) {
      const rowOffset = y * SAM_SIZE;
      for (let x = 0; x < scaledW; x++) {
        const idx = rowOffset + x;
        const p4 = idx * 4;
        chw[idx] = (rgba[p4] / 255 - IMAGENET_MEAN[0]) / IMAGENET_STD[0];
        chw[planeSize + idx] = (rgba[p4 + 1] / 255 - IMAGENET_MEAN[1]) / IMAGENET_STD[1];
        chw[2 * planeSize + idx] =
          (rgba[p4 + 2] / 255 - IMAGENET_MEAN[2]) / IMAGENET_STD[2];
      }
    }

    return {
      pixelValues: new ort.Tensor('float32', chw, [1, 3, SAM_SIZE, SAM_SIZE]),
      scaledW,
      scaledH,
    };
  } finally {
    releaseCanvas(canvas);
  }
}

async function getOrComputeEmbedding(
  imageUrl: string,
  originalImage: HTMLImageElement,
  encoder: ort.InferenceSession,
  onStatus?: (stage: AiSelectStage) => void,
): Promise<CachedEmbedding> {
  if (cachedEmbedding && cachedEmbedding.imageUrl === imageUrl) {
    return cachedEmbedding;
  }

  onStatus?.('encoding');
  clearAiObjectEmbeddingCache();

  const { pixelValues, scaledW, scaledH } = preprocessForSam(originalImage);
  try {
    const out = await encoder.run({ pixel_values: pixelValues });
    cachedEmbedding = {
      imageUrl,
      imageEmbeddings: out.image_embeddings,
      imagePositionalEmbeddings: out.image_positional_embeddings,
      scaledW,
      scaledH,
    };
    return cachedEmbedding;
  } finally {
    pixelValues.dispose();
  }
}

function samplePromptPoints(
  points: SmartBrushPoint[],
  maxPoints = 5,
): SmartBrushPoint[] {
  if (points.length <= maxPoints) return points;
  const sampled: SmartBrushPoint[] = [];
  for (let i = 0; i < maxPoints; i++) {
    const idx = Math.round((i * (points.length - 1)) / (maxPoints - 1));
    sampled.push(points[idx]);
  }
  return sampled;
}

export interface AiObjectSelectionOptions {
  imageUrl: string;
  originalImage: HTMLImageElement;
  maskCanvas: HTMLCanvasElement;
  strokePoints: SmartBrushPoint[];
  mode: 'erase' | 'restore';
  onStatus?: (stage: AiSelectStage) => void;
}

export async function applyAiObjectSelection({
  imageUrl,
  originalImage,
  maskCanvas,
  strokePoints,
  mode,
  onStatus,
}: AiObjectSelectionOptions): Promise<void> {
  if (strokePoints.length === 0) return;

  const maskW = maskCanvas.width;
  const maskH = maskCanvas.height;
  if (maskW <= 0 || maskH <= 0) return;

  const maskCtx = maskCanvas.getContext('2d');
  if (!maskCtx) return;

  const { encoder, decoder } = await ensureSessions(onStatus);
  const emb = await getOrComputeEmbedding(imageUrl, originalImage, encoder, onStatus);

  onStatus?.('decoding');
  const sampled = samplePromptPoints(strokePoints, 5);
  const count = sampled.length;

  const coords = new Float32Array(count * 2);
  const labels = new BigInt64Array(count);
  for (let i = 0; i < count; i++) {
    coords[i * 2] = (sampled[i].x / maskW) * emb.scaledW;
    coords[i * 2 + 1] = (sampled[i].y / maskH) * emb.scaledH;
    labels[i] = 1n;
  }

  const inputPoints = new ort.Tensor('float32', coords, [1, 1, count, 2]);
  const inputLabels = new ort.Tensor('int64', labels, [1, 1, count]);

  let out: ort.InferenceSession.OnnxValueMapType | null = null;
  const tempMaskCanvas = document.createElement('canvas');

  try {
    out = await decoder.run({
      input_points: inputPoints,
      input_labels: inputLabels,
      image_embeddings: emb.imageEmbeddings,
      image_positional_embeddings: emb.imagePositionalEmbeddings,
    });

    const iouData = out.iou_scores.data as Float32Array;
    let bestIdx = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < iouData.length; i++) {
      if (iouData[i] > bestScore) {
        bestScore = iouData[i];
        bestIdx = i;
      }
    }

    const predMasks = out.pred_masks;
    const maskRes = predMasks.dims[predMasks.dims.length - 1] || 256;
    const maskPlane = maskRes * maskRes;
    const maskData = predMasks.data as Float32Array;
    const offset = bestIdx * maskPlane;

    const validW = Math.max(1, Math.round((emb.scaledW / SAM_SIZE) * maskRes));
    const validH = Math.max(1, Math.round((emb.scaledH / SAM_SIZE) * maskRes));

    tempMaskCanvas.width = validW;
    tempMaskCanvas.height = validH;
    const tCtx = tempMaskCanvas.getContext('2d');
    if (!tCtx) return;

    const imgData = tCtx.createImageData(validW, validH);
    const outBytes = imgData.data;

    for (let y = 0; y < validH; y++) {
      const srcRow = offset + y * maskRes;
      const dstRow = y * validW;
      for (let x = 0; x < validW; x++) {
        const logit = maskData[srcRow + x];
        let alpha = 0;
        if (logit >= 1.5) {
          alpha = 255;
        } else if (logit > -1.5) {
          alpha = Math.round(255 / (1 + Math.exp(-logit * 2.2)));
        }
        if (alpha > 0) {
          const p4 = (dstRow + x) * 4;
          outBytes[p4] = 255;
          outBytes[p4 + 1] = 255;
          outBytes[p4 + 2] = 255;
          outBytes[p4 + 3] = alpha;
        }
      }
    }

    tCtx.putImageData(imgData, 0, 0);

    maskCtx.save();
    maskCtx.imageSmoothingEnabled = true;
    maskCtx.imageSmoothingQuality = 'high';
    maskCtx.globalCompositeOperation =
      mode === 'erase' ? 'destination-out' : 'source-over';
    maskCtx.drawImage(tempMaskCanvas, 0, 0, maskW, maskH);
    maskCtx.restore();
  } finally {
    inputPoints.dispose();
    inputLabels.dispose();
    if (out) {
      out.iou_scores?.dispose();
      out.pred_masks?.dispose();
    }
    releaseCanvas(tempMaskCanvas);
  }
}
