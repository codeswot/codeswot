import type { Profile } from '@/lib/portfolio';
import { EXTRA_PROFILES } from '@/lib/seo';
import { socialLinks } from './FloatingLinks';

const textLink =
  'transition-colors duration-200 hover:text-brand focus-visible:text-brand underline-offset-4 hover:underline';

export const Footer = ({ profile, year }: { profile: Profile; year: number }) => (
  <footer className="px-6 py-12 text-center">
    <ul className="mb-6 flex items-center justify-center gap-3">
      {socialLinks(profile).map(({ label, href, Icon }) => (
        <li key={label}>
          <a
            href={href}
            target="_blank"
            rel="me noopener noreferrer"
            className="block rounded-lg bg-navy p-3 text-ink-body transition-colors duration-200 hover:text-brand"
            aria-label={`${label} Profile (opens in new tab)`}
          >
            <Icon size={20} aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
    <p className="font-mono text-xs text-ink-body">
      Mubarak Saeed Ibrahim (Codeswot) {'·'}{' '}
      <a href={`mailto:${profile.email}`} className={textLink}>
        {profile.email}
      </a>
      {EXTRA_PROFILES.map(({ label, href }) => (
        <span key={label}>
          {' · '}
          <a href={href} target="_blank" rel="me noopener noreferrer" className={textLink}>
            {label}
            <span className="sr-only"> (opens in new tab)</span>
          </a>
        </span>
      ))}
    </p>
    <p className="mt-3 text-sm text-ink-muted">{profile.footTag}</p>
    <p className="mt-1 text-sm text-ink-muted">{year}</p>
  </footer>
);
