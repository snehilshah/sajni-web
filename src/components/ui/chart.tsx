import type { ReactElement, ReactNode } from 'react';
import { ResponsiveContainer } from 'recharts';

import { cn } from '@/lib/utils';

// Charts are Recharts (what shadcn charts wrap), themed here once: axis text
// in on-surface-variant, grid lines in outline-variant, no focus outlines on
// the SVG. Series take theme tokens (primary/secondary/tertiary) or a
// category's own colour; see DESIGN.md → Role.

export function ChartContainer({
  height,
  className,
  children,
}: {
  height: number;
  className?: string;
  children: ReactElement;
}) {
  return (
    <div
      style={{ height }}
      className={cn(
        'w-full min-w-0 text-xs',
        '[&_.recharts-cartesian-axis-tick_text]:fill-[hsl(var(--on-surface-variant))]',
        '[&_.recharts-cartesian-grid_line]:stroke-[hsl(var(--outline-variant)/0.45)]',
        '[&_.recharts-reference-line_line]:stroke-[hsl(var(--outline-variant))]',
        '[&_*]:outline-none',
        className,
      )}
    >
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

/** The card a chart's tooltip shows: a title row with its figure, then rows. */
export function ChartTooltipCard({
  title,
  figure,
  children,
}: {
  title: ReactNode;
  figure?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="max-w-72 min-w-52 rounded-xl border border-[hsl(var(--outline-variant)/0.6)] bg-[hsl(var(--surface-container-high))] px-3 py-2.5 text-xs text-[hsl(var(--on-surface))] shadow-lg">
      <div className="flex items-baseline justify-between gap-3 font-semibold">
        <span className="truncate">{title}</span>
        {figure && <span className="shrink-0 tabular-nums">{figure}</span>}
      </div>
      {children && <div className="mt-1.5 flex flex-col gap-1">{children}</div>}
    </div>
  );
}

/** A filled square for a bar series' key (DESIGN: bars get squares, lines a
 *  sample of their stroke). */
export function ChartSwatch({ color, className }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('inline-block size-2.5 shrink-0 rounded-[3px]', className)}
      style={{ background: color }}
    />
  );
}
