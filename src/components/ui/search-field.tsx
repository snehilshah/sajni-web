import * as React from 'react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Search, X } from '@/components/ui/icons';
import { Input } from '@/components/ui/input';

/**
 * The kit's search field (Android `SajniSearchField`): the icon and hint sit
 * inside, never a label above. A kit `Input` underneath, so it morphs pill →
 * card on focus with the ring and the fill lift; the icon takes the primary
 * tone while focused. Clearing is a small tonal button inset in the field,
 * its corners concentric with the field's (round on the pill, squarer on
 * the card). Esc clears too.
 *
 *   size  default 48px (page filters) · sm 36px (rails, headers)
 */
function SearchField({
  value,
  onValueChange,
  placeholder = 'Search',
  size = 'default',
  className,
  inputClassName,
  onKeyDown,
  ...props
}: Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'size'> & {
  value: string;
  onValueChange: (value: string) => void;
  size?: 'default' | 'sm';
  /** Classes for the wrapper (width, margins). */
  className?: string;
  /** Classes for the field itself (a fill that suits its surface). */
  inputClassName?: string;
}) {
  const sm = size === 'sm';
  return (
    <div data-slot="search-field" className={cn('group/search relative min-w-0', className)}>
      <Search
        aria-hidden
        className={cn(
          'pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within/search:text-primary',
          sm ? 'left-3 size-3.5' : 'left-4 size-4',
        )}
      />
      <Input
        type="search"
        aria-label={props['aria-label'] ?? placeholder}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (!e.defaultPrevented && e.key === 'Escape' && value) {
            e.preventDefault();
            e.stopPropagation();
            onValueChange('');
          }
        }}
        className={cn(
          // The browser's own clear (×) would double ours.
          '[&::-webkit-search-cancel-button]:appearance-none',
          sm ? 'h-9 pr-9 pl-8.5 text-sm' : 'pr-12 pl-11',
          inputClassName,
        )}
        {...props}
      />
      {value && (
        <Button
          variant="tonal"
          size="icon-xs"
          aria-label="Clear search"
          onClick={() => onValueChange('')}
          className={cn(
            'absolute top-1/2 -translate-y-1/2 active:scale-[0.88]',
            sm
              ? 'right-1.5 size-6 rounded-full group-focus-within/search:rounded-[10px]'
              : 'right-2 rounded-full group-focus-within/search:rounded-[8px]',
          )}
        >
          <X className={sm ? 'size-3' : 'size-3.5'} />
        </Button>
      )}
    </div>
  );
}

/**
 * A quiet tool beside a field (Android `FieldSideButton`): as tall as the
 * field, in its fill, so the row reads as one line (Transactions'
 * Categories). The label shows from md up; below that it's the icon.
 */
function FieldSideButton({
  className,
  label,
  children,
  ...props
}: React.ComponentProps<typeof Button> & { label?: string }) {
  return (
    <Button
      variant="outline"
      aria-label={label}
      title={label}
      className={cn(
        'h-12 min-w-12 shrink-0 bg-[hsl(var(--surface-container-highest))] px-3.5 text-muted-foreground hover:text-foreground md:px-5',
        className,
      )}
      {...props}
    >
      {children}
      {label && <span className="hidden md:inline">{label}</span>}
    </Button>
  );
}

export { FieldSideButton, SearchField };
