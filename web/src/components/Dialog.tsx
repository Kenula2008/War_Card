import { type ReactNode, useEffect, useRef } from 'react';

import styles from './Dialog.module.css';

interface Props {
  open: boolean;
  /** Called when the player presses Escape or a close button. Omit to require a choice. */
  onClose?: () => void;
  labelledBy: string;
  children: ReactNode;
  className?: string;
}

/**
 * A modal built on the native <dialog> element, which handles focus trapping,
 * Escape and screen readers for us.
 */
export function Dialog({ open, onClose, labelledBy, children, className = '' }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`${styles.dialog} ${className}`}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
    >
      {open && children}
    </dialog>
  );
}
