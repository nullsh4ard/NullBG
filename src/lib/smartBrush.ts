import { releaseCanvas } from './bgRemoval';

export interface SmartBrushPoint {
  x: number;
  y: number;
}

export interface SmartBrushOptions {
  originalImage: HTMLImageElement;
  maskCanvas: HTMLCanvasElement;
  strokePoints: SmartBrushPoint[];
  brushRadius: number;
  mode: 'erase' | 'restore';
  strength?: number;
}

interface RgbPrototype {
  r: number;
  g: number;
  b: number;
}

function weightedColorDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number,
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  // Perceptual RGB weights (~Rec.601 approximation)
  return Math.sqrt(0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db);
}

function buildSeedPrototypes(
  rgbData: Uint8ClampedArray,
  seedIndices: Int32Array,
  seedCount: number,
): RgbPrototype[] {
  const maxSamples = 600;
  const step = Math.max(1, Math.floor(seedCount / maxSamples));
  const samples: RgbPrototype[] = [];

  for (let i = 0; i < seedCount; i += step) {
    const idx4 = seedIndices[i] * 4;
    samples.push({
      r: rgbData[idx4],
      g: rgbData[idx4 + 1],
      b: rgbData[idx4 + 2],
    });
  }

  if (samples.length === 0) return [];

  const k = Math.min(6, samples.length);
  // Deterministic farthest-point initialization
  const centers: RgbPrototype[] = [{ ...samples[0] }];
  const minDist = new Float32Array(samples.length).fill(Infinity);

  for (let c = 1; c < k; c++) {
    const prev = centers[c - 1];
    let bestIdx = 0;
    let bestD = -1;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      const d = weightedColorDist(s.r, s.g, s.b, prev.r, prev.g, prev.b);
      if (d < minDist[i]) minDist[i] = d;
      if (minDist[i] > bestD) {
        bestD = minDist[i];
        bestIdx = i;
      }
    }
    centers.push({ ...samples[bestIdx] });
  }

  // 3 fast k-means refinement passes
  const assignments = new Uint8Array(samples.length);
  const sumR = new Float64Array(k);
  const sumG = new Float64Array(k);
  const sumB = new Float64Array(k);
  const counts = new Int32Array(k);

  for (let iter = 0; iter < 3; iter++) {
    sumR.fill(0);
    sumG.fill(0);
    sumB.fill(0);
    counts.fill(0);

    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      let bestC = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const d = weightedColorDist(s.r, s.g, s.b, centers[c].r, centers[c].g, centers[c].b);
        if (d < bestD) {
          bestD = d;
          bestC = c;
        }
      }
      assignments[i] = bestC;
      sumR[bestC] += s.r;
      sumG[bestC] += s.g;
      sumB[bestC] += s.b;
      counts[bestC]++;
    }

    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        centers[c].r = sumR[c] / counts[c];
        centers[c].g = sumG[c] / counts[c];
        centers[c].b = sumB[c] / counts[c];
      }
    }
  }

  return centers;
}

