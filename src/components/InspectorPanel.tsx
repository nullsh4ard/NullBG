import { useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  Copy,
  Download,
  Droplets,
  Image as ImageIcon,
  Layers,
  Palette,
  RefreshCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { GRADIENT_PRESETS, SOLID_COLOR_PRESETS } from '../lib/compositor';
import type { Translations } from '../lib/i18n';
import type {
  BackgroundType,
  ExportFormat,
  ImageJob,
  JobSettings,
} from '../types/editor';

interface InspectorPanelProps {
  t: Translations;
  job: ImageJob;
  onUpdateSettings: (updater: (prev: JobSettings) => JobSettings) => void;
  onDownload: () => Promise<void>;
  onCopyPng: () => Promise<boolean>;
  onReprocess: () => void;
}

export function InspectorPanel({
  t,
  job,
  onUpdateSettings,
  onDownload,
  onCopyPng,
  onReprocess,
}: InspectorPanelProps) {
  const bgFileRef = useRef<HTMLInputElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  const { background, shadow, autoCrop, exportFormat, exportQuality } = job.settings;
  const isReady = job.status === 'done';

  const setBgType = (type: BackgroundType) => {
    onUpdateSettings((prev) => ({
      ...prev,
      background: { ...prev.background, type },
    }));
  };

  const handleBgImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUpdateSettings((prev) => ({
      ...prev,
      background: {
        ...prev.background,
        type: 'image',
        imageUrl: url,
      },
    }));
    e.target.value = '';
  };

  const handleDownloadClick = async () => {
    if (!isReady || downloading) return;
    setDownloading(true);
    try {
      await onDownload();
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyClick = async () => {
    if (!isReady) return;
    const ok = await onCopyPng();
    setCopyStatus(ok ? 'copied' : 'error');
    setTimeout(() => setCopyStatus('idle'), 2200);
  };

  const bgTabs: Array<{ id: BackgroundType; label: string; icon: typeof Layers }> = [
    { id: 'transparent', label: t.bgTransparent, icon: Layers },
    { id: 'color', label: t.bgColor, icon: Palette },
    { id: 'gradient', label: t.bgGradient, icon: Sparkles },
    { id: 'blur', label: t.bgBlur, icon: Droplets },
    { id: 'image', label: t.bgImage, icon: ImageIcon },
  ];

  return (
    <aside className="flex w-full flex-col gap-5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:w-80 lg:shrink-0">
      {/* Background Section */}
      <section>
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500">
          {t.panelBackground}
        </h3>

        <div className="mt-2.5 grid grid-cols-5 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
          {bgTabs.map((tab) => {
            const Icon = tab.icon;
            const active = background.type === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBgType(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title={tab.label}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="truncate max-w-full px-0.5">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Sub-controls per Background Type */}
        {background.type === 'color' && (
          <div className="mt-3 space-y-2.5">
            <div className="grid grid-cols-8 gap-1.5">
              {SOLID_COLOR_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      background: { ...prev.background, type: 'color', color: hex },
                    }))
                  }
                  className={`h-7 w-full rounded-lg border transition-transform hover:scale-105 cursor-pointer ${
                    background.color.toUpperCase() === hex
                      ? 'border-blue-600 ring-2 ring-blue-500/30'
                      : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Color ${hex}`}
                />
              ))}
            </div>
            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
              <span>{t.bgCustomColor}</span>
              <input
                type="color"
                value={background.color}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    background: {
                      ...prev.background,
                      type: 'color',
                      color: e.target.value,
                    },
                  }))
                }
                className="h-6 w-9 cursor-pointer rounded border-0 bg-transparent p-0"
              />
            </label>
          </div>
        )}

        {background.type === 'gradient' && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {GRADIENT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    background: {
                      ...prev.background,
                      type: 'gradient',
                      gradientId: preset.id,
                    },
                  }))
                }
                className={`h-10 rounded-xl border transition-transform hover:scale-[1.03] cursor-pointer ${
                  background.gradientId === preset.id
                    ? 'border-blue-600 ring-2 ring-blue-500/30'
                    : 'border-slate-200'
                }`}
                style={{ background: preset.css }}
                title={preset.label}
              />
            ))}
          </div>
        )}

        {background.type === 'blur' && (
          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700">
              <span>{t.bgBlurStrength}</span>
              <span className="font-mono text-slate-500">{background.blurAmount}px</span>
            </div>
            <input
              type="range"
              min={2}
              max={40}
              value={background.blurAmount}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  background: {
                    ...prev.background,
                    type: 'blur',
                    blurAmount: Number(e.target.value),
                  },
                }))
              }
              className="mt-2 w-full accent-blue-600 cursor-pointer"
            />
          </div>
        )}

        {background.type === 'image' && (
          <div className="mt-3">
            <input
              ref={bgFileRef}
              type="file"
              accept="image/*"
              onChange={handleBgImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => bgFileRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-400 hover:bg-blue-50/50 cursor-pointer"
            >
              <Upload className="h-4 w-4 text-blue-600" />
              <span>{background.imageUrl ? t.bgChangeImage : t.bgUploadImage}</span>
            </button>
          </div>
        )}
      </section>

      <hr className="border-slate-100" />

      {/* Adjustments Section */}
      <section className="space-y-3">
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500">
          {t.panelAdjustments}
        </h3>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
          <label className="flex items-center justify-between text-xs font-semibold text-slate-800 cursor-pointer">
            <span>{t.shadowToggle}</span>
            <input
              type="checkbox"
              checked={shadow.enabled}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  shadow: { ...prev.shadow, enabled: e.target.checked },
                }))
              }
              className="h-4 w-4 rounded accent-blue-600 cursor-pointer"
            />
          </label>

          {shadow.enabled && (
            <div className="space-y-2 border-t border-slate-200/80 pt-2">
              <div>
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>{t.shadowBlur}</span>
                  <span>{shadow.blur}px</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={60}
                  value={shadow.blur}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      shadow: { ...prev.shadow, blur: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>{t.shadowOpacity}</span>
                  <span>{Math.round(shadow.opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={85}
                  value={Math.round(shadow.opacity * 100)}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      shadow: {
                        ...prev.shadow,
                        opacity: Number(e.target.value) / 100,
                      },
                    }))
                  }
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
          <span>{t.autoCropToggle}</span>
          <input
            type="checkbox"
            checked={autoCrop}
            onChange={(e) =>
              onUpdateSettings((prev) => ({ ...prev, autoCrop: e.target.checked }))
            }
            className="h-4 w-4 rounded accent-blue-600 cursor-pointer"
          />
        </label>

        <button
          type="button"
          onClick={onReprocess}
          disabled={job.status === 'processing' || job.status === 'queued'}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-45 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{t.reprocessButton}</span>
        </button>
      </section>

      <hr className="border-slate-100" />

      {/* Export Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500">
            {t.panelExport}
          </h3>
          {job.originalWidth > 0 && (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              {job.originalWidth} × {job.originalHeight} px
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-semibold">
          {(
            [
              { id: 'image/png', label: 'PNG' },
              { id: 'image/webp', label: 'WebP' },
              { id: 'image/jpeg', label: 'JPEG' },
            ] as Array<{ id: ExportFormat; label: string }>
          ).map((fmt) => (
            <button
              key={fmt.id}
              type="button"
              onClick={() =>
                onUpdateSettings((prev) => ({ ...prev, exportFormat: fmt.id }))
              }
              className={`rounded-lg py-1.5 transition-colors cursor-pointer ${
                exportFormat === fmt.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {fmt.label}
            </button>
          ))}
        </div>

        {exportFormat !== 'image/png' && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>{t.exportQuality}</span>
              <span>{Math.round(exportQuality * 100)}%</span>
            </div>
            <input
              type="range"
              min={50}
              max={100}
              value={Math.round(exportQuality * 100)}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  exportQuality: Number(e.target.value) / 100,
                }))
              }
              className="mt-1.5 w-full accent-blue-600 cursor-pointer"
            />
          </div>
        )}

        <div className="space-y-2 pt-1">
          <button
            type="button"
            disabled={!isReady || downloading}
            onClick={handleDownloadClick}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>{downloading ? '...' : t.downloadButton}</span>
          </button>

          <button
            type="button"
            disabled={!isReady}
            onClick={handleCopyClick}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {copyStatus === 'copied' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700">{t.copiedButton}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>{copyStatus === 'error' ? t.copyFailed : t.copyButton}</span>
              </>
            )}
          </button>
        </div>

        <p className="text-center text-[11px] font-medium text-slate-400">
          {t.fullHdBadge}
        </p>
      </section>
    </aside>
  );
}
