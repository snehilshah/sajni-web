import { useState, type KeyboardEvent, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { softPick } from '@/components/ui/filter-tabs';
import { Check, ChevronLeft, ChevronRight, type LucideIcon } from '@/components/ui/icons';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

// The one panel behind every page tool. Two tools use it: `ViewMenu` (how the
// things look) and `FilterMenu` (which things you see). Same button, same
// panel, same rows; the icon and the word tell them apart. Use those two, and
// these parts only to extend them.

/** A quiet button that opens its panel: under the button on a computer, from
 *  the bottom on a phone. It stays open while you try things. */
export function ToolPanel({
  icon: Icon,
  label,
  count = 0,
  className,
  children,
}: {
  icon: LucideIcon;
  label: string;
  /** How many things are set; shown on the button. */
  count?: number;
  className?: string;
  children: ReactNode;
}) {
  const mobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const button = (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-expanded={open}
      className={cn(
        'h-9 shrink-0 gap-2 rounded-[11px] px-3 text-sm font-medium',
        softPick(open || count > 0),
        className,
      )}
    >
      <Icon className="size-4" />
      {label}
      {count > 0 && <span className="text-[13px] font-normal tabular-nums opacity-80">{count}</span>}
    </Button>
  );
  const body = (
    <div role="group" aria-label={label} onKeyDown={moveFocus}>
      {children}
    </div>
  );
  if (mobile) {
    return (
      <>
        <span className="contents" onClick={() => setOpen(true)}>
          {button}
        </span>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            side="bottom"
            showCloseButton={false}
            className="gap-0 px-3 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <SheetTitle className="sr-only">{label}</SheetTitle>
            {body}
          </SheetContent>
        </Sheet>
      </>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={button} />
      <PopoverContent
        align="end"
        sideOffset={6}
        className="max-h-(--available-height) w-72 gap-0 overflow-y-auto rounded-[24px] border border-[hsl(var(--outline-variant)/0.6)] p-1.5"
      >
        {body}
      </PopoverContent>
    </Popover>
  );
}

/** Up and down walk through the rows. */
function moveFocus(e: KeyboardEvent<HTMLDivElement>) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const rows = [...e.currentTarget.querySelectorAll<HTMLElement>('button')];
  const at = rows.indexOf(document.activeElement as HTMLElement);
  rows[(at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length]?.focus();
  e.preventDefault();
}

const row =
  'flex min-h-10 w-full shrink-0 items-center gap-3 rounded-[14px] px-3 text-left text-sm font-medium outline-none transition-colors hover:bg-[hsl(var(--on-surface)/0.06)] focus-visible:bg-[hsl(var(--on-surface)/0.08)] max-md:min-h-12 max-md:text-[15px]';

export function PanelLabel({ children }: { children: ReactNode }) {
  return <div className="px-3 pt-2 pb-1 text-[13px] text-muted-foreground">{children}</div>;
}

export function PanelSeparator() {
  return <div className="mx-3 my-1.5 h-px shrink-0 bg-[hsl(var(--outline-variant)/0.6)]" />;
}

/** One thing to pick. The tick's room is always there, so nothing shifts. */
export function PanelOption({
  label,
  checked,
  several = false,
  onClick,
}: {
  label: string;
  checked: boolean;
  /** More than one can be on. */
  several?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role={several ? 'checkbox' : 'radio'}
      aria-checked={checked}
      onClick={onClick}
      className={row}
    >
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <Check aria-hidden="true" className={cn('size-4 shrink-0', !checked && 'invisible')} />
    </button>
  );
}

/** A row that opens a longer list, with what is picked there. */
export function PanelLink({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={row}>
      <span className="shrink-0">{label}</span>
      <span className="min-w-0 flex-1 truncate text-right font-normal text-muted-foreground">{value}</span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
    </button>
  );
}

export function PanelAction({ label, disabled, onClick }: { label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={cn(row, 'disabled:opacity-40')}>
      {label}
    </button>
  );
}

/** The top of an opened list: its name, and the way back. */
export function PanelBack({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={`Back from ${label}`} onClick={onClick} className={row}>
      <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
      <span className="truncate">{label}</span>
    </button>
  );
}
