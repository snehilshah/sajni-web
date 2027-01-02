import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

import { submitOnEnter } from '@/lib/enter-submit';
import { GLIDE } from '@/lib/motion';
import { cn } from '@/lib/utils';

// PanelDialog — the editors' modal (tasks, media): rises into place and fades
// out. Esc and a click on the backdrop close it. Its contents can come in one
// after the other with the `.reveal` class.
//
// Deliberately lean: no portal (fixed positioning is enough here), no
// focus trap. Backdrop + panel share z-50 so body-portaled Selects
// (appended later in the DOM) still paint above the panel.
// Open dialogs, oldest first. Esc closes only the topmost one, so a dialog
// opened from another (a subtask from its task) peels off and leaves the one
// underneath open.
const openStack: string[] = [];

export function PanelDialog({
  open,
  onClose,
  onCloseComplete,
  className,
  children,
  ariaLabel,
  onBackdrop,
}: {
  open: boolean;
  onClose: () => void;
  onCloseComplete?: () => void;
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
  /** A click outside, when it means something other than Esc (the task
   *  dialog keeps its changes on a click outside, Esc discards). */
  onBackdrop?: () => void;
}) {
  const id = useId();
  const still = useReducedMotion();
  // Callers pass inline closures; reading the latest through a ref keeps the
  // stack entry stable, so a re-render never moves a dialog to the top.
  const onCloseRef = useRef(onClose);
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    openStack.push(id);
    // Capture phase: Base UI handles Escape at the document and stops it
    // there (even with no popup open), so a bubbling listener never hears it.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || openStack.at(-1) !== id) return;
      // A field that uses Escape itself (clear a draft, close its own
      // suggestions) carries data-own-escape while it does.
      if (e.target instanceof Element && e.target.closest('[data-own-escape]')) return;
      // A popover, select or confirm opened from this dialog holds focus
      // outside every dialog; its own Esc closes it, not the dialog too.
      const active = document.activeElement;
      if (active && active !== document.body && !active.closest('[data-panel-dialog]')) return;
      e.preventDefault();
      onCloseRef.current();
    };
    window.addEventListener('keydown', onKey, true);
    // Take focus unless a field inside already did (autoFocus), so keys land
    // here and not in the dialog underneath.
    const panel = document.querySelector<HTMLElement>(`[data-panel-dialog="${CSS.escape(id)}"]`);
    if (panel && !panel.contains(document.activeElement)) panel.focus({ preventScroll: true });
    return () => {
      window.removeEventListener('keydown', onKey, true);
      const at = openStack.lastIndexOf(id);
      if (at >= 0) openStack.splice(at, 1);
    };
  }, [id, open]);

  return (
    <AnimatePresence onExitComplete={onCloseComplete}>
      {open && (
        <>
          <motion.div
            key="backdrop"
            className="fixed inset-0 z-50 bg-scrim/35"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onBackdrop ?? onClose}
          />
          <motion.div
            key="panel"
            role="dialog"
            aria-modal="true"
            data-panel-dialog={id}
            tabIndex={-1}
            onKeyDown={submitOnEnter}
            aria-label={ariaLabel}
            initial={still ? { opacity: 0 } : { opacity: 0, transform: 'translateY(28px) scale(0.98)' }}
            animate={still ? { opacity: 1 } : { opacity: 1, transform: 'translateY(0px) scale(1)' }}
            exit={{ opacity: 0, transition: { duration: 0.14 } }}
            transition={{ ...GLIDE, opacity: { duration: 0.18 } }}
            className={cn(
              'fixed z-50 flex flex-col gap-0 overflow-hidden rounded-[28px] border border-[hsl(var(--outline-variant))] bg-popover text-popover-foreground shadow-2xl outline-none',
              className,
            )}
          >
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
