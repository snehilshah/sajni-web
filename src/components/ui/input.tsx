import * as React from 'react';
import { Input as InputPrimitive } from '@base-ui/react/input';

import { cn } from '@/lib/utils';

/**
 * The kit's text field (DESIGN.md → Kit): label above (a `Label`), a 48px
 * pill at rest, a 16px card on focus with a drawn 2px ring; an optional
 * `focusPlaceholder` swaps in a fuller hint while focused. The focus ring is
 * an inset box-shadow so padding/border never change and nothing shifts.
 */
function Input({
  className,
  type,
  id,
  name,
  placeholder,
  focusPlaceholder,
  onFocus,
  onBlur,
  ...props
}: React.ComponentProps<'input'> & {
  /** A fuller hint shown while the field is focused (Kit hint swap). */
  focusPlaceholder?: string;
}) {
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;
  const [focused, setFocused] = React.useState(false);
  return (
    <InputPrimitive
      type={type}
      id={fieldId}
      name={name ?? fieldId}
      data-slot="input"
      placeholder={focused && focusPlaceholder ? focusPlaceholder : placeholder}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      className={cn(
        // base
        // Filled tonal field (DESIGN.md): one step above its surface, no
        // outline at rest or on hover; focus is the only ring (a state).
        // Kit field: a pill at rest that morphs into a 16px card on focus,
        // the ring drawn in and the tone lifted a step toward primary. Size
        // and position never change on focus (no layout shift).
        'flex h-12 w-full min-w-0 rounded-rest border border-transparent',
        'bg-[hsl(var(--surface-container-highest))] px-4 py-2.5 text-sm text-foreground',
        'placeholder:text-muted-foreground',
        // A caller that sets its own shape or fill (a bare title input, a
        // dense filter) keeps it on focus too.
        !/(^|\s)rounded-/.test(className ?? '') && 'focus-visible:rounded-selected',
        !/(^|\s)bg-/.test(className ?? '') &&
          'focus-visible:bg-[color-mix(in_oklab,hsl(var(--surface-container-highest)),hsl(var(--primary))_10%)]',
        // transitions
        'transition-[box-shadow,border-color,background-color,border-radius] duration-[var(--dur-spatial)] ease-spatial',
        'outline-none focus-visible:outline-none',
        // hover (state layer)
        'hover:border-transparent',
        // focus — single 2px inset ring sits flush against the existing
        // 1px outline border. Keeping the border color stable (not flipping
        // to --primary) prevents the double-line look the previous combo
        // produced where both border AND inset shadow ended up visible.
        'focus-visible:border-transparent focus-visible:shadow-[inset_0_0_0_2px_hsl(var(--primary))] focus-visible:hover:border-transparent',
        // file input bits
        'file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground',
        // disabled
        'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
        // invalid
        'aria-invalid:border-destructive aria-invalid:focus-visible:border-transparent aria-invalid:focus-visible:shadow-[inset_0_0_0_2px_hsl(var(--destructive))]',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
