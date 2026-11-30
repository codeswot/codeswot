'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  /** Id of an element inside the body that names the dialog, in place of the header title. */
  labelledBy?: string;
  closeLabel?: string;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const SIZE_CLASS = { sm: 'modal-sm', md: 'modal-md', lg: 'modal-lg' } as const;

export const Modal = ({
  open,
  onClose,
  title,
  labelledBy,
  closeLabel = 'Close',
  footer,
  size = 'md',
  children,
}: ModalProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      aria-labelledby={labelledBy ?? titleId}
      className={`modal ${SIZE_CLASS[size]}`}
    >
      {open && (
        <>
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
            <div id={titleId} className="text-white font-semibold truncate pr-3">
              {title}
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-brand hover:bg-white/10 transition-colors duration-200 h-11 w-11 flex items-center justify-center rounded-full flex-shrink-0"
              aria-label={closeLabel}
            >
              <X size={18} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">{children}</div>
          {footer && <div className="px-6 py-4 border-t border-white/10 bg-navy/40">{footer}</div>}
        </>
      )}
    </dialog>
  );
};
