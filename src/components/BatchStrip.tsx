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
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-3 py-2.5 shadow-sm">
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
          className="flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-[10px] font-semibold text-slate-600 transition-colors hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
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
                  ? 'border-blue-600 ring-2 ring-blue-500/25'
                  : 'border-slate-200 hover:border-slate-300'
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
                  <Loader2 className="h-2.5 w-2.5 animate-spin text-blue-600" />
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
                className="absolute right-0.5 top-0.5 hidden h-4 w-4 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-rose-600 group-hover:flex cursor-pointer"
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
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
        >
          <FolderArchive className="h-4 w-4" />
          <span>{zipping ? '...' : t.batchDownloadZip}</span>
        </button>
      )}
    </div>
  );
}
