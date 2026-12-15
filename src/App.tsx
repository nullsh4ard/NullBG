import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { BatchStrip } from './components/BatchStrip';
import { Footer } from './components/Footer';
import { HeroDropzone } from './components/HeroDropzone';
import { InspectorPanel } from './components/InspectorPanel';
import { Navbar } from './components/Navbar';
import { StudioCanvas } from './components/StudioCanvas';
import { clearAiObjectEmbeddingCache } from './lib/aiObjectSelect';
import {
  extractAlphaMask,
  isMobileDevice,
  loadImageElement,
  normalizeImageForWorkingResolution,
  releaseCanvas,
  runBackgroundRemoval,
} from './lib/bgRemoval';
import {
  exportCompositeBlob,
  getExtensionForFormat,
  releaseScratchCanvas,
  stripFileExtension,
} from './lib/compositor';
import { clearAppCacheAndReload, stripFreshParamFromUrl } from './lib/cacheReset';
import { detectDefaultLanguage, TRANSLATIONS } from './lib/i18n';
import type { SampleImage } from './lib/samples';
import type {
  BrushMode,
  ImageJob,
  JobSettings,
  Language,
  ModelPreset,
  ViewMode,
} from './types/editor';

function createDefaultSettings(): JobSettings {
  return {
    background: {
      type: 'transparent',
      color: '#FFFFFF',
      gradientId: 'ocean',
      blurAmount: 14,
      imageUrl: null,
    },
    shadow: {
      enabled: false,
      blur: 24,
      offsetX: 0,
      offsetY: 12,
      opacity: 0.35,
    },
    autoCrop: false,
    exportFormat: 'image/png',
    exportQuality: 0.92,
  };
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function App() {
  const [lang, setLang] = useState<Language>(detectDefaultLanguage);
  const [model, setModel] = useState<ModelPreset>('isnet_quint8');
  const [jobs, setJobs] = useState<ImageJob[]>([]);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('result');
  const [brushMode, setBrushMode] = useState<BrushMode>('none');
  const [brushSize, setBrushSize] = useState<number>(42);
  const [zipping, setZipping] = useState<boolean>(false);

  const processingLockRef = useRef<boolean>(false);
  const jobsRef = useRef<ImageJob[]>(jobs);
  jobsRef.current = jobs;

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    stripFreshParamFromUrl();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.pageTitle;
  }, [lang, t.pageTitle]);

  const activeJob = useMemo(
    () => jobs.find((j) => j.id === activeJobId) ?? jobs[0] ?? null,
    [jobs, activeJobId],
  );

  const enqueueImageBlob = useCallback(
    async (blob: Blob, name: string) => {
      const { blob: workingBlob, width, height } =
        await normalizeImageForWorkingResolution(blob);
      const originalUrl = URL.createObjectURL(workingBlob);
      const id = crypto.randomUUID();
      const newJob: ImageJob = {
        id,
        name,
        originalUrl,
        originalWidth: width,
        originalHeight: height,
        status: 'queued',
        stage: 'queued',
        progress: 0,
        error: null,
        modelUsed: model,
        cutoutUrl: null,
        maskCanvas: null,
        maskRevision: 0,
        history: {
          undoStack: [],
          redoStack: [],
          initialSnapshot: null,
        },
        settings: createDefaultSettings(),
      };
      setJobs((prev) => [...prev, newJob]);
      setActiveJobId((prevId) => prevId ?? id);
      setViewMode('result');
      setBrushMode('none');
    },
    [model],
  );

  const handleFilesSelected = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
      for (const file of files) {
        try {
          await enqueueImageBlob(file, file.name);
        } catch (err) {
          console.error('Failed to load file:', file.name, err);
        }
      }
    },
    [enqueueImageBlob],
  );

  const handleSampleSelected = useCallback(
    async (sample: SampleImage) => {
      try {
        const res = await fetch(sample.url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        await enqueueImageBlob(blob, sample.fileName);
      } catch (err) {
        console.error('Failed to load sample:', err);
      }
    },
    [enqueueImageBlob],
  );

  const handleUrlLoad = useCallback(
    async (url: string) => {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new Error('Only HTTP/HTTPS image URLs are supported');
      }
      const res = await fetch(parsed.toString());
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      if (!blob.type.startsWith('image/')) {
        throw new Error('URL did not return an image');
      }
      const parsedName =
        parsed.pathname.split('/').pop()?.trim() || 'remote-image.png';
      await enqueueImageBlob(blob, parsedName);
    },
    [enqueueImageBlob],
  );

  // Global clipboard paste handler (Ctrl+V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) imageFiles.push(file);
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        void handleFilesSelected(imageFiles);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFilesSelected]);

  // Sequential AI background removal queue processor
  useEffect(() => {
    if (processingLockRef.current) return;
    const nextJob = jobs.find((j) => j.status === 'queued');
    if (!nextJob) return;

    processingLockRef.current = true;
    const jobId = nextJob.id;
    const jobModel = nextJob.modelUsed;
    const jobUrl = nextJob.originalUrl;

    setJobs((prev) =>
      prev.map((j) =>
        j.id === jobId ? { ...j, status: 'processing', stage: 'processing', progress: 0 } : j,
      ),
    );

    (async () => {
      try {
        const { cutoutBlob, maskWidth, maskHeight } = await runBackgroundRemoval(jobUrl, {
          model: jobModel,
          onProgress: ({ stage, progress }) => {
            setJobs((prev) =>
              prev.map((j) => (j.id === jobId ? { ...j, stage, progress } : j)),
            );
          },
        });

        const { maskCanvas, cutoutUrl } = await extractAlphaMask(
          cutoutBlob,
          maskWidth,
          maskHeight,
        );
        const maskCtx = maskCanvas.getContext('2d');
        const initialSnapshot = maskCtx
          ? maskCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height)
          : null;

        // Verify job was not removed while processing
        const stillExists = jobsRef.current.some((j) => j.id === jobId);
        if (!stillExists) {
          releaseCanvas(maskCanvas);
          URL.revokeObjectURL(cutoutUrl);
          return;
        }

        setJobs((prev) =>
          prev.map((j) => {
            if (j.id !== jobId) return j;
            if (j.cutoutUrl) URL.revokeObjectURL(j.cutoutUrl);
            if (j.maskCanvas && j.maskCanvas !== maskCanvas) {
              releaseCanvas(j.maskCanvas);
            }
            return {
              ...j,
              status: 'done',
              stage: 'done',
              progress: 100,
              error: null,
              cutoutUrl,
              maskCanvas,
              maskRevision: j.maskRevision + 1,
              history: {
                undoStack: [],
                redoStack: [],
                initialSnapshot,
              },
            };
          }),
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setJobs((prev) =>
          prev.map((j) =>
            j.id === jobId ? { ...j, status: 'error', error: message } : j,
          ),
        );
      } finally {
        // Yield briefly so mobile browsers can reclaim temporary WASM/canvas memory between jobs
        await new Promise((r) => setTimeout(r, 50));
        processingLockRef.current = false;
        setJobs((prev) => [...prev]);
      }
    })();
  }, [jobs]);

  const updateActiveJob = useCallback(
    (updater: (job: ImageJob) => ImageJob) => {
      if (!activeJob) return;
      const targetId = activeJob.id;
      setJobs((prev) => prev.map((j) => (j.id === targetId ? updater(j) : j)));
    },
    [activeJob],
  );

  const handleUpdateSettings = useCallback(
    (updater: (prev: JobSettings) => JobSettings) => {
      updateActiveJob((job) => ({
        ...job,
        settings: updater(job.settings),
      }));
    },
    [updateActiveJob],
  );

  const handleMaskStrokeCommit = useCallback(
    (previousSnapshot: ImageData) => {
      const maxHistory = isMobileDevice() ? 6 : 15;
      updateActiveJob((job) => ({
        ...job,
        maskRevision: job.maskRevision + 1,
        history: {
          ...job.history,
          undoStack: [...job.history.undoStack.slice(-(maxHistory - 1)), previousSnapshot],
          redoStack: [],
        },
      }));
    },
    [updateActiveJob],
  );

  const handleUndo = useCallback(() => {
    if (!activeJob || !activeJob.maskCanvas || activeJob.history.undoStack.length === 0) {
      return;
    }
    const ctx = activeJob.maskCanvas.getContext('2d');
    if (!ctx) return;

    const currentSnapshot = ctx.getImageData(
      0,
      0,
      activeJob.maskCanvas.width,
      activeJob.maskCanvas.height,
    );
    const prevSnapshot =
      activeJob.history.undoStack[activeJob.history.undoStack.length - 1];
    ctx.putImageData(prevSnapshot, 0, 0);

    updateActiveJob((job) => ({
      ...job,
      maskRevision: job.maskRevision + 1,
      history: {
        ...job.history,
        undoStack: job.history.undoStack.slice(0, -1),
        redoStack: [...job.history.redoStack, currentSnapshot],
      },
    }));
  }, [activeJob, updateActiveJob]);

  const handleRedo = useCallback(() => {
    if (!activeJob || !activeJob.maskCanvas || activeJob.history.redoStack.length === 0) {
      return;
    }
    const ctx = activeJob.maskCanvas.getContext('2d');
    if (!ctx) return;

    const currentSnapshot = ctx.getImageData(
      0,
      0,
      activeJob.maskCanvas.width,
      activeJob.maskCanvas.height,
    );
    const nextSnapshot =
      activeJob.history.redoStack[activeJob.history.redoStack.length - 1];
    ctx.putImageData(nextSnapshot, 0, 0);

    updateActiveJob((job) => ({
      ...job,
      maskRevision: job.maskRevision + 1,
      history: {
        ...job.history,
        undoStack: [...job.history.undoStack, currentSnapshot],
        redoStack: job.history.redoStack.slice(0, -1),
      },
    }));
  }, [activeJob, updateActiveJob]);

  const handleResetMask = useCallback(() => {
    if (!activeJob || !activeJob.maskCanvas || !activeJob.history.initialSnapshot) {
      return;
    }
    const ctx = activeJob.maskCanvas.getContext('2d');
    if (!ctx) return;

    const currentSnapshot = ctx.getImageData(
      0,
      0,
      activeJob.maskCanvas.width,
      activeJob.maskCanvas.height,
    );
    ctx.putImageData(activeJob.history.initialSnapshot, 0, 0);

    const maxHistory = isMobileDevice() ? 6 : 15;
    updateActiveJob((job) => ({
      ...job,
      maskRevision: job.maskRevision + 1,
      history: {
        ...job.history,
        undoStack: [...job.history.undoStack.slice(-(maxHistory - 1)), currentSnapshot],
        redoStack: [],
      },
    }));
  }, [activeJob, updateActiveJob]);

  const handleReprocessJob = useCallback(() => {
    if (!activeJob) return;
    setBrushMode('none');
    setViewMode('result');
    updateActiveJob((job) => {
      releaseCanvas(job.maskCanvas);
      return {
        ...job,
        status: 'queued',
        stage: 'queued',
        progress: 0,
        error: null,
        modelUsed: model,
        maskCanvas: null,
        history: {
          undoStack: [],
          redoStack: [],
          initialSnapshot: null,
        },
      };
    });
  }, [activeJob, model, updateActiveJob]);

  const handleRemoveJob = useCallback((id: string) => {
    setJobs((prev) => {
      const target = prev.find((j) => j.id === id);
      if (target) {
        URL.revokeObjectURL(target.originalUrl);
        if (target.cutoutUrl) URL.revokeObjectURL(target.cutoutUrl);
        if (target.settings.background.imageUrl) {
          URL.revokeObjectURL(target.settings.background.imageUrl);
        }
        releaseCanvas(target.maskCanvas);
      }
      const next = prev.filter((j) => j.id !== id);
      setActiveJobId((curr) => (curr === id ? next[0]?.id ?? null : curr));
      return next;
    });
  }, []);

  const handleGoHome = useCallback(() => {
    for (const j of jobsRef.current) {
      URL.revokeObjectURL(j.originalUrl);
      if (j.cutoutUrl) URL.revokeObjectURL(j.cutoutUrl);
      if (j.settings.background.imageUrl) {
        URL.revokeObjectURL(j.settings.background.imageUrl);
      }
      releaseCanvas(j.maskCanvas);
    }
    releaseScratchCanvas();
    clearAiObjectEmbeddingCache();
    setJobs([]);
    setActiveJobId(null);
    setBrushMode('none');
    setViewMode('result');
  }, []);

  const handleClearCache = useCallback(async () => {
    handleGoHome();
    await clearAppCacheAndReload();
  }, [handleGoHome]);

  const buildJobBlob = useCallback(async (job: ImageJob, forcePng = false) => {
    if (!job.maskCanvas) throw new Error('Mask not ready');
    const originalImg = await loadImageElement(job.originalUrl);
    const bgImg =
      job.settings.background.type === 'image' && job.settings.background.imageUrl
        ? await loadImageElement(job.settings.background.imageUrl)
        : null;

    return exportCompositeBlob({
      originalImage: originalImg,
      maskCanvas: job.maskCanvas,
      background: job.settings.background,
      bgImage: bgImg,
      shadow: job.settings.shadow,
      format: forcePng ? 'image/png' : job.settings.exportFormat,
      quality: job.settings.exportQuality,
      autoCrop: job.settings.autoCrop,
    });
  }, []);

  const handleDownloadActive = useCallback(async () => {
    if (!activeJob || activeJob.status !== 'done') return;
    const blob = await buildJobBlob(activeJob, false);
    const ext = getExtensionForFormat(activeJob.settings.exportFormat);
    const base = stripFileExtension(activeJob.name);
    triggerBlobDownload(blob, `${base}-nullbg.${ext}`);
  }, [activeJob, buildJobBlob]);

  const handleCopyPng = useCallback(async (): Promise<boolean> => {
    if (!activeJob || activeJob.status !== 'done') return false;
    if (
      typeof navigator === 'undefined' ||
      !navigator.clipboard ||
      typeof ClipboardItem === 'undefined'
    ) {
      return false;
    }
    try {
      const pngBlob = await buildJobBlob(activeJob, true);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
      return true;
    } catch {
      return false;
    }
  }, [activeJob, buildJobBlob]);

  const handleDownloadAllZip = useCallback(async () => {
    const completed = jobs.filter((j) => j.status === 'done' && j.maskCanvas);
    if (completed.length === 0 || zipping) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      for (let i = 0; i < completed.length; i++) {
        const job = completed[i];
        const blob = await buildJobBlob(job, false);
        const ext = getExtensionForFormat(job.settings.exportFormat);
        const base = stripFileExtension(job.name);
        zip.file(`${base}-${i + 1}-nullbg.${ext}`, blob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      triggerBlobDownload(zipBlob, 'nullbg-cutouts.zip');
    } finally {
      setZipping(false);
    }
  }, [jobs, zipping, buildJobBlob]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-950">
      <Navbar
        t={t}
        lang={lang}
        onLangChange={setLang}
        model={model}
        onModelChange={setModel}
        onGoHome={handleGoHome}
        hasJobs={jobs.length > 0}
      />

      {!activeJob ? (
        <HeroDropzone
          t={t}
          onFilesSelected={handleFilesSelected}
          onSampleSelected={handleSampleSelected}
          onUrlLoad={handleUrlLoad}
          onClearCache={handleClearCache}
        />
      ) : (
        <div
          className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.length) {
              void handleFilesSelected(e.dataTransfer.files);
            }
          }}
        >
          <div className="flex flex-1 flex-col gap-4 lg:flex-row lg:items-stretch">
            <StudioCanvas
              t={t}
              job={activeJob}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              brushMode={brushMode}
              onBrushModeChange={setBrushMode}
              brushSize={brushSize}
              onBrushSizeChange={setBrushSize}
              onMaskStrokeCommit={handleMaskStrokeCommit}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onResetMask={handleResetMask}
              onRetry={handleReprocessJob}
              onClearCache={handleClearCache}
            />

            <InspectorPanel
              t={t}
              job={activeJob}
              onUpdateSettings={handleUpdateSettings}
              onDownload={handleDownloadActive}
              onCopyPng={handleCopyPng}
              onReprocess={handleReprocessJob}
            />
          </div>

          <BatchStrip
            t={t}
            jobs={jobs}
            activeJobId={activeJob.id}
            onSelectJob={(id) => {
              setActiveJobId(id);
              setBrushMode('none');
            }}
            onRemoveJob={handleRemoveJob}
            onAddFiles={handleFilesSelected}
            onDownloadAllZip={handleDownloadAllZip}
            zipping={zipping}
          />
        </div>
      )}

      <Footer t={t} />
    </div>
  );
}

export default App;
