import { Github, Linkedin, Twitter } from 'lucide-react';
import type { Profile } from '@/lib/portfolio';

export const socialLinks = (profile: Profile) => [
  { label: 'GitHub', href: profile.github, Icon: Github },
  { label: 'X', href: profile.twitter, Icon: Twitter },
  { label: 'LinkedIn', href: profile.linkedIn, Icon: Linkedin },
];

export const FloatingLinks = ({ profile }: { profile: Profile }) => (
  <>
    <div className="fixed bottom-0 left-6 z-20 hidden flex-col items-center gap-4 min-[1280px]:flex">
      <ul className="flex flex-col items-center gap-4">
        {socialLinks(profile).map(({ label, href, Icon }) => (
          <li key={label}>
            <a
              href={href}
              target="_blank"
              rel="me noopener noreferrer"
              className="block p-2 text-[#a3b2c3] transition-[color,transform] duration-200 hover:-translate-y-0.5 hover:text-brand"
              aria-label={`${label} Profile (opens in new tab)`}
            >
              <Icon size={20} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
      <div className="h-24 w-px bg-[#8597ab]/50" aria-hidden="true" />
    </div>

    <div className="fixed right-6 top-32 z-20 hidden flex-col items-center gap-6 min-[1280px]:flex">
      <a
        href={`mailto:${profile.email}`}
        style={{ writingMode: 'vertical-rl' }}
        className="whitespace-nowrap font-mono text-xs tracking-widest text-[#a3b2c3] transition-colors duration-200 hover:text-brand"
        aria-label={`Send email to ${profile.email}`}
      >
        {profile.email}
      </a>
      <div className="h-24 w-px bg-[#8597ab]/50" aria-hidden="true" />
    </div>
  </>
);
