import { cn } from '@/lib/utils';

/** Stands where something is about to appear, at its exact size, with a soft
 *  light sweeping across (`.skeleton` in index.css). */
function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="skeleton" className={cn('skeleton', className)} {...props} />;
}

export { Skeleton };
