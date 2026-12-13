import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionState } from '@/lib/sessionState';
import { addMonths, format, parse, parseISO } from 'date-fns';
import { ChevronLeft, ChevronRight } from '@/components/ui/icons';

import type { FinAnalytics } from '@/api';
import { useFinAnalytics } from '@/queries/finance';
import { Button } from '@/components/ui/button';
import { DateBadge } from '@/components/ui/state-chip';
import { cn } from '@/lib/utils';
import { AnimatedMoney } from './AnimatedMoney';
import {
  CategoryDonut,
  DayByDay,
  FALL,
  RISE,
  SmallButOften,
  SpendingCalendar,
  Tile,
  WhatChanged,
} from './AnalyticsCharts';
import { AnalyticsPanel, type Panel } from './AnalyticsPanels';
import { Money, MoneySign } from './Money';
import { RowStatus, daysUntil } from './RowStatus';
import { Stat, StatGroup } from './StatGroup';
import { useFinanceFormatters } from './useFinancePrivacy';
import { useToday } from '@/hooks/use-today';

// Finance → Analytics: one month at a time (approved mock:
// finance/mocks/analytics-v2.html). Spending splits into recurring (linked
// to a Recurring item) and everyday; the day chart, "out of the ordinary",
// the calendar and places look at everyday. Comparisons wait until the 5th
// (compare_from), when salary and the card bills are in. Figures come from
// the API's finstats, so the AI says the same thing.

const monthLabel = (m: string) => format(parse(m, 'yyyy-MM', new Date()), 'MMMM yyyy');

export default function AnalyticsTab({ enabled }: { enabled: boolean }) {
  // '' is "this month", so the default view stays live across midnight.
  const [month, setMonth] = useSessionState('fin:analytics:month', '');
  const q = useFinAnalytics(month, enabled);
  const data = q.data;
  const shown = data?.month ?? month;
  const go = (m: string) => setMonth(m === format(new Date(), 'yyyy-MM') ? '' : m);
  const step = (n: number) => {
    if (!shown) return;
    go(format(addMonths(parse(shown, 'yyyy-MM', new Date()), n), 'yyyy-MM'));
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-semibold">{shown ? monthLabel(shown) : ' '}</h2>
        <div className="-mr-2 flex items-center">
          <Button variant="ghost" size="icon" aria-label="Previous month" onClick={() => step(-1)} disabled={!data}>
            <ChevronLeft className="size-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next month"
            onClick={() => step(1)}
            disabled={!data || data.current}
          >
            <ChevronRight className="size-5" />
          </Button>
        </div>
      </div>
      {!data ? <Loading /> : <Report data={data} onMonth={go} />}
    </div>
  );
}

function Loading() {
  return (
    <div className="grid gap-4">
      <div className="h-24 animate-pulse rounded-xl bg-muted/40" />
      <div className="h-72 animate-pulse rounded-xl bg-muted/40" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-40 animate-pulse rounded-xl bg-muted/40" />
        <div className="h-40 animate-pulse rounded-xl bg-muted/40" />
      </div>
    </div>
  );
}

function ordinal(n: number) {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return n + s;
}

