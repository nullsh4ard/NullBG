import { useRef, type ChangeEvent } from 'react';
import {
  AlertCircle,
  Check,
  FolderArchive,
  Loader2,
  Plus,
  X,
} from 'lucide-react';
import type { Translations } from '../lib/i18n';
import type { ImageJob } from '../types/editor';

interface BatchStripProps {
  t: Translations;
  jobs: ImageJob[];
  activeJobId: string;
  onSelectJob: (id: string) => void;
  onRemoveJob: (id: string) => void;
  onAddFiles: (files: FileList | File[]) => void;
  onDownloadAllZip: () => Promise<void>;
  zipping: boolean;
}

export function BatchStrip({
  t,
  jobs,
  activeJobId,
  onSelectJob,
  onRemoveJob,
  onAddFiles,
  onDownloadAllZip,
  zipping,
}: BatchStripProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const completedCount = jobs.filter((j) => j.status === 'done').length;

  const handleFiles = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onAddFiles(e.target.files);
      e.target.value = '';
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white px-3 py-2.5">
      <div className="flex flex-1 items-center gap-2 overflow-x-auto py-0.5">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFiles}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-neutral-300 bg-neutral-50 text-[10px] font-medium text-neutral-600 transition-colors hover:border-neutral-500 hover:text-neutral-950 cursor-pointer"
          title={t.batchAddMore}
        >
          <Plus className="h-4 w-4" />
          <span className="truncate max-w-[48px]">{t.batchAddMore}</span>
        </button>

        {jobs.map((job) => {
          const isActive = job.id === activeJobId;
          return (
            <div
              key={job.id}
              className={`group relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                isActive
                  ? 'border-neutral-950'
                  : 'border-neutral-200 hover:border-neutral-400'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectJob(job.id)}
                className="h-full w-full bg-checkerboard-sm cursor-pointer"
                title={job.name}
              >
                <img
                  src={job.cutoutUrl || job.originalUrl}
                  alt={job.name}
                  className="h-full w-full object-cover"
                />
              </button>

              {/* Status badge */}
              <span className="pointer-events-none absolute bottom-1 left-1 flex h-4 w-4 items-center justify-center rounded-full bg-white/95 shadow-xs">
                {job.status === 'processing' || job.status === 'queued' ? (
                  <Loader2 className="h-2.5 w-2.5 animate-spin text-neutral-900" />
                ) : job.status === 'done' ? (
                  <Check className="h-2.5 w-2.5 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-2.5 w-2.5 text-rose-600" />
                )}
              </span>

              {/* Remove button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveJob(job.id);
                }}
                className="absolute right-0.5 top-0.5 hidden h-4 w-4 items-center justify-center rounded-full bg-neutral-950/80 text-white hover:bg-rose-600 group-hover:flex cursor-pointer"
                aria-label={`Remove ${job.name}`}
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </div>
          );
        })}
      </div>

      {completedCount >= 2 && (
        <button
          type="button"
          disabled={zipping}
          onClick={onDownloadAllZip}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-neutral-950 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
        >
          <FolderArchive className="h-4 w-4" />
          <span>{zipping ? '...' : t.batchDownloadZip}</span>
        </button>
      )}
    </div>
  );
}
