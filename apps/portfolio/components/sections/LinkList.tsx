import { ExternalLink } from 'lucide-react';

export const LinkList = ({ links }: { links: string[] }) =>
  links.length > 0 ? (
    <div>
      <h4 className="text-brand text-xs font-semibold mb-2 uppercase tracking-wide">Links</h4>
      <ul className="space-y-1">
        {links.map((link) => (
          <li key={link}>
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-brand hover:underline text-sm break-all"
            >
              <ExternalLink size={14} className="flex-shrink-0" />
              {link}
            </a>
          </li>
        ))}
      </ul>
    </div>
  ) : null;
