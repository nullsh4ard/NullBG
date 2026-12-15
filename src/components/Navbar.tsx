import { Github, ShieldCheck, Sparkles } from 'lucide-react';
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
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="group flex items-center gap-2.5 text-left focus:outline-none"
          title={hasJobs ? t.batchBackHome : t.appName}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 shadow-sm shadow-blue-600/20 transition-transform group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none">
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
              <circle cx="12" cy="12" r="4" fill="currentColor" />
            </svg>
          </span>
          <div className="flex flex-col">
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 leading-none">
              {t.appName}
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              {t.tagline}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 lg:flex">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>{t.privacyBadge}</span>
          </div>

          <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700">
            <Sparkles className="h-3.5 w-3.5 text-blue-600 shrink-0" />
            <span className="hidden sm:inline text-slate-500">{t.modelLabel}:</span>
            <select
              value={model}
              onChange={(e) => onModelChange(e.target.value as ModelPreset)}
              className="bg-transparent font-semibold text-slate-800 focus:outline-none cursor-pointer"
              aria-label={t.modelLabel}
            >
              <option value="isnet_quint8">{t.modelFast}</option>
              <option value="isnet_fp16">{t.modelBalanced}</option>
              <option value="isnet">{t.modelHq}</option>
            </select>
          </label>

          <div
            className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold"
            role="group"
            aria-label="Language switcher"
          >
            <button
              type="button"
              onClick={() => onLangChange('sk')}
              className={`rounded-md px-2 py-1 transition-colors ${
                lang === 'sk'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              SK
            </button>
            <button
              type="button"
              onClick={() => onLangChange('en')}
              className={`rounded-md px-2 py-1 transition-colors ${
                lang === 'en'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              EN
            </button>
          </div>

          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            <Github className="h-4 w-4" />
            <span className="hidden sm:inline">{t.githubLabel}</span>
          </a>
        </div>
      </div>
    </header>
  );
}
