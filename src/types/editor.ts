export type Language = 'sk' | 'en';

export type ModelPreset = 'isnet_quint8' | 'isnet_fp16' | 'isnet';

export type DeviceMode = 'auto' | 'gpu' | 'cpu';

export type ViewMode = 'result' | 'split' | 'original';

export type BrushMode = 'none' | 'erase' | 'restore';

export type BrushEngine = 'ai' | 'smart' | 'manual';

export type ExportFormat = 'image/png' | 'image/webp' | 'image/jpeg';

export type BackgroundType = 'transparent' | 'color' | 'gradient' | 'blur' | 'image';

export interface GradientPreset {
  id: string;
  label: string;
  css: string;
  angleDeg: number;
  stops: Array<{ offset: number; color: string }>;
}

export interface BackgroundConfig {
  type: BackgroundType;
  color: string;
  gradientId: string;
  blurAmount: number;
  imageUrl: string | null;
}

export interface ShadowConfig {
  enabled: boolean;
  blur: number;
  offsetX: number;
  offsetY: number;
  opacity: number;
}

export interface JobSettings {
  background: BackgroundConfig;
  shadow: ShadowConfig;
  autoCrop: boolean;
  exportFormat: ExportFormat;
  exportQuality: number;
}

export type JobStatus = 'queued' | 'processing' | 'done' | 'error';

export type ProgressStage = 'queued' | 'downloading_model' | 'processing' | 'done';

export interface MaskHistory {
  undoStack: ImageData[];
  redoStack: ImageData[];
  initialSnapshot: ImageData | null;
}

export interface ImageJob {
  id: string;
  name: string;
  originalUrl: string;
  originalWidth: number;
  originalHeight: number;
  status: JobStatus;
  stage: ProgressStage;
  progress: number;
  error: string | null;
  modelUsed: ModelPreset;
  cutoutUrl: string | null;
  maskCanvas: HTMLCanvasElement | null;
  maskRevision: number;
  history: MaskHistory;
  settings: JobSettings;
}
