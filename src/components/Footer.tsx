import { ExternalLink } from 'lucide-react';
import type { Translations } from '../lib/i18n';

interface FooterProps {
  t: Translations;
}

const AUTHOR_PROFILE_URL = 'https://github.com/nullsh4ard';
const AUTHOR_AVATAR_URL = 'https://avatars.githubusercontent.com/u/181498020?v=4&s=80';
const REPO_URL =
  import.meta.env.VITE_GITHUB_URL || 'https://github.com/nullsh4ard/NullBG';

export function Footer({ t }: FooterProps) {
  return (
    <footer className="mt-auto border-t border-slate-200/80 bg-white/80 backdrop-blur-xs">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:px-6">
        <a
          href={AUTHOR_PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-2.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-slate-700 shadow-2xs transition-all hover:border-blue-300 hover:shadow-xs"
        >
          <img
            src={AUTHOR_AVATAR_URL}
            alt="NullSh4rd"
            width={24}
            height={24}
            loading="lazy"
            className="h-6 w-6 rounded-full object-cover ring-1 ring-slate-200"
          />
          <span>
            {t.madeBy}{' '}
            <strong className="font-semibold text-slate-900 group-hover:text-blue-600">
              NullSh4rd
            </strong>
          </span>
          <ExternalLink className="h-3 w-3 text-slate-400 group-hover:text-blue-500" />
        </a>

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
          <span className="font-medium text-slate-600">
            © 2026 NullSh4rd • GNU AGPL-3.0
          </span>
          <span className="hidden text-slate-300 sm:inline">|</span>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-blue-600 hover:underline"
          >
            {t.footerOpenSource}
          </a>
        </div>
      </div>
    </footer>
  );
}
