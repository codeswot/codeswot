import { ExternalLink } from 'lucide-react';

export const LinkList = ({ links }: { links: string[] }) =>
  links.length > 0 ? (
    <div>
      <h4 className="text-brand text-xs font-semibold mb-3 uppercase tracking-wider font-mono">
        Links
      </h4>
      <ul className="flex flex-wrap gap-2">
        {links.map((link) => (
          <li key={link}>
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-brand/25 bg-brand/10 px-3 py-1.5 text-sm text-brand hover:bg-brand/20 hover:border-brand/50 transition-colors duration-200 break-all"
            >
              <ExternalLink size={14} className="flex-shrink-0" />
              {link}
            </a>
          </li>
        ))}
      </ul>
    </div>
  ) : null;
