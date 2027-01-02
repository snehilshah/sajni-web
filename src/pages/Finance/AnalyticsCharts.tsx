import { useMemo, useState, type ReactNode } from 'react';
import { format, getDay, parse, subMonths, parseISO } from 'date-fns';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
  type LabelProps,
  type TooltipContentProps,
} from 'recharts';
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent';

import type { FinAnalytics, FinAnalyticsDay } from '@/api';
import { ChartContainer, ChartSwatch, ChartTooltipCard } from '@/components/ui/chart';
import { hueVar } from '@/components/ui/hue-pill';
import { cn } from '@/lib/utils';
import { Money, MoneySign } from './Money';
import { CURRENCIES, useCurrency } from '@/lib/currency';

import { useFinancePrivacy } from './useFinancePrivacy';

// The charts of Finance → Analytics (the approved mock is
// finance/mocks/analytics-v2.html). Every figure comes from the API's
// finstats; these only draw it. Hover is a shortcut: every chart also opens
// its detail on click.

export const RISE = 'var(--task-sand)';
export const FALL = 'hsl(var(--color-complete))';
const REST = 'hsl(var(--on-surface-variant) / 0.45)';
const RECURRING = 'hsl(var(--tertiary))';
const THIS_LINE = 'hsl(var(--primary))';
const LAST_LINE = 'hsl(var(--on-surface-variant))';
type TipProps = TooltipContentProps<ValueType, NameType>;
const AXIS = { tickLine: false, axisLine: false, fontSize: 11 } as const;

export const dayDate = (month: string, day: number) =>
  parse(`${month}-${String(day).padStart(2, '0')}`, 'yyyy-MM-dd', new Date());

/** An axis figure: ₹850, ₹2.4k, ₹22k, ₹1.5L ($150k in dollars); blank in privacy mode. */
export function useCompactMoney() {
  const privacy = useFinancePrivacy();
  const currency = useCurrency();
  const { symbol } = CURRENCIES[currency];
  return (v: number) => {
    if (privacy) return '';
    const a = Math.abs(v);
    const s =
      a >= 1e5 && currency === 'INR'
        ? (a / 1e5).toFixed(1).replace(/\.0$/, '') + 'L'
        : a >= 1e3
          ? (a / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'k'
          : String(Math.round(a));
    return (v < 0 ? '−' : '') + symbol + s;
  };
}

/** A row's leading tile: the first letter on a tint of the category's colour
 *  (neutral when there's none), so the colour needs no pill in the text. */
export function Tile({ name, color, small }: { name: string; color?: string | null; small?: boolean }) {
  return (
    <span
      style={hueVar(color || 'hsl(var(--outline))')}
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center bg-[color-mix(in_oklab,var(--hue)_18%,transparent)] font-semibold text-[color-mix(in_oklab,var(--hue)_70%,hsl(var(--on-surface)))]',
        small ? 'size-7 rounded-lg text-[11px]' : 'size-9 rounded-[10px] text-[13px]',
      )}
    >
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}

/** A toggle in a section's header ("Show recurring"). */
export function Toggle({
  on,
  onChange,
  children,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={cn(
        'h-7 rounded-full border px-3 text-xs font-medium transition-colors',
        on
          ? 'border-transparent bg-[hsl(var(--secondary-container))] text-[hsl(var(--on-secondary-container))]'
          : 'border-[hsl(var(--outline-variant))] text-muted-foreground hover:bg-[hsl(var(--on-surface)/0.06)]',
      )}
    >
      {children}
    </button>
  );
}

function Key({
  color,
  line,
  dashed,
  children,
}: {
  color: string;
  line?: boolean;
  dashed?: boolean;
  children: ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {line ? (
        <span
          aria-hidden
          className="inline-block h-[3px] w-4 rounded-full"
          style={
            dashed
              ? { background: `repeating-linear-gradient(90deg, ${color} 0 4px, transparent 4px 7px)` }
              : { background: color }
          }
        />
      ) : (
        <ChartSwatch color={color} />
      )}
      {children}
    </span>
  );
}

// ── Day by day ──────────────────────────────────────────────────────────────

type Stack = { key: string; label: string; color: string };

