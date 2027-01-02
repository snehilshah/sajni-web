import { Fragment, type ReactNode } from 'react';

import { softPick } from '@/components/ui/filter-tabs';
import { SlidersHorizontal } from '@/components/ui/icons';
import { PanelLabel, PanelOption, PanelSeparator, ToolPanel } from '@/components/ui/tool-panel';
import { cn } from '@/lib/utils';

// A small drawing of each layout, so you see what you'll get. `b` is the part
// you read first, `f` the rest.
const bar = (x: number, y: number, w: number, h = 3) => <rect x={x} y={y} width={w} height={h} rx={h / 2} />;
const block = (x: number, y: number, w: number, h: number) => <rect x={x} y={y} width={w} height={h} rx={2} />;
const DRAWING: Record<string, { b: ReactNode; f: ReactNode }> = {
  posters: {
    b: [4, 18.5, 33].map((x) => <Fragment key={x}>{block(x, 3, 11, 17)}</Fragment>),
    f: [4, 18.5, 33].map((x) => <Fragment key={x}>{bar(x, 24, 8)}</Fragment>),
  },
  list: {
    b: [3, 13, 23].map((y) => <Fragment key={y}>{block(5, y, 6, 7)}</Fragment>),
    f: [28, 22, 26].map((w, i) => <Fragment key={w}>{bar(15, 5 + i * 10, w)}</Fragment>),
  },
  table: {
    b: bar(5, 4, 38, 4),
    f: [14, 11, 13].map((w, i) => (
      <Fragment key={w}>
        {bar(5, 12 + i * 7, w)}
        {bar(23, 12 + i * 7, 8)}
        {bar(35, 12 + i * 7, 8)}
      </Fragment>
    )),
  },
  board: {
    b: [4, 18.5, 33].map((x) => <Fragment key={x}>{bar(x, 3, 11, 4)}</Fragment>),
    f: [
      [4, 10, 8],
      [4, 20, 8],
      [18.5, 10, 8],
      [33, 10, 8],
      [33, 20, 8],
    ].map(([x, y, h]) => <Fragment key={`${x}-${y}`}>{block(x, y, 11, h)}</Fragment>),
  },
  week: {
    b: bar(4, 3, 40, 4),
    f: [4, 14.5, 25, 35.5].map((x, i) => <Fragment key={x}>{block(x, 10, 8.5, [19, 11, 15, 8][i])}</Fragment>),
  },
  month: {
    b: bar(4, 3, 40, 4),
    f: [10, 17, 24].flatMap((y) =>
      [4, 12.4, 20.8, 29.2, 37.6].map((x) => <Fragment key={`${x}-${y}`}>{block(x, y, 6.4, 5)}</Fragment>),
    ),
  },
};

export interface ViewLayout<V extends string = string> {
  value: V;
  label: string;
  drawing: keyof typeof DRAWING;
}

/** One list of choices under the layouts: Sort by, Group by. */
export interface ViewChoice {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}

/**
 * The one place for how a page shows its things: the layout, then sorting and
 * grouping, then what to leave out. Always the last tool on the page's line,
 * always called "View". Which things are shown is `FilterMenu`, its twin.
 */
export function ViewMenu<V extends string>({
  layouts,
  layout,
  onLayout,
  choices = [],
  ticks = [],
  className,
}: {
  layouts?: ViewLayout<V>[];
  layout?: V;
  onLayout?: (value: V) => void;
  choices?: ViewChoice[];
  /** On or off: "Hide done". */
  ticks?: { label: string; checked: boolean; onChange: (checked: boolean) => void }[];
  className?: string;
}) {
  return (
    <ToolPanel icon={SlidersHorizontal} label="View" className={className}>
      {layouts && (
        <div role="radiogroup" aria-label="Layout" className="grid auto-cols-fr grid-flow-col gap-1">
          {layouts.map((l) => (
            <button
              key={l.value}
              type="button"
              role="radio"
              aria-checked={l.value === layout}
              onClick={() => onLayout?.(l.value)}
              className={cn(
                'flex flex-col items-center gap-1.5 rounded-[18px] pt-3 pb-2 text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                softPick(l.value === layout),
              )}
            >
              <svg viewBox="0 0 48 32" fill="currentColor" aria-hidden="true" className="h-8 w-12">
                {DRAWING[l.drawing].b}
                <g opacity={0.45}>{DRAWING[l.drawing].f}</g>
              </svg>
              {l.label}
            </button>
          ))}
        </div>
      )}
      {choices.map((c, i) => (
        <div key={c.label} role="radiogroup" aria-label={c.label}>
          {(layouts || i > 0) && <PanelSeparator />}
          <PanelLabel>{c.label}</PanelLabel>
          {c.options.map((o) => (
            <PanelOption
              key={o.value}
              label={o.label}
              checked={o.value === c.value}
              onClick={() => c.onChange(o.value)}
            />
          ))}
        </div>
      ))}
      {ticks.length > 0 && <PanelSeparator />}
      {ticks.map((t) => (
        <PanelOption key={t.label} label={t.label} checked={t.checked} several onClick={() => t.onChange(!t.checked)} />
      ))}
    </ToolPanel>
  );
}
