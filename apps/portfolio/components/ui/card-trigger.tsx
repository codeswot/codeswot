import type { ReactNode } from 'react';

export const CardTrigger = ({
  onOpen,
  label,
  children,
}: {
  onOpen: () => void;
  label: string;
  children: ReactNode;
}) => (
  <button
    type="button"
    onClick={onOpen}
    aria-label={label}
    className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
  >
    {children}
  </button>
);
