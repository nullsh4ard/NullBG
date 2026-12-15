import { Github } from 'lucide-react';
import type { Translations } from '../lib/i18n';
import type { Language, ModelPreset } from '../types/editor';

interface NavbarProps {
  t: Translations;
  lang: Language;
  onLangChange: (lang: Language) => void;
  model: ModelPreset;
  onModelChange: (model: ModelPreset) => void;
  onGoHome: () => void;
  hasJobs: boolean;
}

const GITHUB_REPO_URL =
  import.meta.env.VITE_GITHUB_URL || 'https://github.com/nullsh4ard/NullBG';

export function Navbar({
  t,
  lang,
  onLangChange,
  model,
  onModelChange,
  onGoHome,
  hasJobs,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="group flex items-center gap-2.5 text-left focus:outline-none cursor-pointer"
          title={hasJobs ? t.batchBackHome : t.appName}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-950 transition-transform group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-white" fill="none">
              <rect
                x="4"
                y="4"
                width="16"
                height="16"
                rx="3"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray="3 2"
              />
              <circle cx="12" cy="12" r="3.5" fill="currentColor" />
            </svg>
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-neutral-950">
            {t.appName}
          </span>
        </button>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs text-neutral-600">
            <span className="hidden sm:inline text-neutral-400">{t.modelLabel}</span>
            <select
              value={model}
              onChange={(e) => onModelChange(e.target.value as ModelPreset)}
              className="bg-transparent font-medium text-neutral-900 focus:outline-none cursor-pointer"
              aria-label={t.modelLabel}
            >
              <option value="isnet_quint8">{t.modelFast}</option>
              <option value="isnet_fp16">{t.modelBalanced}</option>
              <option value="isnet">{t.modelHq}</option>
            </select>
          </label>

          <div
            className="flex items-center rounded-lg border border-neutral-200 bg-neutral-100 p-0.5 text-xs font-medium"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              onClick={() => onLangChange('sk')}
              className={`rounded-md px-2 py-0.5 transition-colors cursor-pointer ${
                lang === 'sk'
                  ? 'bg-white text-neutral-950 shadow-2xs'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              SK
            </button>
            <button
              type="button"
              onClick={() => onLangChange('en')}
              className={`rounded-md px-2 py-0.5 transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-white text-neutral-950 shadow-2xs'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              EN
            </button>
          </div>

          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:text-neutral-950"
          >
            <Github className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.githubLabel}</span>
          </a>
        </div>
      </div>
    </header>
  );
}