/** The stack an item lands in: its category if among the top five everyday
 *  ones, else Rest; recurring payments are one Recurring block. */
function stackOf(it: FinAnalyticsDay['items'][number], top: Map<number, Stack>) {
  if (it.recurring) return 'recurring';
  return it.category_id !== null && top.has(it.category_id) ? `c${it.category_id}` : 'rest';
}

export function DayByDay({ data, onDay }: { data: FinAnalytics; onDay: (day: number) => void }) {
  const compact = useCompactMoney();
  const privacy = useFinancePrivacy();
  const [showRec, setShowRec] = useState(false);
  const [showLine, setShowLine] = useState(true);

  const top = useMemo(() => {
    const by = new Map<number, { name: string; color: string; v: number }>();
    for (const d of data.days)
      for (const it of d.items) {
        if (it.recurring || it.category_id === null || it.amount <= 0) continue;
        const c = by.get(it.category_id) ?? { name: it.category, color: it.color, v: 0 };
        c.v += it.amount;
        by.set(it.category_id, c);
      }
    return new Map(
      [...by.entries()]
        .sort((a, b) => b[1].v - a[1].v)
        .slice(0, 5)
        .map(([id, c]) => [id, { key: `c${id}`, label: c.name, color: c.color || REST }] as const),
    );
  }, [data.days]);

  const stacks: Stack[] = [
    ...(showRec ? [{ key: 'recurring', label: 'Recurring', color: RECURRING }] : []),
    ...top.values(),
    { key: 'rest', label: 'Rest', color: REST },
  ];
  const color = Object.fromEntries(stacks.map((s) => [s.key, s.color]));

  const rows = useMemo(
    () =>
      data.days.map((d, i) => {
        const r: Record<string, number | null> = { day: d.day };
        for (const it of d.items) {
          if (!showRec && it.recurring) continue;
          if (it.amount <= 0) continue;
          const k = stackOf(it, top);
          r[k] = (r[k] ?? 0) + it.amount;
        }
        const p = data.cumulative[i];
        r.run = p ? (showRec ? p.this : p.this_everyday) : null;
        r.last = p ? (showRec ? p.last : p.last_everyday) : null;
        return r;
      }),
    [data.days, data.cumulative, showRec, top],
  );
  const hasLast = data.cumulative.some((p) => p.last > 0);
  const lastName = format(subMonths(parseISO(`${data.month}-01`), 1), 'MMMM');

  const tip = ({ active, label }: TipProps) => {
    if (!active || label === undefined) return null;
    const day = data.days[Number(label) - 1];
    const items = day?.items.filter((it) => showRec || !it.recurring) ?? [];
    if (!items.length) return null;
    const total = items.reduce((s, it) => s + it.amount, 0);
    return (
      <ChartTooltipCard title={format(dayDate(data.month, day.day), 'EEE d MMM')} figure={<Money value={total} />}>
        {items.slice(0, 6).map((it) => (
          <div key={it.id} className="flex items-center gap-2">
            <ChartSwatch color={color[stackOf(it, top)] ?? REST} className="size-2" />
            <span className="min-w-0 flex-1 truncate">{it.title}</span>
            <Money value={it.amount} className="tabular-nums" />
          </div>
        ))}
        {items.length > 6 && <div className="text-muted-foreground">and {items.length - 6} more</div>}
      </ChartTooltipCard>
    );
  };

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-serif text-base font-semibold">Day by day</h3>
        <div className="flex gap-2">
          <Toggle on={showLine} onChange={setShowLine}>
            Running total
          </Toggle>
          <Toggle on={showRec} onChange={setShowRec}>
            Show recurring
          </Toggle>
        </div>
      </div>
      <div className="rounded-xl bg-card px-3 pt-4 pb-3">
        <ChartContainer height={280}>
          <ComposedChart
            data={rows}
            margin={{ top: 4, right: 4, left: 4, bottom: 0 }}
            onClick={(s) => s?.activeLabel !== undefined && onDay(Number(s.activeLabel))}
            className="cursor-pointer"
          >
            <CartesianGrid vertical={false} />
            <XAxis dataKey="day" {...AXIS} interval="preserveStartEnd" minTickGap={12} />
            <YAxis yAxisId="d" {...AXIS} width={privacy ? 8 : 44} tickFormatter={compact} />
            {showLine && (
              <YAxis yAxisId="r" orientation="right" {...AXIS} width={privacy ? 8 : 44} tickFormatter={compact} />
            )}
            <Tooltip cursor={{ fill: 'hsl(var(--on-surface) / 0.05)' }} content={tip} isAnimationActive={false} />
            {stacks.map((s, i) => (
              <Bar
                key={s.key}
                yAxisId="d"
                dataKey={s.key}
                stackId="a"
                fill={s.color}
                maxBarSize={22}
                radius={i === stacks.length - 1 ? [3, 3, 0, 0] : 0}
              />
            ))}
            {showLine && hasLast && (
              <Line
                yAxisId="r"
                dataKey="last"
                stroke={LAST_LINE}
                strokeOpacity={0.7}
                strokeDasharray="4 3"
                strokeWidth={1.5}
                dot={false}
                activeDot={false}
              />
            )}
            {showLine && (
              <Line
                yAxisId="r"
                dataKey="run"
                stroke={THIS_LINE}
                strokeWidth={2}
                dot={false}
                activeDot={false}
                connectNulls={false}
              />
            )}
          </ComposedChart>
        </ChartContainer>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs text-muted-foreground">
          {stacks.map((s) => (
            <Key key={s.key} color={s.color}>
              {s.label}
            </Key>
          ))}
          {showLine && (
            <Key color={THIS_LINE} line>
              Running total
            </Key>
          )}
          {showLine && hasLast && (
            <Key color={LAST_LINE} line dashed>
              {lastName}
            </Key>
          )}
        </div>
      </div>
    </section>
  );
}

