import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  ClipboardPaste,
  Code2,
  ImagePlus,
  Link2,
  Lock,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { Translations } from '../lib/i18n';
import { SAMPLE_IMAGES, type SampleImage } from '../lib/samples';

interface HeroDropzoneProps {
  t: Translations;
  onFilesSelected: (files: FileList | File[]) => void;
  onSampleSelected: (sample: SampleImage) => void;
  onUrlLoad: (url: string) => Promise<void>;
  onClearCache: () => Promise<void>;
}

export function HeroDropzone({
  t,
  onFilesSelected,
  onSampleSelected,
  onUrlLoad,
  onClearCache,
}: HeroDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlValue, setUrlValue] = useState('');
  const [urlLoading, setUrlLoading] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [clearingCache, setClearingCache] = useState(false);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(e.target.files);
      e.target.value = '';
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  const handleUrlSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = urlValue.trim();
    if (!trimmed) return;
    setUrlLoading(true);
    setUrlError(null);
    try {
      await onUrlLoad(trimmed);
      setUrlValue('');
      setShowUrlInput(false);
    } catch {
      setUrlError(t.urlError);
    } finally {
      setUrlLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-16">
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Hero Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t.heroBadge}</span>
          </div>

          <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
            {t.heroTitleStart}
            <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
              {t.heroTitleAccent}
            </span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            {t.heroSubtitle}
          </p>

          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
            {[
              t.benefitUnlimited,
              t.benefitPrivate,
              t.benefitNoWatermark,
              t.benefitOpenSource,
            ].map((benefit) => (
              <div key={benefit} className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{benefit}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Dropzone Column */}
        <div className="lg:col-span-6">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`relative rounded-3xl border-2 border-dashed bg-white p-6 shadow-xl shadow-slate-200/60 transition-all sm:p-10 ${
              isDragging
                ? 'border-blue-500 bg-blue-50/40 scale-[1.01] shadow-blue-500/15'
                : 'border-slate-200 hover:border-blue-300'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex flex-col items-center text-center">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 ring-8 ring-blue-50/60">
                <ImagePlus className="h-8 w-8" />
              </div>

              <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
                {t.dropzoneTitle}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">{t.dropzoneSubtitle}</p>

              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="mt-6 inline-flex items-center gap-2.5 rounded-full bg-blue-600 px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-700 hover:shadow-blue-600/35 active:scale-[0.98] cursor-pointer"
              >
                <Upload className="h-5 w-5" />
                <span>{t.uploadButton}</span>
              </button>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  {t.pasteHint}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowUrlInput((v) => !v);
                    setUrlError(null);
                  }}
                  className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  {t.urlToggle}
                </button>
              </div>

              {showUrlInput && (
                <form onSubmit={handleUrlSubmit} className="mt-4 w-full max-w-md space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="url"
                      required
                      value={urlValue}
                      onChange={(e) => setUrlValue(e.target.value)}
                      placeholder={t.urlPlaceholder}
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={urlLoading}
                      className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                    >
                      {urlLoading ? '...' : t.urlLoadButton}
                    </button>
                  </div>
                  {urlError && <p className="text-xs text-rose-600 text-left">{urlError}</p>}
                </form>
              )}
            </div>

            {/* Built-in samples */}
            <div className="mt-8 border-t border-slate-100 pt-5">
              <p className="mb-3 text-center text-xs font-medium text-slate-500">
                {t.samplesHeading}
              </p>
              <div className="grid grid-cols-3 gap-3">
                {SAMPLE_IMAGES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => onSampleSelected(sample)}
                    className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left transition-all hover:border-blue-400 hover:shadow-md cursor-pointer"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden">
                      <img
                        src={sample.url}
                        alt={t[sample.labelKey]}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="bg-white/95 px-2.5 py-1.5 text-center text-xs font-semibold text-slate-700 group-hover:text-blue-600">
                      {t[sample.labelKey]}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Troubleshooting Cache Reset */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
            <span>{t.cacheHelpPrompt}</span>
            <button
              type="button"
              disabled={clearingCache}
              onClick={async () => {
                setClearingCache(true);
                await onClearCache();
              }}
              className="inline-flex items-center gap-1 font-semibold text-slate-700 underline decoration-slate-300 underline-offset-2 transition-colors hover:text-blue-600 hover:decoration-blue-400 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className={`h-3 w-3 ${clearingCache ? 'animate-spin' : ''}`} />
              <span>{clearingCache ? t.cacheClearing : t.cacheClearButton}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Trust & Open-Source Pillars */}
      <section className="mt-16 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Lock className="h-5 w-5" />
          </div>
          <h3 className="font-display text-base font-bold text-slate-900">
            {t.featurePrivacyTitle}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            {t.featurePrivacyDesc}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Sparkles className="h-5 w-5" />
          </div>
          <h3 className="font-display text-base font-bold text-slate-900">
            {t.featureFreeTitle}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            {t.featureFreeDesc}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
            <Code2 className="h-5 w-5" />
          </div>
          <h3 className="font-display text-base font-bold text-slate-900">
            {t.featureGithubTitle}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            {t.featureGithubDesc}
          </p>
        </div>
      </section>

      <footer className="mt-14 border-t border-slate-200/80 pt-6 text-center text-xs text-slate-500">
        <p className="font-medium text-slate-600">{t.footerOpenSource}</p>
        <p className="mt-1">{t.footerLicense}</p>
      </footer>
    </main>
  );
}