function Report({ data, onMonth }: { data: FinAnalytics; onMonth: (m: string) => void }) {
  const { formatPercent } = useFinanceFormatters();
  const [panel, setPanel] = useState<Panel>(null);
  const [activeSlice, setActiveSlice] = useState<number | null>(null);
  const openCategory = (id: number) => setPanel({ kind: 'category', id });
  const openDay = (day: number) => setPanel({ kind: 'day', day });

  // Compare only from the 5th, and only with earlier months to compare to.
  const compare = !data.early && data.base_months > 0;
  // A month still running compares to the same day; a finished one whole.
  const byDay = data.current ? ` by the ${ordinal(data.day)}` : '';
  const anySpend = data.days.some((d) => d.items.length > 0);
  const paid = data.recurring_items.filter((c) => c.state === 'paid').length;
  const slices = data.categories.filter((c) => c.spent > 0);

  return (
    <>
      <div className="flex flex-col gap-2">
        <StatGroup className="grid-cols-2 md:grid-cols-5">
          <Stat
            label="Spent"
            value={<AnimatedMoney value={data.spent} />}
            tone="primary"
            sub={
              compare && data.usual !== null ? (
                <>
                  {data.usual_basis}
                  {byDay} <Money value={data.usual} />
                </>
              ) : undefined
            }
          />
          <Stat
            label="Recurring"
            value={<AnimatedMoney value={data.recurring} />}
            sub={data.recurring_items.length ? `${paid} of ${data.recurring_items.length} paid` : undefined}
          />
          <Stat
            label="Everyday"
            value={<AnimatedMoney value={data.everyday} />}
            sub={
              compare && data.everyday_vs_usual !== null && Math.abs(data.everyday_vs_usual) >= 0.5 ? (
                <>
                  <span style={{ color: data.everyday_vs_usual > 0 ? RISE : FALL }}>
                    {data.everyday_vs_usual > 0 ? '▲' : '▼'} <Money value={Math.abs(data.everyday_vs_usual)} />
                  </span>{' '}
                  vs {data.usual_basis}
                </>
              ) : undefined
            }
          />
          <Stat label="Income" value={<AnimatedMoney value={data.income} />} />
          <Stat
            label="Saved"
            value={data.early ? '—' : <AnimatedMoney value={data.saved} />}
            tone={!data.early && data.saved < 0 ? 'destructive' : 'default'}
            sub={!data.early && data.rate !== null ? `${formatPercent(data.rate, 1)} of income` : undefined}
          />
        </StatGroup>
        {(data.early || data.slate_spent > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {data.early && (
              <DateBadge>Too early to compare: comparisons start on the {ordinal(data.compare_from)}</DateBadge>
            )}
            {data.slate_spent > 0 && (
              <DateBadge>
                <Money value={data.slate_spent} /> in slates, left out of comparisons
              </DateBadge>
            )}
          </div>
        )}
      </div>

      {anySpend && <DayByDay data={data} onDay={openDay} />}

      {(compare || data.standouts.length > 0 || data.big_line !== null) && (
        <div className={cn('grid gap-6', compare && 'lg:grid-cols-12')}>
          {compare && (
            <Section title="What changed" aside={`vs ${data.usual_basis}${byDay}`} className="lg:col-span-5">
              <div className="flex flex-col gap-2 rounded-xl bg-card p-4">
                <WhatChanged data={data} onCategory={openCategory} />
              </div>
            </Section>
          )}
          <Section
            title="Out of the ordinary"
            aside={data.standouts.length ? String(data.standouts.length) : undefined}
            className="lg:col-span-7"
          >
            <div className="flex flex-col rounded-xl bg-card px-4 py-1">
              {data.standouts.length === 0 && (
                <p className="py-3 text-sm text-muted-foreground">Nothing out of the ordinary.</p>
              )}
              {data.standouts.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => openDay(Number(t.date.slice(8, 10)))}
                  className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-[hsl(var(--on-surface)/0.04)] [&+&]:rounded-t-none [&+&]:border-t [&+&]:border-[hsl(var(--outline-variant)/0.5)]"
                >
                  <Tile name={t.category} color={t.color} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="inline-flex min-w-0 items-center gap-2 text-sm font-medium">
                      <span className="truncate">{t.title}</span>
                      {t.recurring && <DateBadge>Recurring</DateBadge>}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {format(parseISO(t.date), 'd MMM')}, {t.reason}
                    </span>
                  </span>
                  <Money value={t.amount} className="shrink-0 text-sm font-medium" />
                </button>
              ))}
              {data.big_line !== null && (
                <p className="border-t border-[hsl(var(--outline-variant)/0.5)] py-2.5 text-xs text-muted-foreground">
                  Big for you: <Money value={data.big_line} /> or more. Half your everyday spending of the last 90 days
                  was in payments this size or bigger.
                </p>
              )}
            </div>
          </Section>
        </div>
      )}

      {slices.length > 0 && (
        <Section title="Categories">
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="grid place-items-center rounded-xl bg-card p-4 lg:col-span-4">
              <div className="w-full max-w-72">
                <CategoryDonut data={data} active={activeSlice} onActive={setActiveSlice} onCategory={openCategory} />
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl bg-card px-2 py-1 lg:col-span-8">
              <table className="w-full text-sm tabular-nums">
                <thead>
                  <tr className="text-xs text-muted-foreground [&>th]:px-2 [&>th]:py-2 [&>th]:text-right [&>th]:font-medium">
                    <th className="!text-left">Category</th>
                    <th>{format(parseISO(`${data.month}-01`), 'MMMM')}</th>
                    {compare && (
                      <th>
                        {data.usual_basis}
                        {byDay}
                      </th>
                    )}
                    {compare && <th>Change</th>}
                    <th>Share</th>
                  </tr>
                </thead>
                <tbody>
                  {data.categories
                    .filter((c) => c.spent > 0 || (compare && (c.usual ?? 0) > 0))
                    .map((c) => {
                      const i = slices.indexOf(c);
                      return (
                        <tr
                          key={`${c.id}-${c.name}`}
                          onClick={() => c.id !== null && openCategory(c.id)}
                          onMouseEnter={() => setActiveSlice(i >= 0 ? i : null)}
                          onMouseLeave={() => setActiveSlice(null)}
                          className={cn(
                            'cursor-pointer border-t border-[hsl(var(--outline-variant)/0.5)] first:border-t-0 hover:bg-[hsl(var(--on-surface)/0.04)] [&>td]:px-2 [&>td]:py-2 [&>td]:text-right',
                            activeSlice === i && i >= 0 && 'bg-[hsl(var(--on-surface)/0.04)]',
                          )}
                        >
                          <td className="!text-left">
                            <span className="inline-flex items-center gap-2.5">
                              <Tile name={c.name} color={c.color} small />
                              {c.name}
                            </span>
                          </td>
                          <td>{c.spent ? <Money value={c.spent} /> : '—'}</td>
                          {compare && (
                            <td className="text-muted-foreground">{c.usual ? <Money value={c.usual} /> : '—'}</td>
                          )}
                          {compare && (
                            <td>
                              {c.change === null || Math.abs(c.change) < 0.5 ? (
                                <span className="text-muted-foreground">Same</span>
                              ) : (
                                <span style={{ color: c.change > 0 ? RISE : FALL }}>
                                  <MoneySign>{c.change > 0 ? '+' : '−'}</MoneySign>
                                  <Money value={Math.abs(c.change)} />
                                </span>
                              )}
                            </td>
                          )}
                          <td className="text-muted-foreground">{formatPercent(c.share)}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </Section>
      )}

      {data.recurring_items.length > 0 && <RecurringThisMonth data={data} />}

      {anySpend && (
        <div className="grid gap-6 lg:grid-cols-2">
          <SpendingCalendar data={data} onDay={openDay} />
          {data.places.length > 1 && <SmallButOften data={data} />}
        </div>
      )}

      {data.trend.length > 1 && <MonthByMonth data={data} onMonth={onMonth} />}

      <AnalyticsPanel data={data} panel={panel} onClose={() => setPanel(null)} />
    </>
  );
}

function Section({
  title,
  aside,
  className,
  children,
}: {
  title: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn('flex min-w-0 flex-col gap-3', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-serif text-base font-semibold">{title}</h3>
        {aside && <span className="text-xs text-muted-foreground">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

// This month's cycles of the Recurring items: a bar of what's paid out of
// what's expected, then one row each.
function RecurringThisMonth({ data }: { data: FinAnalytics }) {
  const navigate = useNavigate();
  const items = data.recurring_items;
  // A bill paid in parts and not done counts at its estimate until it's more.
  const figure = (c: FinAnalytics['recurring_items'][number]) =>
    c.state === 'part_paid' ? Math.max(c.paid ?? 0, c.amount) : (c.paid ?? c.amount);
  const expected = items.reduce((s, c) => s + figure(c), 0) || 1;
  const paid = items.reduce((s, c) => s + (c.paid ?? 0), 0);
  return (
    <Section
      title="Recurring this month"
      aside={
        <>
          <Money value={paid} /> of about <Money value={expected} />
        </>
      }
    >
      <div className="flex flex-col gap-3 rounded-xl bg-card p-4">
        <div className="flex h-3 overflow-hidden rounded-full bg-[hsl(var(--surface-container-highest))]">
          {items.map((c) => (
            <div
              key={`${c.id}-${c.due}`}
              title={c.name}
              className="h-full border-r-2 border-[hsl(var(--card))] last:border-r-0"
              style={{
                width: `${(figure(c) / expected) * 100}%`,
                background:
                  c.state === 'paid'
                    ? c.color || 'hsl(var(--primary))'
                    : c.state === 'part_paid'
                      ? `linear-gradient(to right, ${c.color || 'hsl(var(--primary))'} ${((c.paid ?? 0) / figure(c)) * 100}%, transparent 0)`
                      : 'transparent',
              }}
            />
          ))}
        </div>
        <div className="flex flex-col">
          {items.map((c) => (
            <button
              key={`${c.id}-${c.due}`}
              type="button"
              onClick={() => navigate('/finance/recurring')}
              className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-[hsl(var(--on-surface)/0.04)] [&+&]:rounded-t-none [&+&]:border-t [&+&]:border-[hsl(var(--outline-variant)/0.5)]"
            >
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <span className="truncate text-sm">{c.name}</span>
                {c.state === 'paid' && c.paid_on && (
                  <RowStatus tone="positive">Paid {format(parseISO(c.paid_on), 'd MMM')}</RowStatus>
                )}
                {c.state === 'part_paid' && (
                  <RowStatus>
                    <Money value={c.paid ?? 0} /> so far
                  </RowStatus>
                )}
                {c.state === 'to_come' && <RowStatus>Coming {daysUntil(c.due)}</RowStatus>}
                {c.state === 'not_recorded' && <RowStatus tone="alert">Not recorded</RowStatus>}
                {c.state === 'paid' && c.paid !== null && c.last !== null && Math.abs(c.paid - c.last) >= 1 && (
                  <DateBadge>
                    was <Money value={c.last} />
                  </DateBadge>
                )}
              </span>
              <Money value={figure(c)} className="shrink-0 text-sm" />
            </button>
          ))}
        </div>
      </div>
    </Section>
  );
}

// Fable's table: the last six months, newest first; a click opens the month.
function MonthByMonth({ data, onMonth }: { data: FinAnalytics; onMonth: (m: string) => void }) {
  const { formatPercent } = useFinanceFormatters();
  const months = data.trend.slice(-6).reverse();
  const nowKey = useToday().slice(0, 7);
  return (
    <Section title="Month by month">
      <div className="overflow-x-auto rounded-xl bg-card px-2 py-1">
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="text-xs text-muted-foreground [&>th]:px-2 [&>th]:py-2 [&>th]:text-right [&>th]:font-medium">
              <th className="!text-left">Month</th>
              <th>Income</th>
              <th>Recurring</th>
              <th>Everyday</th>
              <th>Saved</th>
              <th className="w-44">Rate</th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => {
              const running = m.month === nowKey;
              const early = running && new Date().getDate() < data.compare_from;
              return (
                <tr
                  key={m.month}
                  onClick={() => onMonth(m.month)}
                  className={cn(
                    'cursor-pointer border-t border-[hsl(var(--outline-variant)/0.5)] first:border-t-0 hover:bg-[hsl(var(--on-surface)/0.04)] [&>td]:px-2 [&>td]:py-2 [&>td]:text-right',
                    m.month === data.month && 'bg-[hsl(var(--on-surface)/0.04)]',
                    running && 'text-muted-foreground',
                  )}
                >
                  <td className="!text-left">
                    {format(parse(m.month, 'yyyy-MM', new Date()), 'MMMM yyyy')}
                    {running ? ', so far' : ''}
                  </td>
                  <td>
                    <Money value={m.income} />
                  </td>
                  <td>
                    <Money value={m.recurring} />
                  </td>
                  <td>
                    <Money value={m.everyday} />
                  </td>
                  <td className={!early && m.saved < 0 ? 'text-destructive' : undefined}>
                    {early ? '—' : <Money value={m.saved} />}
                  </td>
                  <td>
                    {early || m.rate === null ? (
                      '—'
                    ) : (
                      <span className="inline-flex items-center justify-end gap-2">
                        <span className="inline-block h-1.5 w-20 overflow-hidden rounded-full bg-[hsl(var(--surface-container-highest))]">
                          <span
                            className="block h-full rounded-full bg-[hsl(var(--color-complete))]"
                            style={{ width: `${Math.max(0, Math.min(100, m.rate))}%` }}
                          />
                        </span>
                        {formatPercent(m.rate, 1)}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
