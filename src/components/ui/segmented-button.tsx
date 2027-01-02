import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Exactly one value out of two to four, always with one picked: Day / Week /
 * Month, Expense / Income. The pick is a lifted tile that slides along the
 * track. Not for filters or places (`FilterTabs`, `PageTabs`) nor for how a
 * list is shown (`ViewMenu`): see DESIGN.md, "Choosing".
 */

export interface SegmentedOption<V extends string = string> {
  value: V;
  label: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface SegmentedButtonProps<V extends string = string> {
  value: V;
  options: SegmentedOption<V>[];
  onChange: (v: V) => void;
  /** sm = 36px (inline); md = 40px; lg = 44px (forms). */
  size?: 'sm' | 'md' | 'lg';
  /** Fill the container's width. */
  stretch?: boolean;
  className?: string;
  'aria-label'?: string;
}

const SIZE = { sm: 'h-7 px-3.5 text-[13px]', md: 'h-8 px-4 text-sm', lg: 'h-9 px-2 text-sm' };

/** The track, 4px around the pick so the tile clearly sits inside it. Tinted
 *  from the text colour, so it shows on any surface. */
export const segmentTrack = 'items-stretch rounded-[13px] bg-[hsl(var(--on-surface)/0.07)] p-1';

/** One segment. Stretched ones share the spare room evenly around their words,
 *  so a long label never spills out while a short one has space to spare. The
 *  tap area (`after:`) reaches over the track's padding. */
export const segment = (active: boolean, stretch = false) =>
  cn(
    'relative z-[1] inline-flex min-w-0 items-center justify-center gap-1.5 rounded-[9px] font-medium whitespace-nowrap outline-none',
    "after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']",
    'transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))]',
    stretch && 'flex-auto',
    active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
  );

export function SegmentedButton<V extends string = string>({
  value,
  options,
  onChange,
  size = 'md',
  stretch = false,
  className,
  ...props
}: SegmentedButtonProps<V>) {
  const track = React.useRef<HTMLDivElement>(null);
  const tile = React.useRef<HTMLSpanElement>(null);

  // The tile takes the picked button's place and width; it slides only when the
  // pick changes, never on the first paint or when the row itself resizes.
  React.useLayoutEffect(() => {
    const row = track.current;
    const pill = tile.current;
    if (!row || !pill) return;
    const place = (slide: boolean) => {
      const on = row.querySelector<HTMLElement>('[aria-pressed="true"]');
      pill.style.transitionDuration = slide ? '' : '0s';
      pill.style.opacity = on ? '1' : '0';
      if (!on) return;
      pill.style.width = `${on.offsetWidth}px`;
      pill.style.transform = `translateX(${on.offsetLeft}px)`;
    };
    place(pill.style.width !== '');
    let first = true;
    const ro = new ResizeObserver(() => {
      if (!first) place(false);
      first = false;
    });
    ro.observe(row);
    return () => ro.disconnect();
  }, [value, options.length]);

  return (
    <div
      ref={track}
      role="group"
      className={cn(segmentTrack, 'relative', stretch ? 'flex w-full' : 'inline-flex shrink-0', className)}
      {...props}
    >
      <span ref={tile} aria-hidden="true" className="segment-tile" />
      {options.map((opt) => {
        const active = opt.value === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(segment(active, stretch), SIZE[size])}
          >
            {Icon && <Icon className={size === 'sm' ? 'size-3.5' : 'size-4'} />}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
