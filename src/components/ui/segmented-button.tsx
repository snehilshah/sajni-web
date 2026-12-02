import * as React from 'react';
import { Check } from '@/components/ui/icons';
import { cn } from '@/lib/utils';

/**
 * M3 Expressive Segmented Button.
 *
 *  ┌────────┬────────┐
 *  │ ✓ Day  │  Week  │
 *  └────────┴────────┘
 *
 * A connected row of options where exactly one is selected — the single-select
 * toggle from m3.material.io/components/segmented-buttons. Outlined pill body,
 * shared dividers, selected segment filled with the secondary container and an
 * optional leading check (M3 spec). Use for binary/short mode switches; for a
 * primary-action-plus-alternatives use `SplitButton` instead.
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
  /** sm = compact (h-8, inline toggles); md = standard control height (h-10). */
  size?: 'sm' | 'md';
  /** M3 shows a check on the selected segment; drop it where width is tight. */
  showCheck?: boolean;
  /** Fill the container width with equal-width segments (full-row M3 group). */
  stretch?: boolean;
  className?: string;
  'aria-label'?: string;
}

export function SegmentedButton<V extends string = string>({
  value,
  options,
  onChange,
  size = 'md',
  showCheck = true,
  stretch = false,
  className,
  ...props
}: SegmentedButtonProps<V>) {
  const compact = size === 'sm';
  const iconSize = compact ? 'size-3' : 'size-4';
  return (
    <div
      role="group"
      className={cn(
        // Connected row (Kit): segments sit apart by 3px, joined by tight
        // inner corners; the pick rounds out into a full pill
        // (secondary-container). Press squeezes.
        'items-stretch gap-[3px]',
        stretch ? 'flex w-full' : 'inline-flex shrink-0',
        className,
      )}
      {...props}
    >
      {options.map((opt, i) => {
        const active = opt.value === value;
        const edge =
          options.length === 1
            ? 'rounded-rest'
            : i === 0
              ? 'rounded-l-rest rounded-r-[8px]'
              : i === options.length - 1
                ? 'rounded-l-[8px] rounded-r-rest'
                : 'rounded-[8px]';
        const Icon = opt.icon;
        const showLeading = active && showCheck;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap',
              'transition-[background-color,color,border-radius,transform] duration-[var(--dur-spatial)] ease-spatial outline-none',
              'focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))]',
              'active:scale-[0.95]',
              active ? 'rounded-rest' : edge,
              stretch && 'flex-1',
              compact ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-sm',
              active
                ? 'bg-[hsl(var(--secondary-container))] text-[hsl(var(--on-secondary-container))]'
                : 'bg-[hsl(var(--surface-container-high))] text-muted-foreground hover:bg-[hsl(var(--surface-container-highest))] hover:text-foreground',
            )}
          >
            {showLeading ? (
              <Check className={iconSize} strokeWidth={2.5} />
            ) : Icon ? (
              <Icon className={iconSize} />
            ) : null}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
