import type * as React from 'react';

import { Button } from '@/components/ui/button';
import { AlertCircle } from '@/components/ui/icons';
import type { EditorDraft } from '@/hooks/use-editor-draft';
import { cn } from '@/lib/utils';

/**
 * "Unsaved changes. Close again to discard.", a tile floating just above
 * the footer (it reads over whatever it lands on), nudged in when it
 * appears. It takes no room: it hangs above the right end of its nearest
 * positioned parent (give the footer's button group `relative`).
 */
export function UnsavedNotice({ draft, className }: { draft: Pick<EditorDraft, 'warning'>; className?: string }) {
  if (!draft.warning) return null;
  return (
    <span
      role="status"
      className={cn(
        'animate-nudge absolute right-0 bottom-full z-10 mb-3 flex items-center gap-2 rounded-2xl bg-[hsl(var(--error-container))] px-3.5 py-2.5 text-sm whitespace-nowrap text-[hsl(var(--on-error-container))] shadow-[var(--m3-elev-2)]',
        className,
      )}
    >
      <AlertCircle className="size-4 shrink-0" />
      Unsaved changes. Close again to discard.
    </span>
  );
}

/**
 * An editor's footer. Under a `DialogSheetHeader` (`headed`), the header's X
 * is the way out, so it's one wide primary (Kit create flow); otherwise
 * Cancel · Save. Either way out goes through the draft's close, so with
 * changes it warns first and then discards.
 */
export function EditActions({
  draft,
  onCancel,
  onSave,
  saveLabel = 'Save',
  disabled = false,
  headed = false,
}: {
  draft: Pick<EditorDraft, 'warning' | 'saving' | 'close'>;
  onCancel: () => void;
  onSave: () => void;
  /** Says what Save does when it's more than saving the fields. */
  saveLabel?: string;
  disabled?: boolean;
  /** The dialog has a `DialogSheetHeader`: drop Cancel, widen Save. */
  headed?: boolean;
}) {
  if (headed) {
    return (
      <div className="relative flex min-w-0 flex-1">
        <SheetPrimary onClick={onSave} disabled={disabled || draft.saving}>
          {draft.saving ? 'Saving…' : saveLabel}
        </SheetPrimary>
        <UnsavedNotice draft={draft} />
      </div>
    );
  }
  return (
    <>
      <Button
        variant="outline"
        className={cn(draft.warning && 'text-destructive')}
        onClick={() => draft.close(onCancel)}
      >
        {draft.warning ? 'Discard' : 'Cancel'}
      </Button>
      <span className="relative inline-flex">
        <Button onClick={onSave} disabled={disabled || draft.saving}>
          {draft.saving ? 'Saving…' : saveLabel}
        </Button>
        <UnsavedNotice draft={draft} />
      </span>
    </>
  );
}

/** The create flow's one primary: fills the footer row, 52px (Kit large). */
export function SheetPrimary({ className, ...props }: React.ComponentProps<typeof Button>) {
  return <Button size="lg" className={cn('min-w-0 flex-1 text-[15px]', className)} {...props} />;
}