// ── What changed ────────────────────────────────────────────────────────────

export function WhatChanged({ data, onCategory }: { data: FinAnalytics; onCategory: (id: number) => void }) {
  const compact = useCompactMoney();
  const moved = data.categories.filter((c) => c.change !== null && Math.abs(c.change) >= 1);
  const rows = [...moved]
    .sort((a, b) => Math.abs(b.change ?? 0) - Math.abs(a.change ?? 0))
    .slice(0, 8)
    .sort((a, b) => (b.change ?? 0) - (a.change ?? 0))
    .map((c) => ({ id: c.id, name: c.name, d: c.change ?? 0 }));
  if (!rows.length) return <p className="text-sm text-muted-foreground">Every category is where it usually is.</p>;
  const label = (p: LabelProps) => {
    const v = Number(p.value);
    // A falling bar's width runs left from zero: label its far (left) end.
    const a = Number(p.x),
      b = Number(p.x) + Number(p.width);
    const x = v < 0 ? Math.min(a, b) - 6 : Math.max(a, b) + 6;
    return (
      <text
        x={x}
        y={Number(p.y) + Number(p.height) / 2 + 4}
        textAnchor={v < 0 ? 'end' : 'start'}
        className="fill-[hsl(var(--on-surface-variant))] text-[11px]"
      >
        {compact(v) && (v > 0 ? '+' : '') + compact(v)}
      </text>
    );
  };
  return (
    <>
      <ChartContainer height={rows.length * 28 + 8}>
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 52, left: 0, bottom: 0 }}>
          <XAxis
            type="number"
            hide
            domain={[(m: number) => Math.min(0, m) * 2.2, (m: number) => Math.max(0, m) * 1.15]}
          />
          <YAxis type="category" dataKey="name" {...AXIS} width={110} interval={0} />
          <ReferenceLine x={0} />
          <Tooltip
            cursor={{ fill: 'hsl(var(--on-surface) / 0.05)' }}
            isAnimationActive={false}
            content={({ active, payload }: TipProps) => {
              const r = active ? (payload?.[0]?.payload as (typeof rows)[number] | undefined) : undefined;
              return r ? (
                <ChartTooltipCard
                  title={r.name}
                  figure={
                    <span style={{ color: r.d > 0 ? RISE : FALL }}>
                      <MoneySign>{r.d > 0 ? '+' : '−'}</MoneySign>
                      <Money value={Math.abs(r.d)} />
                    </span>
                  }
                />
              ) : null;
            }}
          />
          <Bar
            dataKey="d"
            radius={3}
            barSize={14}
            className="cursor-pointer"
            onClick={(e: { payload?: (typeof rows)[number] }) => e.payload?.id != null && onCategory(e.payload.id)}
          >
            {rows.map((r) => (
              <Cell key={r.name} fill={r.d > 0 ? RISE : FALL} />
            ))}
            <LabelList dataKey="d" content={label} />
          </Bar>
        </BarChart>
      </ChartContainer>
      {moved.length > rows.length && (
        <p className="text-xs text-muted-foreground">and {moved.length - rows.length} smaller changes, in Categories</p>
      )}
    </>
  );
}