function minSeedColorDist(
  r: number,
  g: number,
  b: number,
  centers: RgbPrototype[],
): number {
  let best = Infinity;
  for (let i = 0; i < centers.length; i++) {
    const c = centers[i];
    const d = weightedColorDist(r, g, b, c.r, c.g, c.b);
    if (d < best) best = d;
  }
  return best;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Edge-aware geodesic region grow ("Smart Keep / Smart Remove"):
 * expands from the user's rough stroke along matching colors and snaps to natural
 * object edges using a linear-time bucketed Dial's algorithm (~20-40 ms on <= 512px grid).
 */
export function applySmartBrush({
  originalImage,
  maskCanvas,
  strokePoints,
  brushRadius,
  mode,
  strength = 0.65,
}: SmartBrushOptions): void {
  if (strokePoints.length === 0) return;

  const maskW = maskCanvas.width;
  const maskH = maskCanvas.height;
  if (maskW <= 0 || maskH <= 0) return;

  const maskCtx = maskCanvas.getContext('2d');
  if (!maskCtx) return;

  // Solve on a <= 512px grid for sub-40ms responsiveness on mobile and desktop
  const maxSolverDim = 512;
  const longest = Math.max(maskW, maskH);
  const scale = longest > maxSolverDim ? maxSolverDim / longest : 1;
  const sw = Math.max(1, Math.round(maskW * scale));
  const sh = Math.max(1, Math.round(maskH * scale));
  const totalPixels = sw * sh;

  const imgCanvas = document.createElement('canvas');
  const mskCanvas = document.createElement('canvas');
  const seedCanvas = document.createElement('canvas');
  const outCanvas = document.createElement('canvas');

  try {
    // 1. Rasterize downscaled original image, current mask, and user stroke seeds
    imgCanvas.width = sw;
    imgCanvas.height = sh;
    const iCtx = imgCanvas.getContext('2d');
    if (!iCtx) return;
    iCtx.drawImage(originalImage, 0, 0, sw, sh);
    const rgbData = iCtx.getImageData(0, 0, sw, sh).data;

    mskCanvas.width = sw;
    mskCanvas.height = sh;
    const mCtx = mskCanvas.getContext('2d');
    if (!mCtx) return;
    mCtx.drawImage(maskCanvas, 0, 0, sw, sh);
    const maskData = mCtx.getImageData(0, 0, sw, sh).data;

    seedCanvas.width = sw;
    seedCanvas.height = sh;
    const sCtx = seedCanvas.getContext('2d');
    if (!sCtx) return;

    const solverRadius = Math.max(2, brushRadius * scale);
    sCtx.lineCap = 'round';
    sCtx.lineJoin = 'round';
    sCtx.strokeStyle = '#FFFFFF';
    sCtx.fillStyle = '#FFFFFF';
    sCtx.lineWidth = solverRadius * 2;

    if (strokePoints.length === 1) {
      sCtx.beginPath();
      sCtx.arc(
        strokePoints[0].x * scale,
        strokePoints[0].y * scale,
        solverRadius,
        0,
        Math.PI * 2,
      );
      sCtx.fill();
    } else {
      sCtx.beginPath();
      sCtx.moveTo(strokePoints[0].x * scale, strokePoints[0].y * scale);
      for (let i = 1; i < strokePoints.length; i++) {
        sCtx.lineTo(strokePoints[i].x * scale, strokePoints[i].y * scale);
      }
      sCtx.stroke();
    }

    const seedData = sCtx.getImageData(0, 0, sw, sh).data;

    const seedMask = new Uint8Array(totalPixels);
    const seedIndicesRaw = new Int32Array(totalPixels);
    let seedCount = 0;

    for (let i = 0; i < totalPixels; i++) {
      if (seedData[i * 4 + 3] > 64) {
        seedMask[i] = 1;
        seedIndicesRaw[seedCount++] = i;
      }
    }

    if (seedCount === 0) return;

    // 2. Build K <= 6 color prototypes from the stroke region
    const centers = buildSeedPrototypes(rgbData, seedIndicesRaw, seedCount);
    if (centers.length === 0) return;

    // 3. Bucketed Dial's Geodesic Region Grow
    const clampedStrength = Math.min(1, Math.max(0.2, strength));
    const maxCost = Math.round(45 + clampedStrength * 195);
    const maxBucket = maxCost;
    const dist = new Int32Array(totalPixels).fill(maxBucket + 1);

    // Linked-list buckets in flat Int32Arrays (zero GC churn)
    const bucketHead = new Int32Array(maxBucket + 1).fill(-1);
    const nextNode = new Int32Array(totalPixels).fill(-1);
    const closed = new Uint8Array(totalPixels);

    for (let i = 0; i < seedCount; i++) {
      const p = seedIndicesRaw[i];
      dist[p] = 0;
      nextNode[p] = bucketHead[0];
      bucketHead[0] = p;
    }

    const dx = [-1, 1, 0, 0];
    const dy = [0, 0, -1, 1];

    for (let b = 0; b <= maxBucket; b++) {
      while (bucketHead[b] !== -1) {
        const p = bucketHead[b];
        bucketHead[b] = nextNode[p];

        if (closed[p] || dist[p] < b) continue;
        closed[p] = 1;

        const px = p % sw;
        const py = (p - px) / sw;
        const p4 = p * 4;
        const pr = rgbData[p4];
        const pg = rgbData[p4 + 1];
        const pb = rgbData[p4 + 2];

        for (let dir = 0; dir < 4; dir++) {
          const nx = px + dx[dir];
          const ny = py + dy[dir];
          if (nx < 0 || nx >= sw || ny < 0 || ny >= sh) continue;

          const q = ny * sw + nx;
          if (closed[q]) continue;

          const q4 = q * 4;
          const qAlpha = maskData[q4 + 3];
          // Only expand into relevant region unless pixel is inside the direct stroke
          if (!seedMask[q]) {
            if (mode === 'erase' && qAlpha <= 8) continue;
            if (mode === 'restore' && qAlpha >= 245) continue;
          }

          const qr = rgbData[q4];
          const qg = rgbData[q4 + 1];
          const qb = rgbData[q4 + 2];

          const edgeDiff = weightedColorDist(pr, pg, pb, qr, qg, qb);
          const seedDiff = minSeedColorDist(qr, qg, qb, centers);
          const stepCost = Math.max(
            1,
            Math.round(1 + edgeDiff * edgeDiff * 0.045 + seedDiff * 0.32),
          );

          const nd = b + stepCost;
          if (nd <= maxBucket && nd < dist[q]) {
            dist[q] = nd;
            nextNode[q] = bucketHead[nd];
            bucketHead[nd] = q;
          }
        }
      }
    }

    // 4. Convert geodesic distance to smooth selection mask + 3x3 color-guided smoothing
    const rawSel = new Float32Array(totalPixels);
    const softStart = maxCost * 0.78;

    for (let i = 0; i < totalPixels; i++) {
      if (seedMask[i]) {
        rawSel[i] = 1;
      } else if (dist[i] <= maxCost) {
        rawSel[i] = 1 - smoothstep(softStart, maxCost, dist[i]);
      }
    }

    const smoothedSel = new Float32Array(totalPixels);
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const p = y * sw + x;
        if (seedMask[p]) {
          smoothedSel[p] = 1;
          continue;
        }
        const centerVal = rawSel[p];
        if (centerVal === 0 && rawSel[Math.max(0, p - 1)] === 0 && rawSel[Math.min(totalPixels - 1, p + 1)] === 0) {
          smoothedSel[p] = 0;
          continue;
        }
        const p4 = p * 4;
        const pr = rgbData[p4];
        const pg = rgbData[p4 + 1];
        const pb = rgbData[p4 + 2];

        let wSum = 0;
        let vSum = 0;
        for (let oy = -1; oy <= 1; oy++) {
          const ny = y + oy;
          if (ny < 0 || ny >= sh) continue;
          for (let ox = -1; ox <= 1; ox++) {
            const nx = x + ox;
            if (nx < 0 || nx >= sw) continue;
            const q = ny * sw + nx;
            const q4 = q * 4;
            const cd = weightedColorDist(pr, pg, pb, rgbData[q4], rgbData[q4 + 1], rgbData[q4 + 2]);
            const w = Math.exp(-(cd * cd) / 450);
            wSum += w;
            vSum += w * rawSel[q];
          }
        }
        smoothedSel[p] = wSum > 0 ? vSum / wSum : centerVal;
      }
    }

    // 5. Render selection to outCanvas and composite onto full maskCanvas
    outCanvas.width = sw;
    outCanvas.height = sh;
    const oCtx = outCanvas.getContext('2d');
    if (!oCtx) return;

    const outImg = oCtx.createImageData(sw, sh);
    const oData = outImg.data;
    for (let i = 0; i < totalPixels; i++) {
      const a = Math.round(Math.min(1, Math.max(0, smoothedSel[i])) * 255);
      if (a > 0) {
        const i4 = i * 4;
        oData[i4] = 255;
        oData[i4 + 1] = 255;
        oData[i4 + 2] = 255;
        oData[i4 + 3] = a;
      }
    }
    oCtx.putImageData(outImg, 0, 0);

    maskCtx.save();
    maskCtx.imageSmoothingEnabled = true;
    maskCtx.imageSmoothingQuality = 'high';
    maskCtx.globalCompositeOperation =
      mode === 'erase' ? 'destination-out' : 'source-over';
    maskCtx.drawImage(outCanvas, 0, 0, maskW, maskH);
    maskCtx.restore();
  } finally {
    releaseCanvas(imgCanvas);
    releaseCanvas(mskCanvas);
    releaseCanvas(seedCanvas);
    releaseCanvas(outCanvas);
  }
}
