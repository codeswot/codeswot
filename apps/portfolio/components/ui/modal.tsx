'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  closeLabel?: string;
  footer?: ReactNode;
  size?: 'sm' | 'lg';
  children: ReactNode;
}

const SIZE_CLASS = { sm: 'modal-sm', lg: 'modal-lg' } as const;

export const Modal = ({
  open,
  onClose,
  title,
  closeLabel = 'Close',
  footer,
  size = 'lg',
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
      aria-labelledby={titleId}
      className={`modal ${SIZE_CLASS[size]}`}
    >
      {open && (
        <>
          <div className="flex items-center justify-between px-5 py-3 border-b border-brand/20">
            <div id={titleId} className="text-white font-semibold truncate pr-3">
              {title}
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-brand hover:scale-105 transition-all duration-300 h-7 w-7 flex items-center justify-center rounded flex-shrink-0"
              aria-label={closeLabel}
            >
              <X size={16} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">{children}</div>
          {footer && <div className="px-5 py-3 border-t border-brand/20">{footer}</div>}
        </>
      )}
    </dialog>
  );
};
