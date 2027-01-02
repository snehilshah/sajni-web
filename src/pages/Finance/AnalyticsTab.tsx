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
// to a Recurring item) and everyday; the day chart, what made up the month,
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
      <div className="skeleton h-24 rounded-xl" />
      <div className="skeleton h-72 rounded-xl" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="skeleton h-40 rounded-xl" />
        <div className="skeleton h-40 rounded-xl" />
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
  const flow = data.flow;
  const everydaySub =
    compare && data.everyday_vs_usual !== null && Math.abs(data.everyday_vs_usual) >= 0.5 ? (
      <>
        <span style={{ color: data.everyday_vs_usual > 0 ? RISE : FALL }}>
          {data.everyday_vs_usual > 0 ? '▲' : '▼'} <Money value={Math.abs(data.everyday_vs_usual)} />
        </span>{' '}
        vs usual
      </>
    ) : undefined;

  return (
    <>
      <div className="flex flex-col gap-2">
        {flow.salary > 0 ? (
          <StatGroup className="grid-cols-2 md:grid-cols-5">
            <Stat
              label={flow.from_salary ? 'Salary' : 'Income'}
              value={<AnimatedMoney value={flow.salary} />}
              sub={
                flow.salary_to_come > 0 ? (
                  <>
                    <Money value={flow.salary_to_come} /> to come
                  </>
                ) : undefined
              }
            />
            <Stat
              label="Recurring"
              value={<AnimatedMoney value={flow.recurring} />}
              sub={
                flow.recurring_to_come > 0 ? (
                  <>
                    <Money value={flow.recurring_to_come} /> to come
                  </>
                ) : data.recurring_items.length ? (
                  `${paid} of ${data.recurring_items.length} paid`
                ) : undefined
              }
            />
            <Stat
              label="Yours to spend"
              value={<AnimatedMoney value={flow.to_spend} />}
              tone="primary"
              sub={flow.from_salary ? 'Salary less recurring' : 'Income less recurring'}
              className="col-span-2 md:col-span-1"
            />
            <Stat label="Everyday" value={<AnimatedMoney value={flow.everyday} />} sub={everydaySub} />
            <Stat
              label={data.current ? 'Left so far' : 'Left'}
              value={<AnimatedMoney value={flow.left} />}
              tone={flow.left < 0 ? 'destructive' : 'default'}
              sub={
                flow.to_spend > 0 && flow.left > 0
                  ? `${formatPercent((flow.left / flow.to_spend) * 100)} of yours to spend`
                  : undefined
              }
            />
          </StatGroup>
        ) : (
          <StatGroup className="grid-cols-1 md:grid-cols-3">
            <Stat label="Spent" value={<AnimatedMoney value={data.spent} />} tone="primary" />
            <Stat label="Recurring" value={<AnimatedMoney value={data.recurring} />} />
            <Stat label="Everyday" value={<AnimatedMoney value={data.everyday} />} sub={everydaySub} />
          </StatGroup>
        )}
        {(data.early || data.slate_spent > 0 || flow.other_income > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {data.early && (
              <DateBadge>Too early to compare: comparisons start on the {ordinal(data.compare_from)}</DateBadge>
            )}
            {flow.other_income > 0 && (
              <DateBadge>
                <Money value={flow.other_income} /> other income, not counted in Left
              </DateBadge>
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

      {data.made_up.top.length > 0 && <WhatMadeUp data={data} onDay={openDay} onCategory={openCategory} />}

      {compare && (
        <Section title="What changed" aside={`vs ${data.usual_basis}${byDay}`}>
          <div className="flex flex-col gap-2 rounded-xl bg-card p-4">
            <WhatChanged data={data} onCategory={openCategory} />
          </div>
        </Section>
      )}

      {slices.length > 0 && (
        <Section
          title="Categories"
          aside={
            <>
              <Money value={data.spent} /> with recurring
            </>
          }
        >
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

const ROW =
  '-mx-2 flex items-center gap-3 rounded-lg px-2 text-left hover:bg-[hsl(var(--on-surface)/0.04)] [&+&]:rounded-t-none [&+&]:border-t [&+&]:border-[hsl(var(--outline-variant)/0.5)]';

// What the month's everyday spending adds up to: the biggest payments (less
// their refunds; an unusual one says why), then everything smaller by
// category. The two cards add up to Everyday.
function WhatMadeUp({
  data,
  onDay,
  onCategory,
}: {
  data: FinAnalytics;
  onDay: (day: number) => void;
  onCategory: (id: number) => void;
}) {
  const m = data.made_up;
  return (
    <Section
      title="What made up the month"
      aside={
        <>
          <Money value={data.everyday} /> everyday
        </>
      }
    >
      <div className="grid items-start gap-4 lg:grid-cols-12">
        <div className={cn('rounded-xl bg-card px-4 py-1', m.rest_count > 0 ? 'lg:col-span-7' : 'lg:col-span-12')}>
          <CardTotal label={m.rest_count > 0 ? `Biggest ${m.top.length}` : 'Every payment'} value={m.top_total} />
          {m.top.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onDay(Number(t.date.slice(8, 10)))}
              className={cn(ROW, 'w-[calc(100%+1rem)] py-2')}
            >
              <Tile name={t.category} color={t.color} small />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{t.title}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {[format(parseISO(t.date), 'd MMM'), t.slate, t.reason].filter(Boolean).join(', ')}
                  {!!t.refunded && (
                    <>
                      , <Money value={t.refunded} /> refunded
                    </>
                  )}
                </span>
              </span>
              <Money value={t.amount} className="shrink-0 text-sm font-medium" />
            </button>
          ))}
        </div>
        {m.rest_count > 0 && (
          <div className="rounded-xl bg-card px-4 py-1 lg:col-span-5">
            <CardTotal label={`Everything smaller (${m.rest_count})`} value={m.rest} />
            {m.rest_categories.map((c) => (
              <button
                key={`${c.id}-${c.name}`}
                type="button"
                onClick={() => c.id !== null && onCategory(c.id)}
                className={cn(ROW, 'w-[calc(100%+1rem)] py-2')}
              >
                <Tile name={c.name} color={c.color} small />
                <span className="min-w-0 flex-1 truncate text-sm">
                  {c.name} <span className="text-xs text-muted-foreground">({c.count})</span>
                </span>
                <Money value={c.spent} className="shrink-0 text-sm" />
              </button>
            ))}
          </div>
        )}
      </div>
    </Section>
  );
}

function CardTotal({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[hsl(var(--outline-variant)/0.5)] py-2.5 text-xs text-muted-foreground">
      <span>{label}</span>
      <Money value={value} className="text-sm font-medium text-foreground" />
    </div>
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

// The last six months, newest first, from the salary down, with their average
// under them; a click opens the month.
function MonthByMonth({ data, onMonth }: { data: FinAnalytics; onMonth: (m: string) => void }) {
  const months = data.trend.slice(-6).reverse();
  const nowKey = useToday().slice(0, 7);
  const other = months.some((m) => m.other_income > 0);
  const figures = (m: Omit<NonNullable<FinAnalytics['average']>, 'basis'>) => (
    <>
      <td>
        <Money value={m.salary} />
      </td>
      <td>
        <Money value={m.recurring} />
      </td>
      <td>
        <Money value={m.to_spend} />
      </td>
      <td>
        <Money value={m.everyday} />
      </td>
      <td className={m.left < 0 ? 'text-destructive' : 'font-medium'}>
        <Money value={m.left} />
      </td>
      {other && (
        <td className="text-muted-foreground">
          <Money value={m.other_income} />
        </td>
      )}
    </>
  );
  return (
    <Section title="Month by month">
      <div className="overflow-x-auto rounded-xl bg-card px-2 py-1">
        <table className="w-full text-sm whitespace-nowrap tabular-nums">
          <thead>
            <tr className="text-xs text-muted-foreground [&>th]:px-2 [&>th]:py-2 [&>th]:text-right [&>th]:font-medium">
              <th className="!text-left">Month</th>
              <th>{data.flow.from_salary ? 'Salary' : 'Income'}</th>
              <th>Recurring</th>
              <th>Yours to spend</th>
              <th>Everyday</th>
              <th>Left</th>
              {other && <th>Other income</th>}
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr
                key={m.month}
                onClick={() => onMonth(m.month)}
                className={cn(
                  'cursor-pointer border-t border-[hsl(var(--outline-variant)/0.5)] first:border-t-0 hover:bg-[hsl(var(--on-surface)/0.04)] [&>td]:px-2 [&>td]:py-2 [&>td]:text-right',
                  m.month === data.month && 'bg-[hsl(var(--on-surface)/0.04)]',
                )}
              >
                <td className="!text-left">
                  {format(parse(m.month, 'yyyy-MM', new Date()), 'MMMM yyyy')}
                  {m.month === nowKey ? ', so far' : ''}
                </td>
                {/* A month still running: the flow counts what is to come. */}
                {figures(m.month === data.month ? data.flow : m)}
              </tr>
            ))}
            {data.average && (
              <tr className="border-t-2 border-[hsl(var(--outline-variant))] font-medium [&>td]:px-2 [&>td]:py-2.5 [&>td]:text-right">
                <td className="!text-left">{data.average.basis}</td>
                {figures(data.average)}
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
