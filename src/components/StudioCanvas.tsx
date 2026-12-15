import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  AlertTriangle,
  Eraser,
  Eye,
  Loader2,
  MousePointer2,
  Paintbrush,
  Redo2,
  RotateCcw,
  SplitSquareHorizontal,
  Undo2,
  Wand2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  applyAiObjectSelection,
  type AiSelectStage,
} from '../lib/aiObjectSelect';
import { isMobileDevice, loadImageElement, releaseCanvas } from '../lib/bgRemoval';
import { renderComposite } from '../lib/compositor';
import type { Translations } from '../lib/i18n';
import { applySmartBrush, type SmartBrushPoint } from '../lib/smartBrush';
import type { BrushEngine, BrushMode, ImageJob, ViewMode } from '../types/editor';

interface StudioCanvasProps {
  t: Translations;
  job: ImageJob;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  brushMode: BrushMode;
  onBrushModeChange: (mode: BrushMode) => void;
  brushSize: number;
  onBrushSizeChange: (size: number) => void;
  onMaskStrokeCommit: (previousMaskSnapshot: ImageData) => void;
  onUndo: () => void;
  onRedo: () => void;
  onResetMask: () => void;
  onRetry: () => void;
  onClearCache: () => Promise<void>;
}

export function StudioCanvas({
  t,
  job,
  viewMode,
  onViewModeChange,
  brushMode,
  onBrushModeChange,
  brushSize,
  onBrushSizeChange,
  onMaskStrokeCommit,
  onUndo,
  onRedo,
  onResetMask,
  onRetry,
  onClearCache,
}: StudioCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokeOverlayRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [originalImg, setOriginalImg] = useState<HTMLImageElement | null>(null);
  const [bgImg, setBgImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [splitPos, setSplitPos] = useState<number>(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const mobile = useMemo(() => isMobileDevice(), []);
  const [brushEngine, setBrushEngine] = useState<BrushEngine>(() =>
    isMobileDevice() ? 'smart' : 'ai',
  );
  const [smartStrength, setSmartStrength] = useState<number>(65);
  const [aiStage, setAiStage] = useState<AiSelectStage | 'idle'>('idle');
  const [aiError, setAiError] = useState<string | null>(null);

  // Brush tracking refs
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const smartPointsRef = useRef<SmartBrushPoint[]>([]);
  const preStrokeSnapshotRef = useRef<ImageData | null>(null);
  const rafRef = useRef<number | null>(null);
  const [cursorPos, setCursorPos] = useState<{
    x: number;
    y: number;
    displaySize: number;
  } | null>(null);

  // Load original image element when job changes
  useEffect(() => {
    let active = true;
    loadImageElement(job.originalUrl)
      .then((img) => {
        if (active) setOriginalImg(img);
      })
      .catch(() => {
        if (active) setOriginalImg(null);
      });
    return () => {
      active = false;
    };
  }, [job.originalUrl]);

  // Load optional custom background image
  useEffect(() => {
    const bgUrl = job.settings.background.imageUrl;
    if (!bgUrl || job.settings.background.type !== 'image') {
      setBgImg(null);
      return;
    }
    let active = true;
    loadImageElement(bgUrl)
      .then((img) => {
        if (active) setBgImg(img);
      })
      .catch(() => {
        if (active) setBgImg(null);
      });
    return () => {
      active = false;
    };
  }, [job.settings.background.imageUrl, job.settings.background.type]);

  const redrawComposite = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !originalImg || !job.maskCanvas || job.status !== 'done') return;

    const srcW = originalImg.naturalWidth || job.maskCanvas.width;
    const srcH = originalImg.naturalHeight || job.maskCanvas.height;
    const maxPreviewDim = isMobileDevice() ? 960 : 1440;
    const longest = Math.max(srcW, srcH);
    const scale = longest > maxPreviewDim && longest > 0 ? maxPreviewDim / longest : 1;

    renderComposite({
      targetCanvas: canvas,
      originalImage: originalImg,
      maskCanvas: job.maskCanvas,
      background: job.settings.background,
      bgImage: bgImg,
      shadow: job.settings.shadow,
      outputWidth: Math.max(1, Math.round(srcW * scale)),
      outputHeight: Math.max(1, Math.round(srcH * scale)),
    });
  }, [
    originalImg,
    job.maskCanvas,
    job.status,
    job.maskRevision,
    job.settings.background,
    job.settings.shadow,
    bgImg,
  ]);

  const scheduleRedraw = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      redrawComposite();
    });
  }, [redrawComposite]);

  useEffect(() => {
    redrawComposite();
  }, [redrawComposite]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      releaseCanvas(canvasRef.current);
      releaseCanvas(strokeOverlayRef.current);
    };
  }, []);

  const getMaskBrushRadius = useCallback(
    (maskCanvas: HTMLCanvasElement) => {
      const scaleFactor = Math.max(maskCanvas.width, maskCanvas.height) / 1000;
      return Math.max(3, (brushSize / 2) * Math.max(0.75, scaleFactor));
    },
    [brushSize],
  );

  const drawSmartOverlay = useCallback(
    (points: SmartBrushPoint[]) => {
      const overlay = strokeOverlayRef.current;
      const maskCanvas = job.maskCanvas;
      if (!overlay || !maskCanvas || brushMode === 'none') return;

      if (overlay.width !== maskCanvas.width || overlay.height !== maskCanvas.height) {
        overlay.width = maskCanvas.width;
        overlay.height = maskCanvas.height;
      }

      const oCtx = overlay.getContext('2d');
      if (!oCtx) return;

      oCtx.clearRect(0, 0, overlay.width, overlay.height);
      if (points.length === 0) return;

      const radius = getMaskBrushRadius(maskCanvas);
      const color =
        brushMode === 'erase' ? 'rgba(225, 29, 72, 0.45)' : 'rgba(5, 150, 105, 0.45)';

      oCtx.save();
      oCtx.lineCap = 'round';
      oCtx.lineJoin = 'round';
      oCtx.strokeStyle = color;
      oCtx.fillStyle = color;
      oCtx.lineWidth = radius * 2;

      if (points.length === 1) {
        oCtx.beginPath();
        oCtx.arc(points[0].x, points[0].y, radius, 0, Math.PI * 2);
        oCtx.fill();
      } else {
        oCtx.beginPath();
        oCtx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
          oCtx.lineTo(points[i].x, points[i].y);
        }
        oCtx.stroke();
      }
      oCtx.restore();
    },
    [job.maskCanvas, brushMode, getMaskBrushRadius],
  );

  const clearSmartOverlay = useCallback(() => {
    const overlay = strokeOverlayRef.current;
    if (!overlay || overlay.width === 0 || overlay.height === 0) return;
    const oCtx = overlay.getContext('2d');
    oCtx?.clearRect(0, 0, overlay.width, overlay.height);
  }, []);

  const paintBrushSegment = useCallback(
    (from: { x: number; y: number }, to: { x: number; y: number }) => {
      const maskCanvas = job.maskCanvas;
      if (!maskCanvas || brushMode === 'none') return;
      const ctx = maskCanvas.getContext('2d');
      if (!ctx) return;

      const scaleFactor = Math.max(maskCanvas.width, maskCanvas.height) / 1000;
      const radius = Math.max(3, (brushSize / 2) * Math.max(0.75, scaleFactor));

      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.hypot(dx, dy);
      const step = Math.max(1, radius * 0.25);
      const steps = Math.max(1, Math.ceil(dist / step));

      ctx.save();
      ctx.globalCompositeOperation =
        brushMode === 'erase' ? 'destination-out' : 'source-over';

      for (let i = 0; i <= steps; i++) {
        const px = from.x + (dx * i) / steps;
        const py = from.y + (dy * i) / steps;
        const grad = ctx.createRadialGradient(px, py, radius * 0.35, px, py, radius);
        if (brushMode === 'erase') {
          grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Throttled visual redraw for smooth mobile brush performance
      scheduleRedraw();
    },
    [job.maskCanvas, brushMode, brushSize, scheduleRedraw],
  );

  const getCanvasPoint = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const maskCanvas = job.maskCanvas;
    if (!canvas || !maskCanvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    const x = ((e.clientX - rect.left) / rect.width) * maskCanvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * maskCanvas.height;

    const scaleFactor = Math.max(maskCanvas.width, maskCanvas.height) / 1000;
    const maskRadius = Math.max(3, (brushSize / 2) * Math.max(0.75, scaleFactor));
    const displaySize = (maskRadius * 2 * rect.width) / maskCanvas.width;

    return {
      canvasPt: { x, y },
      localPt: { x: e.clientX - rect.left, y: e.clientY - rect.top },
      displaySize,
    };
  };

  const handleCanvasPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (
      brushMode === 'none' ||
      job.status !== 'done' ||
      !job.maskCanvas ||
      viewMode === 'original' ||
      aiStage !== 'idle'
    ) {
      return;
    }
    const info = getCanvasPoint(e);
    if (!info) return;

    setAiError(null);
    const maskCtx = job.maskCanvas.getContext('2d');
    if (maskCtx) {
      preStrokeSnapshotRef.current = maskCtx.getImageData(
        0,
        0,
        job.maskCanvas.width,
        job.maskCanvas.height,
      );
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    lastPointRef.current = info.canvasPt;

    if (brushEngine === 'ai' || brushEngine === 'smart') {
      smartPointsRef.current = [info.canvasPt];
      drawSmartOverlay(smartPointsRef.current);
    } else {
      paintBrushSegment(info.canvasPt, info.canvasPt);
    }
  };

  const handleCanvasPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (brushMode === 'none' || job.status !== 'done' || viewMode === 'original') {
      setCursorPos(null);
      return;
    }
    const info = getCanvasPoint(e);
    if (!info) return;

    setCursorPos({
      x: info.localPt.x,
      y: info.localPt.y,
      displaySize: brushEngine === 'ai' ? 20 : info.displaySize,
    });

    if (isDrawingRef.current && lastPointRef.current) {
      if (brushEngine === 'ai' || brushEngine === 'smart') {
        const prev = lastPointRef.current;
        if (Math.hypot(info.canvasPt.x - prev.x, info.canvasPt.y - prev.y) >= 2) {
          smartPointsRef.current.push(info.canvasPt);
          lastPointRef.current = info.canvasPt;
          drawSmartOverlay(smartPointsRef.current);
        }
      } else {
        paintBrushSegment(lastPointRef.current, info.canvasPt);
        lastPointRef.current = info.canvasPt;
      }
    }
  };

  const finishStroke = async () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;

    const snapshot = preStrokeSnapshotRef.current;
    preStrokeSnapshotRef.current = null;

    if (brushEngine === 'ai' && !mobile) {
      const points = smartPointsRef.current;
      smartPointsRef.current = [];
      clearSmartOverlay();

      if (points.length > 0 && originalImg && job.maskCanvas && brushMode !== 'none') {
        setAiStage('loading_model');
        try {
          await applyAiObjectSelection({
            imageUrl: job.originalUrl,
            originalImage: originalImg,
            maskCanvas: job.maskCanvas,
            strokePoints: points,
            mode: brushMode,
            onStatus: (stage) => setAiStage(stage),
          });
          redrawComposite();
          if (snapshot) onMaskStrokeCommit(snapshot);
        } catch (err) {
          console.error('AI object selection failed:', err);
          setAiError(t.aiSelectError);
        } finally {
          setAiStage('idle');
        }
      }
      return;
    }

    if (brushEngine === 'smart' || (brushEngine === 'ai' && mobile)) {
      const points = smartPointsRef.current;
      smartPointsRef.current = [];
      clearSmartOverlay();

      if (points.length > 0 && originalImg && job.maskCanvas && brushMode !== 'none') {
        applySmartBrush({
          originalImage: originalImg,
          maskCanvas: job.maskCanvas,
          strokePoints: points,
          brushRadius: getMaskBrushRadius(job.maskCanvas),
          mode: brushMode,
          strength: smartStrength / 100,
        });
        redrawComposite();
      }
    }

    if (snapshot) {
      onMaskStrokeCommit(snapshot);
    }
  };

  // Split compare pointer handling
  const updateSplitFromClientX = (clientX: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    setSplitPos(pct);
  };

  const isProcessing = job.status === 'queued' || job.status === 'processing';
  const stageLabel =
    job.stage === 'queued'
      ? t.stageQueued
      : job.stage === 'downloading_model'
        ? t.stageDownloading
        : t.stageProcessing;

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-neutral-50/70 px-3 py-2 sm:px-4">
        {/* View Modes */}
        <div className="flex items-center rounded-lg border border-neutral-200 bg-white p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => onViewModeChange('result')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
              viewMode === 'result'
                ? 'bg-neutral-950 text-white'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{t.viewResult}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onViewModeChange('split');
              onBrushModeChange('none');
            }}
            disabled={job.status !== 'done'}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors cursor-pointer disabled:opacity-40 ${
              viewMode === 'split'
                ? 'bg-neutral-950 text-white'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            <SplitSquareHorizontal className="h-3.5 w-3.5" />
            <span>{t.viewSplit}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onViewModeChange('original');
              onBrushModeChange('none');
            }}
            className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
              viewMode === 'original'
                ? 'bg-neutral-950 text-white'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            {t.viewOriginal}
          </button>
        </div>

        {/* Refine Brush Tools */}
        {job.status === 'done' && viewMode !== 'original' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center rounded-lg border border-neutral-200 bg-white p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => onBrushModeChange('none')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 cursor-pointer ${
                  brushMode === 'none'
                    ? 'bg-neutral-950 text-white'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
                title={t.brushOff}
              >
                <MousePointer2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onViewModeChange('result');
                  onBrushModeChange(brushMode === 'erase' ? 'none' : 'erase');
                }}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer ${
                  brushMode === 'erase'
                    ? 'bg-rose-600 text-white'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                <Eraser className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{t.brushErase}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onViewModeChange('result');
                  onBrushModeChange(brushMode === 'restore' ? 'none' : 'restore');
                }}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer ${
                  brushMode === 'restore'
                    ? 'bg-emerald-600 text-white'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                <Paintbrush className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{t.brushRestore}</span>
              </button>
            </div>

            {brushMode !== 'none' && (
              <>
                <div className="flex items-center rounded-lg border border-neutral-200 bg-white p-0.5 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      if (mobile) {
                        setAiError(t.aiSelectMobileNotice);
                        return;
                      }
                      setAiError(null);
                      setBrushEngine('ai');
                    }}
                    title={mobile ? t.aiSelectMobileNotice : t.brushAi}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors cursor-pointer ${
                      mobile
                        ? 'text-neutral-400'
                        : brushEngine === 'ai'
                          ? 'bg-neutral-950 text-white'
                          : 'text-neutral-600 hover:text-neutral-950'
                    }`}
                  >
                    <Wand2 className="h-3 w-3" />
                    <span>{t.brushAi}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBrushEngine('smart')}
                    className={`rounded-md px-2 py-1 transition-colors cursor-pointer ${
                      brushEngine === 'smart'
                        ? 'bg-neutral-950 text-white'
                        : 'text-neutral-600 hover:text-neutral-950'
                    }`}
                  >
                    {t.brushSmart}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBrushEngine('manual')}
                    className={`rounded-md px-2 py-1 transition-colors cursor-pointer ${
                      brushEngine === 'manual'
                        ? 'bg-neutral-950 text-white'
                        : 'text-neutral-600 hover:text-neutral-950'
                    }`}
                  >
                    {t.brushManual}
                  </button>
                </div>

                {brushEngine !== 'ai' && (
                  <div className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs">
                    <span className="text-neutral-500 font-medium">{t.brushSize}</span>
                    <input
                      type="range"
                      min={8}
                      max={140}
                      value={brushSize}
                      onChange={(e) => onBrushSizeChange(Number(e.target.value))}
                      className="w-16 sm:w-20 accent-neutral-950 cursor-pointer"
                    />
                    <span className="w-6 text-right font-mono text-neutral-700">{brushSize}</span>
                  </div>
                )}

                {brushEngine === 'smart' && (
                  <div className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs">
                    <span className="text-neutral-500 font-medium">{t.brushStrength}</span>
                    <input
                      type="range"
                      min={25}
                      max={100}
                      value={smartStrength}
                      onChange={(e) => setSmartStrength(Number(e.target.value))}
                      className="w-14 sm:w-16 accent-neutral-950 cursor-pointer"
                    />
                  </div>
                )}
              </>
            )}

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onUndo}
                disabled={job.history.undoStack.length === 0}
                title={t.undo}
                className="rounded-lg border border-neutral-200 bg-white p-1.5 text-neutral-700 hover:bg-neutral-50 disabled:opacity-35 cursor-pointer"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={job.history.redoStack.length === 0}
                title={t.redo}
                className="rounded-lg border border-neutral-200 bg-white p-1.5 text-neutral-700 hover:bg-neutral-50 disabled:opacity-35 cursor-pointer"
              >
                <Redo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onResetMask}
                disabled={job.history.undoStack.length === 0}
                title={t.resetMask}
                className="rounded-lg border border-neutral-200 bg-white p-1.5 text-neutral-700 hover:bg-neutral-50 disabled:opacity-35 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Zoom Controls */}
        <div className="flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-1.5 py-0.5 text-xs font-medium text-neutral-700">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            className="rounded-md p-1 hover:bg-neutral-100 cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="min-w-[3.2rem] rounded-md px-1.5 py-0.5 text-center hover:bg-neutral-100 cursor-pointer"
          >
            {zoom === 1 ? t.zoomFit : `${Math.round(zoom * 100)}%`}
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
            className="rounded-md p-1 hover:bg-neutral-100 cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Viewport */}
      <div className="relative flex flex-1 items-center justify-center overflow-auto bg-neutral-100/70 p-4 sm:p-6 min-h-[380px] lg:min-h-[540px]">
        {aiStage !== 'idle' && (
          <div className="pointer-events-none absolute top-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-neutral-950/90 px-3.5 py-1.5 text-xs font-medium text-white shadow-md backdrop-blur-xs">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>
              {aiStage === 'loading_model'
                ? t.aiSelectLoadingModel
                : aiStage === 'encoding'
                  ? t.aiSelectEncoding
                  : t.aiSelectDecoding}
            </span>
          </div>
        )}

        {aiError && aiStage === 'idle' && (
          <div className="absolute top-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-medium text-rose-700 shadow-sm">
            <span>{aiError}</span>
            <button
              type="button"
              onClick={() => setAiError(null)}
              className="text-rose-400 hover:text-rose-700 cursor-pointer"
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        )}

        <div
          ref={stageRef}
          className="relative inline-flex items-center justify-center overflow-hidden rounded-xl ring-1 ring-neutral-200 bg-checkerboard select-none"
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isDrawingRef.current ? 'none' : 'transform 150ms ease-out',
          }}
        >
          {/* Base Image / Canvas */}
          {viewMode === 'original' || isProcessing || job.status === 'error' ? (
            <img
              src={job.originalUrl}
              alt={job.name}
              className="block max-h-[62vh] max-w-full object-contain"
              draggable={false}
            />
          ) : (
            <>
              <canvas
                ref={canvasRef}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                onPointerLeave={() => {
                  setCursorPos(null);
                  finishStroke();
                }}
                className={`block max-h-[62vh] max-w-full object-contain touch-none ${
                  brushMode !== 'none' ? 'cursor-none' : 'cursor-default'
                }`}
              />
              {brushMode === 'restore' && viewMode === 'result' && job.status === 'done' && (
                <img
                  src={job.originalUrl}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-25"
                  draggable={false}
                />
              )}
              <canvas
                ref={strokeOverlayRef}
                className="pointer-events-none absolute inset-0 h-full w-full"
              />
            </>
          )}

          {/* Custom Brush Ring */}
          {brushMode !== 'none' && cursorPos && job.status === 'done' && viewMode === 'result' && (
            <div
              className={`pointer-events-none absolute rounded-full border-2 shadow-sm ${
                brushMode === 'erase'
                  ? 'border-rose-500 bg-rose-500/15'
                  : 'border-emerald-500 bg-emerald-500/15'
              }`}
              style={{
                width: cursorPos.displaySize,
                height: cursorPos.displaySize,
                left: cursorPos.x - cursorPos.displaySize / 2,
                top: cursorPos.y - cursorPos.displaySize / 2,
              }}
            />
          )}

          {/* Split Compare Overlay */}
          {viewMode === 'split' && job.status === 'done' && (
            <>
              <div
                className="pointer-events-none absolute inset-0"
                style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
              >
                <img
                  src={job.originalUrl}
                  alt={job.name}
                  className="h-full w-full object-contain"
                  draggable={false}
                />
                <span className="absolute left-3 top-3 rounded-full bg-neutral-950/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                  {t.splitOriginalLabel}
                </span>
              </div>

              <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-neutral-900 shadow-xs backdrop-blur-xs">
                {t.splitResultLabel}
              </span>

              {/* Split Handle */}
              <div
                role="slider"
                aria-label="Compare split"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(splitPos)}
                tabIndex={0}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setIsDraggingSplit(true);
                  updateSplitFromClientX(e.clientX);
                }}
                onPointerMove={(e) => {
                  if (isDraggingSplit) updateSplitFromClientX(e.clientX);
                }}
                onPointerUp={() => setIsDraggingSplit(false)}
                onPointerCancel={() => setIsDraggingSplit(false)}
                className="absolute inset-y-0 z-10 w-6 -translate-x-1/2 cursor-ew-resize touch-none flex items-center justify-center"
                style={{ left: `${splitPos}%` }}
              >
                <div className="h-full w-0.5 bg-white shadow-[0_0_6px_rgba(0,0,0,0.4)]" />
                <div className="absolute flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-neutral-950 text-white shadow-md">
                  <SplitSquareHorizontal className="h-4 w-4" />
                </div>
              </div>
            </>
          )}

          {/* Processing Overlay */}
          {isProcessing && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-950/50 p-6 text-center text-white backdrop-blur-[2px]">
              <div className="relative z-10 flex max-w-xs flex-col items-center rounded-2xl bg-neutral-950/90 p-5 shadow-xl ring-1 ring-white/15">
                <Loader2 className="h-6 w-6 animate-spin text-white" />
                <p className="mt-3 text-sm font-medium">{stageLabel}</p>
                <div className="mt-3 h-1.5 w-52 overflow-hidden rounded-full bg-neutral-800">
                  <div
                    className="h-full rounded-full bg-white transition-all duration-200"
                    style={{ width: `${Math.max(8, job.progress)}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs font-mono text-neutral-400">{job.progress}%</p>
                {job.stage === 'downloading_model' && (
                  <p className="mt-2 text-[11px] leading-snug text-neutral-400">
                    {t.stageFirstRunNote}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Error Overlay */}
          {job.status === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-950/60 p-6 text-center text-white backdrop-blur-xs">
              <div className="max-w-sm rounded-2xl bg-neutral-950 p-5 shadow-xl ring-1 ring-white/15">
                <AlertTriangle className="mx-auto h-7 w-7 text-rose-400" />
                <p className="mt-2 text-sm font-semibold">{t.errorTitle}</p>
                <p className="mt-1 text-xs text-neutral-400 break-words">{job.error}</p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={onRetry}
                    className="rounded-lg bg-white px-4 py-2 text-xs font-medium text-neutral-950 hover:bg-neutral-200 cursor-pointer"
                  >
                    {t.retryButton}
                  </button>
                  <button
                    type="button"
                    disabled={clearingCache}
                    onClick={async () => {
                      setClearingCache(true);
                      await onClearCache();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-3.5 py-2 text-xs font-medium text-neutral-200 hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
                  >
                    <RotateCcw className={`h-3.5 w-3.5 ${clearingCache ? 'animate-spin' : ''}`} />
                    <span>{clearingCache ? t.cacheClearing : t.cacheClearButton}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
