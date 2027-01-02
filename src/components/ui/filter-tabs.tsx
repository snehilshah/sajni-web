import { useRef } from 'react';

import { useEdgeFade } from '@/hooks/use-edge-fade';
import { cn } from '@/lib/utils';

/** The soft fill of "you are here" and "this filter is on": page tabs, filters,
 *  the open View button. The sidebar uses the same idea. */
export const softPick = (active: boolean) =>
  active
    ? 'bg-[hsl(var(--on-surface)/0.09)] text-foreground'
    : 'text-muted-foreground hover:bg-[hsl(var(--on-surface)/0.05)] hover:text-foreground';

export interface FilterTab<V extends string = string> {
  value: V;
  label: string;
  count?: number;
}

/**
 * What a list shows: words with a count, the chosen ones softly filled. Several
 * can be on at once; "All" clears them. To set one value, use
 * `SegmentedButton`: see DESIGN.md, "Choosing".
 */
export function FilterTabs<V extends string>({
  filters,
  total,
  chosen,
  onToggle,
  onClear,
  className,
  ...props
}: {
  filters: FilterTab<V>[];
  /** Everything there is, shown on "All". */
  total?: number;
  chosen: ReadonlySet<V>;
  onToggle: (value: V) => void;
  onClear: () => void;
  className?: string;
  'aria-label'?: string;
}) {
  const row = useRef<HTMLDivElement>(null);
  const fade = useEdgeFade(row);
  return (
    <div
      ref={row}
      style={fade}
      role="group"
      className={cn('no-scrollbar flex min-w-0 items-center gap-0.5 overflow-x-auto', className)}
      {...props}
    >
      <Tab label="All" count={total} active={chosen.size === 0} onClick={onClear} />
      {filters.map((f) => (
        <Tab
          key={f.value}
          label={f.label}
          count={f.count}
          active={chosen.has(f.value)}
          onClick={() => onToggle(f.value)}
        />
      ))}
    </div>
  );
}

function Tab({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count?: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[11px] px-3 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
        softPick(active),
      )}
    >
      {label}
      {count !== undefined && <span className="text-[13px] font-normal tabular-nums opacity-80">{count}</span>}
    </button>
  );
}
