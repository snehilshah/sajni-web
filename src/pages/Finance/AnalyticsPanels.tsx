import { format, parse, parseISO } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, Cell, LabelList, XAxis } from 'recharts';

import type { FinAnalytics } from '@/api';
import { Button } from '@/components/ui/button';
import { ChartContainer } from '@/components/ui/chart';
import { DateBadge } from '@/components/ui/state-chip';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { setSessionState } from '@/lib/sessionState';
import { useFinAnalyticsCategory } from '@/queries/finance';
import { FALL, RISE, Tile, dayDate, useCompactMoney } from './AnalyticsCharts';
import { Money, MoneySign } from './Money';

// The side panels of Finance → Analytics: a day's payments, and a category
// opened (from the API's finstats category report, so its figures add up to
// the category's row).

export type Panel = { kind: 'day'; day: number } | { kind: 'category'; id: number } | null;

export function AnalyticsPanel({ data, panel, onClose }: { data: FinAnalytics; panel: Panel; onClose: () => void }) {
  return (
    <Sheet open={panel !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full !max-w-md flex-col gap-0 p-0">
        {panel?.kind === 'day' && <DayPanel data={data} day={panel.day} />}
        {panel?.kind === 'category' && <CategoryPanel month={data.month} id={panel.id} />}
      </SheetContent>
    </Sheet>
  );
}

function PanelRow({
  tile,
  title,
  meta,
  figure,
}: {
  tile?: React.ReactNode;
  title: React.ReactNode;
  meta?: React.ReactNode;
  figure: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 py-2.5 [&+&]:border-t [&+&]:border-[hsl(var(--outline-variant)/0.5)]">
      {tile}
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm">{title}</span>
        {meta && <span className="truncate text-xs text-muted-foreground">{meta}</span>}
      </div>
      <span className="shrink-0 text-sm tabular-nums">{figure}</span>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <h4 className="mt-5 mb-1 text-xs font-medium text-muted-foreground">{children}</h4>;
}

function DayPanel({ data, day }: { data: FinAnalytics; day: number }) {
  const d = data.days[day - 1];
  const items = d?.items ?? [];
  return (
    <>
      <SheetHeader className="border-b border-border py-4 pr-14 pl-5">
        <SheetTitle className="text-left">{format(dayDate(data.month, day), 'EEEE d MMMM')}</SheetTitle>
        <p className="text-sm text-muted-foreground">
          {items.length} payment{items.length === 1 ? '' : 's'}, <Money value={d?.spent ?? 0} />
        </p>
      </SheetHeader>
      <div className="flex-1 overflow-y-auto px-5 pb-6">
        {items.map((it) => (
          <PanelRow
            key={it.id}
            tile={<Tile name={it.category} color={it.color} small />}
            title={
              <span className="inline-flex items-center gap-2">
                <span className="truncate">{it.title}</span>
                {it.recurring && <DateBadge>Recurring</DateBadge>}
              </span>
            }
            meta={[it.category, it.slate].filter(Boolean).join(', ')}
            figure={<Money value={it.amount} />}
          />
        ))}
      </div>
    </>
  );
}

function Change({ v }: { v: number }) {
  if (Math.abs(v) < 0.5) return <span className="text-muted-foreground">Same</span>;
  return (
    <span style={{ color: v > 0 ? RISE : FALL }}>
      <MoneySign>{v > 0 ? '+' : '−'}</MoneySign>
      <Money value={Math.abs(v)} />
    </span>
  );
}

function CategoryPanel({ month, id }: { month: string; id: number }) {
  const q = useFinAnalyticsCategory(month, id);
  const c = q.data;
  const compact = useCompactMoney();
  const navigate = useNavigate();
  const monthName = format(parse(month, 'yyyy-MM', new Date()), 'MMMM');
  const compare = c && !c.early && c.usual !== null;
  const bars = (c?.months ?? []).map((m) => ({
    ...m,
    label: format(parse(m.month, 'yyyy-MM', new Date()), 'MMM'),
  }));
  return (
    <>
      <SheetHeader className="border-b border-border py-4 pr-14 pl-5">
        <div className="flex items-start gap-3">
          <Tile name={c?.name ?? ' '} color={c?.color} />
          <div className="min-w-0">
            <SheetTitle className="truncate text-left">{c?.name ?? ' '}</SheetTitle>
            {c && (
              <p className="text-sm text-muted-foreground">
                {monthName} <Money value={c.spent} />
                {compare && (
                  <>
                    , {c.usual_basis} <Money value={c.usual ?? 0} />, <Change v={c.change ?? 0} />
                  </>
                )}
              </p>
            )}
          </div>
        </div>
      </SheetHeader>
      {!c ? (
        <div className="flex flex-col gap-3 p-5">
          <div className="h-32 animate-pulse rounded-xl bg-muted/40" />
          <div className="h-48 animate-pulse rounded-xl bg-muted/40" />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-5 pb-6">
          {bars.length > 1 && (
            <div className="mt-4">
              <ChartContainer height={130}>
                <BarChart data={bars} margin={{ top: 18, right: 0, left: 0, bottom: 0 }}>
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
                  <Bar dataKey="spent" radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false}>
                    {bars.map((b) => (
                      <Cell
                        key={b.month}
                        fill={c.color || 'hsl(var(--primary))'}
                        fillOpacity={b.month === c.month ? 1 : 0.4}
                      />
                    ))}
                    <LabelList
                      dataKey="spent"
                      position="top"
                      formatter={(v: unknown) => compact(Number(v))}
                      fill="hsl(var(--on-surface-variant))"
                      fontSize={11}
                    />
                  </Bar>
                </BarChart>
              </ChartContainer>
            </div>
          )}

          {c.places.length > 0 && (
            <>
              <Label>{compare ? 'What moved it' : 'Places'}</Label>
              {c.places.slice(0, 8).map((p) => (
                <PanelRow
                  key={p.name}
                  title={p.name}
                  meta={p.count > 0 ? `${p.count}× this month` : `none this month`}
                  figure={compare && p.change !== null ? <Change v={p.change} /> : <Money value={p.spent} />}
                />
              ))}
            </>
          )}

          <Label>
            {monthName}'s payments ({c.payments.length}
            {c.typical !== null && (
              <>
                , usually about <Money value={c.typical} />
              </>
            )}
            )
          </Label>
          {c.payments.map((t) => (
            <PanelRow
              key={t.id}
              title={
                <span className="inline-flex items-center gap-2">
                  <span className="truncate">{t.title}</span>
                  {t.recurring && <DateBadge>Recurring</DateBadge>}
                </span>
              }
              meta={[format(parseISO(t.date), 'd MMM'), t.slate].filter(Boolean).join(', ')}
              figure={<Money value={t.amount} />}
            />
          ))}

          {c.for_others > 0 && (
            <p className="mt-4 text-sm text-muted-foreground">
              Not counted: <Money value={c.for_others} /> paid for others ({c.for_others_count})
            </p>
          )}

          <Button
            variant="secondary"
            className="mt-5 w-full"
            onClick={() => {
              setSessionState('fin:txn:categories', [String(c.id)]);
              navigate('/finance/transactions');
            }}
          >
            See all in Transactions
          </Button>
        </div>
      )}
    </>
  );
}
