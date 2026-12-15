import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { ChevronDown, Link2, RotateCcw, Upload } from 'lucide-react';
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
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-12 pb-16 sm:px-6 sm:pt-20">
      {/* Clean Centered Heading */}
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-[-0.03em] text-neutral-950 sm:text-5xl">
          {t.heroTitle}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-neutral-500 sm:text-base">
          {t.heroSubtitle}
        </p>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`mt-10 rounded-2xl border border-dashed p-8 text-center transition-colors sm:p-12 ${
          isDragging
            ? 'border-neutral-950 bg-neutral-100/80'
            : 'border-neutral-300 bg-neutral-50/70 hover:border-neutral-400'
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

        <div className="flex flex-col items-center">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700">
            <Upload className="h-5 w-5" />
          </div>

          <p className="text-base font-medium text-neutral-900">{t.dropzoneTitle}</p>
          <p className="mt-1 text-xs text-neutral-500">{t.dropzoneSubtitle}</p>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 active:scale-[0.99] cursor-pointer"
          >
            <span>{t.uploadButton}</span>
          </button>

          <div className="mt-4 flex items-center justify-center gap-3 text-xs text-neutral-400">
            <span>{t.pasteHint}</span>
            <span>·</span>
            <button
              type="button"
              onClick={() => {
                setShowUrlInput((v) => !v);
                setUrlError(null);
              }}
              className="inline-flex items-center gap-1 font-medium text-neutral-600 transition-colors hover:text-neutral-950 cursor-pointer"
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>{t.urlToggle}</span>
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
                  className="flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={urlLoading}
                  className="rounded-lg bg-neutral-950 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
                >
                  {urlLoading ? '...' : t.urlLoadButton}
                </button>
              </div>
              {urlError && <p className="text-left text-xs text-rose-600">{urlError}</p>}
            </form>
          )}
        </div>
      </div>

      {/* Quiet Sample Thumbnails */}
      <div className="mt-8">
        <p className="mb-3 text-center text-xs text-neutral-400">{t.samplesHeading}</p>
        <div className="grid grid-cols-3 gap-3">
          {SAMPLE_IMAGES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSampleSelected(sample)}
              className="group overflow-hidden rounded-xl border border-neutral-200 bg-white text-left transition-colors hover:border-neutral-400 cursor-pointer"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                <img
                  src={sample.url}
                  alt={t[sample.labelKey]}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="px-2.5 py-1.5 text-center text-xs font-medium text-neutral-600 group-hover:text-neutral-950">
                {t[sample.labelKey]}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Troubleshooting Cache Reset */}
      <div className="mt-6 flex items-center justify-center gap-2 text-xs text-neutral-400">
        <span>{t.cacheHelpPrompt}</span>
        <button
          type="button"
          disabled={clearingCache}
          onClick={async () => {
            setClearingCache(true);
            await onClearCache();
          }}
          className="inline-flex items-center gap-1 font-medium text-neutral-600 underline decoration-neutral-300 underline-offset-2 transition-colors hover:text-neutral-950 disabled:opacity-50 cursor-pointer"
        >
          <RotateCcw className={`h-3 w-3 ${clearingCache ? 'animate-spin' : ''}`} />
          <span>{clearingCache ? t.cacheClearing : t.cacheClearButton}</span>
        </button>
      </div>

      {/* Natural About & FAQ */}
      <section aria-labelledby="about-heading" className="mt-16 border-t border-neutral-200/80 pt-10">
        <h2
          id="about-heading"
          className="text-lg font-semibold tracking-tight text-neutral-950"
        >
          {t.aboutTitle}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-neutral-500">{t.aboutLead}</p>

        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {t.aboutPoints.map((pt) => (
            <div key={pt.title}>
              <h3 className="text-sm font-medium text-neutral-900">{pt.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-neutral-500">{pt.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            {t.faqTitle}
          </h3>
          <div className="mt-3 divide-y divide-neutral-200/80 border-t border-b border-neutral-200/80">
            {t.faqItems.map((item) => (
              <details key={item.q} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-neutral-900">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2 pr-6 text-xs leading-relaxed text-neutral-500">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
