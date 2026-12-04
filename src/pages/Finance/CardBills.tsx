import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, CreditCard } from '@/components/ui/icons';

import { finance, type FinCardBill, type FinCardBills, type FinTransaction } from '@/api';
import { DateBadge } from '@/components/ui/state-chip';
import { RowStatus, daysUntil } from './RowStatus';
import { SegmentedButton } from '@/components/ui/segmented-button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { Money, MoneySign } from './Money';
import { formatTxnDate } from './utils';

// Card bills are worked out on the server from each card's own rows
// (GET /finance/cards/bills): a cycle runs from one statement day to the
// next, the bill is what the card owed at the close, and the Salary → card
// transfer ticks it. They are not spending, so they stay out of "Out … a
// month".

const d = (iso: string) => format(parseISO(iso), 'd MMM');
const period = (b: FinCardBill) => `${d(b.start)}–${d(b.end)}`;
const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

/** Where a bill stands: a chip only when it needs paying (due, late);
 *  paid and nothing-to-pay are plain text (RowStatus). */
function BillBadge({ bill, className }: { bill: FinCardBill; className?: string }) {
  switch (bill.state) {
    case 'paid':
      return (
        <RowStatus className={className} tone="positive">
          Paid {bill.paid_on ? d(bill.paid_on) : ''}
        </RowStatus>
      );
    case 'late':
      return (
        <RowStatus className={className} tone="alert">
          Late, was due {d(bill.due_date)}
        </RowStatus>
      );
    case 'none':
      return <RowStatus className={className}>Nothing to pay</RowStatus>;
    default:
      return (
        <RowStatus className={className} tone="accent">
          Due {daysUntil(bill.due_date)}
        </RowStatus>
      );
  }
}

/** What's left when part is paid, else the bill. */
function BillAmount({ bill }: { bill: FinCardBill }) {
  if (bill.state !== 'paid' && bill.paid > 0 && bill.left > 0) {
    return (
      <>
        <Money value={bill.left} /> left
      </>
    );
  }
  return <Money value={bill.amount} />;
}

/** How a bill was covered: what the owner paid (transfers, POP's discount)
 *  and what refunds after the close took off it. */
function Covered({ bill, date }: { bill: FinCardBill; date?: boolean }) {
  const you = Math.round((bill.paid - bill.refunded) * 100) / 100;
  if (you <= 0) {
    return (
      <>
        Refunds <Money value={bill.refunded} />
      </>
    );
  }
  return (
    <>
      Paid <Money value={you} />
      {date && bill.state === 'paid' && bill.paid_on ? ` on ${d(bill.paid_on)}` : ''}, refunds{' '}
      <Money value={bill.refunded} />
    </>
  );
}

/** A card's latest bill as a Recurring row. */
export function CardBillRow({ card, onOpen }: { card: FinCardBills; onOpen: () => void }) {
  const bill = card.bills[0];
  if (!bill) return null;
  const sub =
    bill.refunded > 0 ? (
      <Covered bill={bill} date />
    ) : bill.state === 'paid' ? (
      `Paid ${bill.paid_on ? d(bill.paid_on) : ''}, next bill ${d(card.open?.bill_date ?? bill.bill_date)}`
    ) : bill.paid > 0 ? (
      <>
        Paid <Money value={bill.paid} /> of it
      </>
    ) : bill.partial ? (
      period(bill)
    ) : (
      `${period(bill)}, ${bill.entries} ${bill.entries === 1 ? 'entry' : 'entries'}`
    );
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="tap-highlight-none flex w-full items-center gap-3 rounded-xl bg-card p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))] md:p-4"
      >
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-md"
          style={{ background: (card.color || '#6b7280') + '20', color: card.color || undefined }}
        >
          <CreditCard className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{card.account} bill</div>
          <div className="mt-0.5 truncate text-xs text-muted-foreground">{sub}</div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-sm font-semibold whitespace-nowrap tabular-nums">
            <BillAmount bill={bill} />
          </div>
          <BillBadge bill={bill} className="mt-0.5" />
        </div>
      </button>
    </li>
  );
}

/** A card opened from Accounts or Recurring: what it owes, its bills and
 *  its transactions. `bill` opens one bill straight away. */
