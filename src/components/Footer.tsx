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
    <footer className="mt-auto border-t border-neutral-200/80 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-4 text-xs text-neutral-500 sm:flex-row sm:px-6">
        <a
          href={AUTHOR_PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-neutral-600 transition-colors hover:border-neutral-400 hover:text-neutral-950"
        >
          <img
            src={AUTHOR_AVATAR_URL}
            alt="NullSh4rd"
            width={20}
            height={20}
            loading="lazy"
            className="h-5 w-5 rounded-full object-cover ring-1 ring-neutral-200"
          />
          <span>
            {t.madeBy}{' '}
            <strong className="font-medium text-neutral-950">NullSh4rd</strong>
          </span>
          <ExternalLink className="h-3 w-3 text-neutral-400 group-hover:text-neutral-700" />
        </a>

        <div className="flex items-center gap-3">
          <span>© 2026 NullSh4rd · GNU AGPL-3.0</span>
          <span className="text-neutral-300">·</span>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-neutral-950 hover:underline"
          >
            {t.footerOpenSource}
          </a>
        </div>
      </div>
    </footer>
  );
}
