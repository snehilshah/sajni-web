import * as React from 'react';

import { cn } from '@/lib/utils';

/**
 * Kit toggle (M3 Expressive toggle button, like the Claude app's incognito
 * ghost): round while available, squeezes on press, settles into a filled
 * rounded square when on. In a `ToggleGroup` neighbours join: round outer
 * ends, tight 8px inner corners, 3px apart. Android: `ToggleButton` with
 * `ButtonGroupDefaults.connected*ButtonShapes()` (`Segmented.kt`).
 */
type Position = 'alone' | 'first' | 'middle' | 'last';

const REST: Record<Position, string> = {
  alone: 'rounded-rest',
  first: 'rounded-l-rest rounded-r-[8px]',
  middle: 'rounded-[8px]',
  last: 'rounded-l-[8px] rounded-r-rest',
};

export interface ToggleButtonProps extends Omit<React.ComponentProps<'button'>, 'onChange'> {
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  /** Where it sits in a group; set for you inside `ToggleGroup`. */
  position?: Position;
  size?: 'default' | 'sm';
}

export function ToggleButton({
  pressed,
  onPressedChange,
  position = 'alone',
  size = 'default',
  className,
  children,
  onClick,
  ...props
}: ToggleButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      data-slot="toggle-button"
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) onPressedChange(!pressed);
      }}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-2 font-medium whitespace-nowrap outline-none select-none',
        'transition-[background-color,color,border-radius,transform] duration-[var(--dur-spatial)] ease-spatial',
        'focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        'active:scale-[0.95] active:rounded-pressed',
        'disabled:pointer-events-none disabled:opacity-50',
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
        size === 'sm' ? 'h-9 min-w-9 px-2.5 text-xs' : 'h-11 min-w-11 px-3 text-sm',
        pressed
          ? 'rounded-selected bg-[hsl(var(--secondary-container))] text-[hsl(var(--on-secondary-container))]'
          : cn(
              REST[position],
              'bg-[hsl(var(--surface-container-high))] text-foreground hover:bg-[hsl(var(--surface-container-highest))]',
            ),
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/** Joins its `ToggleButton` (or `Button`-like) children into one connected row. */
export function ToggleGroup({ className, children, ...props }: React.ComponentProps<'div'>) {
  const items = React.Children.toArray(children).filter(React.isValidElement);
  return (
    <div role="group" className={cn('inline-flex items-center gap-[3px]', className)} {...props}>
      {items.map((child, i) => {
        const position: Position =
          items.length === 1 ? 'alone' : i === 0 ? 'first' : i === items.length - 1 ? 'last' : 'middle';
        return React.cloneElement(child as React.ReactElement<{ position?: Position }>, { position });
      })}
    </div>
  );
}
