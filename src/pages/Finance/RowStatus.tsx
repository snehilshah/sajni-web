import { differenceInCalendarDays, parseISO } from 'date-fns';

import { DateBadge } from '@/components/ui/state-chip';
import { cn } from '@/lib/utils';

/** Where a Recurring row stands. Only what needs the owner (due, not
 *  recorded, late) wears a chip; the rest is plain text, so the list stays
 *  calm: "Coming 21 days", "Paid 30 Nov", then a "Due 6 days" chip. */
export function RowStatus({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: 'neutral' | 'positive' | 'accent' | 'alert';
  className?: string;
  children: React.ReactNode;
}) {
  if (tone === 'accent' || tone === 'alert') {
    return (
      <DateBadge className={className} tone={tone}>
        {children}
      </DateBadge>
    );
  }
  return (
    <span
      className={cn(
        'inline-block text-xs font-medium whitespace-nowrap',
        tone === 'positive' ? 'text-[hsl(var(--color-complete))]' : 'text-muted-foreground',
        className,
      )}
    >
      {children}
    </span>
  );
}

/** "today", "tomorrow" or "6 days" until an ISO date (calendar days). */
export function daysUntil(iso: string): string {
  const n = differenceInCalendarDays(parseISO(iso), new Date());
  return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `${n} days`;
}