export function CardSheet({
  card,
  bill: initialBill,
  onClose,
}: {
  card: FinCardBills | null;
  bill?: FinCardBill | null;
  onClose: () => void;
}) {
  const open = card !== null;
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full !max-w-md flex-col gap-0 p-0">
        {card && (
          <CardSheetBody
            key={card.account_id + (initialBill?.bill_date ?? '')}
            card={card}
            initialBill={initialBill ?? null}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function CardSheetBody({ card, initialBill }: { card: FinCardBills; initialBill: FinCardBill | null }) {
  const [view, setView] = useState<'bills' | 'txns'>('bills');
  const [bill, setBill] = useState<FinCardBill | null>(initialBill);
  const latest = card.bills[0];
  const due = latest && (latest.state === 'due' || latest.state === 'late') ? latest.left : 0;
  const soFar = Math.max(0, card.owed - due);
  const duePct = card.owed > 0 ? Math.min(100, (due / card.owed) * 100) : 0;

  return (
    <>
      <SheetHeader className="border-b border-border px-5 py-4">
        <div className="flex items-center gap-3">
          {bill ? (
            <button
              type="button"
              onClick={() => setBill(null)}
              aria-label="Back to the card"
              className="grid size-10 shrink-0 place-items-center rounded-lg bg-card outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))]"
            >
              <ChevronLeft className="size-5" />
            </button>
          ) : (
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-lg"
              style={{ background: (card.color || '#6b7280') + '20', color: card.color || undefined }}
            >
              <CreditCard className="size-5" />
            </span>
          )}
          <div className="min-w-0">
            <SheetTitle className="truncate text-left">{bill ? `${card.account} bill` : card.account}</SheetTitle>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {bill
                ? `${period(bill)}, due ${format(parseISO(bill.due_date), 'd MMM yyyy')}`
                : card.statement_day
                  ? `Bill on the ${ordinal(card.statement_day)}${card.due_day ? `, due the ${ordinal(card.due_day)}` : ''}`
                  : 'Set its statement day to see bills'}
            </div>
          </div>
        </div>
      </SheetHeader>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-4">
        {bill ? (
          <BillDetail card={card} bill={bill} />
        ) : (
          <>
            <div>
              <div className="text-xs text-muted-foreground">You owe</div>
              <div className="font-serif text-3xl font-semibold tabular-nums">
                <Money value={Math.max(0, card.owed)} />
              </div>
              {card.owed > 0 && card.statement_day > 0 && (
                <>
                  <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-muted">
                    <div className="bg-[hsl(var(--error)/0.75)]" style={{ width: `${duePct}%` }} />
                    <div className="flex-1 bg-[hsl(var(--primary)/0.6)]" />
                  </div>
                  <div className="mt-1.5 flex justify-between gap-3 text-xs text-muted-foreground">
                    <span>
                      {latest && due > 0 ? (
                        <>
                          Bill ({period(latest)}) <Money value={due} />
                        </>
                      ) : (
                        'No bill waiting'
                      )}
                    </span>
                    <span>
                      Since {card.open ? d(card.open.start) : ''} <Money value={soFar} />
                    </span>
                  </div>
                </>
              )}
            </div>

            {card.statement_day > 0 && (
              <dl className="flex flex-col gap-0.5 overflow-hidden rounded-xl text-sm">
                {latest && (
                  <Row label="Bill due">
                    {d(latest.due_date)},{' '}
                    {latest.state === 'paid'
                      ? 'paid'
                      : latest.state === 'none'
                        ? 'nothing to pay'
                        : latest.paid > 0
                          ? 'part paid'
                          : latest.state === 'late'
                            ? 'late'
                            : 'not paid'}
                  </Row>
                )}
                {card.open && (
                  <Row label="Next bill so far">
                    <Money value={card.open.amount} />, {card.open.entries}{' '}
                    {card.open.entries === 1 ? 'entry' : 'entries'}
                  </Row>
                )}
              </dl>
            )}

            <SegmentedButton
              value={view}
              onChange={setView}
              stretch
              size="sm"
              aria-label="Bills or transactions"
              options={[
                { value: 'bills', label: 'Bill history' },
                { value: 'txns', label: 'Transactions' },
              ]}
            />
            {view === 'bills' ? (
              card.bills.length === 0 ? (
                <p className="text-sm text-muted-foreground">No bills yet</p>
              ) : (
                <ul className="flex flex-col gap-0.5 overflow-hidden rounded-xl">
                  {card.bills.map((b) => (
                    <li key={b.bill_date}>
                      <button
                        type="button"
                        onClick={() => setBill(b)}
                        className="flex w-full items-center gap-3 bg-card px-3 py-2.5 text-left outline-none hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-sm">{format(parseISO(b.bill_date), 'MMMM yyyy')}</div>
                          <div className="text-xs text-muted-foreground">
                            {b.partial ? 'Before the card was in Sajni' : period(b)}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-sm whitespace-nowrap tabular-nums">
                            <BillAmount bill={b} />
                          </div>
                          <BillBadge bill={b} className="mt-0.5" />
                        </div>
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                      </button>
                    </li>
                  ))}
                </ul>
              )
            ) : (
              <Entries accountId={card.account_id} />
            )}
          </>
        )}
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-md bg-card px-3 py-2.5">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="text-right tabular-nums">{children}</dd>
    </div>
  );
}

function BillDetail({ card, bill }: { card: FinCardBills; bill: FinCardBill }) {
  return (
    <>
      <div>
        <div className="font-serif text-3xl font-semibold tabular-nums">
          <Money value={bill.amount} />
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <BillBadge bill={bill} />
          {bill.refunded > 0 ? (
            <span>
              <Covered bill={bill} />
              {bill.state !== 'paid' && (
                <>
                  , <Money value={bill.left} /> left
                </>
              )}
            </span>
          ) : (
            bill.state !== 'paid' &&
            bill.paid > 0 && (
              <span>
                <Money value={bill.paid} /> paid, <Money value={bill.left} /> left
              </span>
            )
          )}
        </div>
      </div>
      {bill.partial ? (
        <p className="text-sm text-muted-foreground">
          This bill's cycle began before {card.account} was in Sajni, so only its amount and payment are known.
        </p>
      ) : (
        <>
          <dl className="flex flex-col gap-0.5 overflow-hidden rounded-xl text-sm">
            <Row label={`Your spends (${bill.spend_count})`}>
              <Money value={bill.spends} />
            </Row>
            {bill.others_count > 0 && (
              <Row label={`Paid for others (${bill.others_count})`}>
                <Money value={bill.for_others} />
              </Row>
            )}
            {bill.cashback_count > 0 && (
              <Row label={`Cashback (${bill.cashback_count})`}>
                <span className="text-[hsl(var(--color-complete))]">
                  −<Money value={bill.cashback} />
                </span>
              </Row>
            )}
            {bill.refund_count > 0 && (
              <Row label={`Refunds (${bill.refund_count})`}>
                −<Money value={bill.refunds} />
              </Row>
            )}
            {Math.abs(bill.other) >= 0.01 && (
              <Row label="Other">
                <Money value={bill.other} />
              </Row>
            )}
            {Math.abs(bill.carried) >= 0.01 && (
              <Row label={bill.carried > 0 ? 'Left from the last bill' : 'Credit from before'}>
                <Money value={bill.carried} />
              </Row>
            )}
            <Row label="Bill">
              <span className="font-semibold">
                <Money value={bill.amount} />
              </span>
            </Row>
          </dl>
          <Entries accountId={card.account_id} from={bill.start} to={bill.end} />
        </>
      )}
    </>
  );
}

/** The card's rows, latest first: a bill's cycle, or the latest 100. */
function Entries({ accountId, from, to }: { accountId: number; from?: string; to?: string }) {
  const q = useQuery({
    queryKey: ['finance', 'transactions', { account_id: accountId, from, to, limit: from ? 1000 : 100 }],
    queryFn: () => finance.listTransactions({ account_id: accountId, from, to, limit: from ? 1000 : 100 }),
  });
  const rows = q.data ?? [];
  if (q.isLoading) return <div className="py-4 text-center text-xs text-muted-foreground">Loading…</div>;
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">Nothing yet</p>;
  return (
    <ul className="flex flex-col gap-0.5 overflow-hidden rounded-xl">
      {rows.map((t) => (
        <EntryRow key={t.id} t={t} />
      ))}
    </ul>
  );
}

const credit = (t: FinTransaction) =>
  t.type === 'income' ||
  t.type === 'refund' ||
  t.type === 'transfer_in' ||
  t.type === 'lend_repayment' ||
  t.type === 'borrow';

function EntryRow({ t }: { t: FinTransaction }) {
  const splits = t.splits ?? (t.split ? [t.split] : []);
  const shares = splits.reduce((s, x) => s + x.share, 0);
  const charge = t.amount + shares;
  return (
    <li className="flex items-center gap-3 bg-card px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="truncate text-sm">{t.description || t.category_name || 'Transaction'}</span>
          {splits.map((s) => (
            <DateBadge key={s.lend_id} tone="accent">
              {s.borrower} <Money value={s.share} />
            </DateBadge>
          ))}
          {t.type === 'lend' && t.lend_borrower && <DateBadge tone="accent">For {t.lend_borrower}</DateBadge>}
        </div>
        <div className="text-xs text-muted-foreground">
          {formatTxnDate(t.txn_at)}
          {splits.length > 0 && (
            <>
              , your part <Money value={t.amount} />
            </>
          )}
        </div>
      </div>
      <span
        className={cn(
          'shrink-0 text-sm whitespace-nowrap tabular-nums',
          credit(t) && 'text-[hsl(var(--color-complete))]',
        )}
      >
        <MoneySign>{credit(t) ? '+' : ''}</MoneySign>
        <Money value={charge} />
      </span>
    </li>
  );
}