// ── Categories donut ────────────────────────────────────────────────────────

export function CategoryDonut({
  data,
  active,
  onActive,
  onCategory,
}: {
  data: FinAnalytics;
  active: number | null;
  onActive: (i: number | null) => void;
  onCategory: (id: number) => void;
}) {
  const slices = data.categories.filter((c) => c.spent > 0);
  const total = slices.reduce((s, c) => s + c.spent, 0);
  const a = active !== null ? slices[active] : undefined;
  return (
    <div className="relative">
      <ChartContainer height={260}>
        <PieChart>
          <Pie
            data={slices}
            dataKey="spent"
            nameKey="name"
            innerRadius="64%"
            outerRadius="94%"
            paddingAngle={1.5}
            stroke="none"
            isAnimationActive={false}
            onMouseEnter={(_: unknown, i: number) => onActive(i)}
            onMouseLeave={() => onActive(null)}
            onClick={(_: unknown, i: number) => slices[i]?.id != null && onCategory(slices[i].id as number)}
            className="cursor-pointer"
          >
            {slices.map((c, i) => (
              <Cell
                key={`${c.id}-${c.name}`}
                fill={c.color || REST}
                opacity={active === null || active === i ? 1 : 0.35}
              />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div className="flex flex-col items-center">
          <span className="max-w-28 truncate text-xs text-muted-foreground">{a ? a.name : 'Spent'}</span>
          <Money value={a ? a.spent : total} className="font-serif text-lg font-semibold" />
          {a && <span className="text-xs text-muted-foreground">{Math.round(a.share)}%</span>}
        </div>
      </div>
    </div>
  );
}

// ── Spending calendar ───────────────────────────────────────────────────────

export function SpendingCalendar({ data, onDay }: { data: FinAnalytics; onDay: (day: number) => void }) {
  const compact = useCompactMoney();
  const [showRec, setShowRec] = useState(false);
  const vals = data.days.map((d) => (showRec ? d.spent : d.everyday));
  const max = Math.max(1, ...vals);
  const lead = (getDay(dayDate(data.month, 1)) + 6) % 7; // Monday first
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-serif text-base font-semibold">Spending calendar</h3>
        <Toggle on={showRec} onChange={setShowRec}>
          Show recurring
        </Toggle>
      </div>
      <div className="rounded-xl bg-card p-3">
        <div className="grid grid-cols-7 gap-1.5">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <div key={d} className="pb-1 text-center text-[11px] text-muted-foreground">
              {d}
            </div>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <div key={`x${i}`} />
          ))}
          {data.days.map((d, i) => {
            const v = vals[i];
            const future = data.current && d.day > data.day;
            const t = v > 0 ? Math.sqrt(v / max) : 0;
            const strong = t > 0.6;
            const shown = d.items.filter((it) => showRec || !it.recurring);
            return (
              <button
                key={d.day}
                type="button"
                disabled={future || !shown.length}
                onClick={() => onDay(d.day)}
                title={shown
                  .slice(0, 8)
                  .map((it) => it.title)
                  .join(', ')}
                className={cn(
                  'relative flex aspect-[1.45] flex-col justify-between rounded-lg p-1.5 text-left text-[11px] transition-[filter] enabled:hover:brightness-110',
                  future && 'opacity-40',
                )}
                style={{
                  background:
                    v > 0
                      ? `color-mix(in oklab, hsl(var(--primary)) ${Math.round(14 + 76 * t)}%, hsl(var(--surface-container-high)))`
                      : 'hsl(var(--surface-container-high))',
                  color: strong ? 'hsl(var(--on-primary))' : undefined,
                }}
              >
                <span className={strong ? '' : 'text-muted-foreground'}>{d.day}</span>
                <span className="self-end tabular-nums">{v >= 1 ? compact(v) : ''}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ── Small but often ─────────────────────────────────────────────────────────

export function SmallButOften({ data }: { data: FinAnalytics }) {
  const compact = useCompactMoney();
  const privacy = useFinancePrivacy();
  const pts = data.places.filter((p) => p.spent > 0 && p.avg > 0);
  // Name the three biggest and the two most frequent, so both corners read;
  // one that would sit on a name already chosen (close on both log scales)
  // is left to the tooltip.
  const named = new Set<string>();
  const near = (a: (typeof pts)[number], b: (typeof pts)[number]) =>
    Math.abs(Math.log10(a.avg) - Math.log10(b.avg)) < 0.2 && Math.abs(Math.log10(a.count) - Math.log10(b.count)) < 0.3;
  const chosen: typeof pts = [];
  for (const p of [
    ...[...pts].sort((a, b) => b.spent - a.spent).slice(0, 3),
    ...[...pts].sort((a, b) => b.count - a.count).slice(0, 2),
  ]) {
    if (named.has(p.name) || chosen.some((q) => near(p, q))) continue;
    chosen.push(p);
    named.add(p.name);
  }
  const maxCount = Math.max(2, ...pts.map((p) => p.count));
  const minAvg = Math.max(1, Math.min(...pts.map((p) => p.avg)));
  const maxAvg = Math.max(10, ...pts.map((p) => p.avg));
  const label = (p: LabelProps) => {
    const name = String(p.value ?? '');
    if (!named.has(name)) return null;
    const x = Number(p.x) + Number(p.width) + 4,
      y = Number(p.y) + Number(p.height) / 2 + 4;
    return (
      <text x={x} y={y} className="fill-[hsl(var(--on-surface-variant))] text-[11px]">
        {name.length > 18 ? name.slice(0, 17) + '…' : name}
      </text>
    );
  };
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h3 className="font-serif text-base font-semibold">Small but often</h3>
      <div className="rounded-xl bg-card px-3 pt-4 pb-3">
        <ChartContainer height={280}>
          <ScatterChart margin={{ top: 8, right: 64, left: 4, bottom: 14 }}>
            <CartesianGrid />
            <XAxis
              type="number"
              dataKey="count"
              scale="log"
              domain={[0.8, maxCount * 1.4]}
              ticks={[1, 2, 5, 10, 20, 50, 100].filter((t) => t <= maxCount * 1.4)}
              {...AXIS}
              label={{
                value: 'payments this month',
                position: 'insideBottom',
                offset: -10,
                className: 'fill-[hsl(var(--on-surface-variant))] text-[11px]',
              }}
            />
            <YAxis
              type="number"
              dataKey="avg"
              scale="log"
              domain={[minAvg * 0.7, maxAvg * 1.6]}
              {...AXIS}
              width={privacy ? 8 : 44}
              tickFormatter={compact}
            />
            <ZAxis type="number" dataKey="spent" range={[30, 700]} />
            <Tooltip
              cursor={false}
              isAnimationActive={false}
              content={({ active, payload }: TipProps) => {
                const p = active ? (payload?.[0]?.payload as (typeof pts)[number] | undefined) : undefined;
                return p ? (
                  <ChartTooltipCard title={p.name} figure={<Money value={p.spent} />}>
                    <span className="text-muted-foreground">
                      {p.count} payment{p.count === 1 ? '' : 's'}, about <Money value={p.avg} /> each
                    </span>
                  </ChartTooltipCard>
                ) : null;
              }}
            />
            <Scatter data={pts} isAnimationActive={false}>
              {pts.map((p) => (
                <Cell key={p.name} fill={p.color || REST} fillOpacity={0.8} />
              ))}
              <LabelList dataKey="name" content={label} />
            </Scatter>
          </ScatterChart>
        </ChartContainer>
      </div>
    </section>
  );
}
