import * as React from 'react';

import { cn } from '@/lib/utils';

/**
 * The kit's multi-line field: a 20px-cornered box that tightens to 16px with
 * the ring on focus. `grow` keeps it one line at rest and opens it to about
 * four lines on focus (notes, memos), on the spatial spring.
 */
function Textarea({ className, id, name, grow, ...props }: React.ComponentProps<'textarea'> & { grow?: boolean }) {
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;
  return (
    <textarea
      id={fieldId}
      name={name ?? fieldId}
      data-slot="textarea"
      className={cn(
        // base — no padding/border-width change on focus so caret/placeholder
        // never shift. Focus highlight is an inset box-shadow instead.
        'flex field-sizing-content w-full resize-none rounded-[20px] border border-transparent',
        grow ? 'min-h-12 focus-visible:min-h-28' : 'min-h-20',
        'bg-[hsl(var(--surface-container-highest))] px-4 py-3 text-sm text-foreground',
        'placeholder:text-muted-foreground',
        // A caller that sets its own shape or fill (a bare title input, a
        // dense filter) keeps it on focus too.
        !/(^|\s)rounded-/.test(className ?? '') && 'focus-visible:rounded-selected',
        !/(^|\s)bg-/.test(className ?? '') &&
          'focus-visible:bg-[color-mix(in_oklab,hsl(var(--surface-container-highest)),hsl(var(--primary))_10%)]',
        'transition-[box-shadow,border-color,background-color,border-radius,min-height] duration-[var(--dur-spatial)] ease-spatial',
        'outline-none focus-visible:outline-none',
        'focus-visible:border-transparent focus-visible:shadow-[inset_0_0_0_2px_hsl(var(--primary))] focus-visible:hover:border-transparent',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'aria-invalid:border-destructive aria-invalid:focus-visible:border-transparent aria-invalid:focus-visible:shadow-[inset_0_0_0_2px_hsl(var(--destructive))]',
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
