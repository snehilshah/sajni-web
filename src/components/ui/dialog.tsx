import * as React from 'react';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';

import { cn } from '@/lib/utils';
import { submitOnEnter } from '@/lib/enter-submit';
import { Button } from '@/components/ui/button';
import { ChevronLeft, XIcon } from '@/components/ui/icons';

function Dialog({ modal = 'trap-focus', ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" modal={modal} {...props} />;
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({ className, ...props }: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        'fixed inset-0 isolate z-50 bg-scrim/35 opacity-100 transition-opacity duration-200 ease-[var(--motion-ease-out)] data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-sm motion-reduce:duration-150',
        className,
      )}
      {...props}
    />
  );
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  showOverlay = true,
  enterSubmits = true,
  onKeyDown,
  initialFocus,
  ref,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean;
  showOverlay?: boolean;
  /** Enter in a field presses the primary action (lib/enter-submit). */
  enterSubmits?: boolean;
}) {
  const popup = React.useRef<HTMLDivElement | null>(null);
  return (
    <DialogPortal>
      {showOverlay && <DialogOverlay />}
      <DialogPrimitive.Popup
        ref={(el) => {
          popup.current = el;
          if (typeof ref === 'function') ref(el);
          else if (ref) ref.current = el;
        }}
        initialFocus={initialFocus ?? ((type) => firstField(popup.current, type))}
        data-slot="dialog-content"
        className={cn(
          'fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 scale-100 grid-cols-[minmax(0,1fr)] gap-5 rounded-[28px] bg-[hsl(var(--surface-container-high))] p-6 text-sm text-popover-foreground opacity-100 shadow-[var(--m3-elev-3)] transition-[opacity,transform] duration-200 ease-[var(--motion-ease-out)] outline-none data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:scale-[0.96] data-starting-style:opacity-0 motion-reduce:duration-150 motion-reduce:data-ending-style:scale-100 motion-reduce:data-starting-style:scale-100 sm:max-w-lg',
          className,
        )}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (enterSubmits) submitOnEnter(e);
        }}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-3 right-3 size-9 text-muted-foreground hover:text-foreground"
                size="icon-sm"
              />
            }
          >
            <XIcon className="size-4" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  );
}

const TABBABLE =
  'input:not([type=hidden]):not([disabled]),textarea:not([disabled]),select:not([disabled]),button:not([disabled]),[href],[tabindex]:not([tabindex="-1"]),[contenteditable=true]';

/**
 * Where focus lands on open (Kit create flow: the first field). The header's
 * X comes first in the tab order but never takes the opening focus; a field
 * that focused itself (autoFocus) keeps it; touch keeps Base UI's default
 * (no keyboard thrown up on a phone).
 */
function firstField(root: HTMLElement | null, type: string): HTMLElement | boolean {
  if (!root || type === 'touch') return true;
  const active = document.activeElement;
  if (active && active !== root && root.contains(active)) return false;
  for (const el of root.querySelectorAll<HTMLElement>(TABBABLE)) {
    if (!el.closest('[data-slot=dialog-header]')) return el;
  }
  return true;
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="dialog-header" className={cn('flex flex-col gap-2', className)} {...props} />;
}

/**
 * Kit create/edit header (Android `SheetColumn(title)`): a round X on the
 * left that closes through the editor's guard (error-tinted once it has
 * warned, like Discard), the title centred, a spacer to balance the X. Pair
 * it with `EditActions headed` / `SheetPrimary`: no Cancel in the footer.
 * The dialog needs `showCloseButton={false}`.
 */
function DialogSheetHeader({
  title,
  description,
  onClose,
  warning = false,
  back = false,
  action,
  plain = false,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  onClose: () => void;
  /** Outside a `Dialog` (the task editor's own dialog): a plain heading. */
  plain?: boolean;
  /** The editor has just warned about unsaved changes. */
  warning?: boolean;
  /** A step inside the dialog (a plan's editor): a back arrow instead of the X. */
  back?: boolean;
  /** One round tool on the right, balancing the X (a transaction's Log again). */
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      data-slot="dialog-header"
      className={cn('-mx-2 -mt-2 grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-2', className)}
    >
      <Button
        variant={warning ? 'destructive' : 'tonal'}
        size="icon"
        className="rounded-full"
        aria-label={warning ? 'Discard changes' : back ? 'Back' : 'Close'}
        onClick={onClose}
      >
        {back ? <ChevronLeft className="size-5" /> : <XIcon className="size-5" />}
      </Button>
      <div className="min-w-0 text-center">
        {plain ? (
          <h2 className="line-clamp-2 font-serif text-xl leading-tight font-semibold tracking-tight">{title}</h2>
        ) : (
          <DialogTitle className="line-clamp-2">{title}</DialogTitle>
        )}
        {description &&
          (plain ? (
            <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
          ) : (
            <DialogDescription className="mt-0.5 text-xs">{description}</DialogDescription>
          ))}
      </div>
      {action ?? <span aria-hidden />}
    </div>
  );
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
      {...props}
    >
      {children}
      {showCloseButton && <DialogPrimitive.Close render={<Button variant="outline" />}>Close</DialogPrimitive.Close>}
    </div>
  );
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('font-serif text-xl leading-tight font-semibold tracking-tight', className)}
      {...props}
    />
  );
}

function DialogDescription({ className, ...props }: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        'mt-0.5 text-sm leading-relaxed text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
        className,
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogSheetHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
