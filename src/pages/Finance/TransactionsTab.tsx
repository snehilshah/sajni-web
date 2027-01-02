import { useEffect, useMemo, useState } from 'react';
import { argbFromHex, Hct, hexFromArgb } from '@material/material-color-utilities';
import { useTheme } from '@/theme/ThemeProvider';
import { useSessionState } from '@/lib/sessionState';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { format, parseISO, startOfWeek, endOfWeek, endOfMonth } from 'date-fns';
import { toast } from 'sonner';
import { Plus, X, Check, Wallet } from '@/components/ui/icons';

import {
  finance,
  type FinAccount,
  type FinCategory,
  type FinLend,
  type FinSlate,
  type FinTransaction,
  type TxnKind,
} from '@/api';
import { failureText } from '@/lib/errors';
import { confirmDialog } from '@/lib/confirm';
import { Button } from '@/components/ui/button';
import { FilterMenu, type FilterSection } from '@/components/ui/filter-menu';
import { SearchField } from '@/components/ui/search-field';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { cardClass, CardAccent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { Money } from './Money';
import { formatMoney, txnAtToParts, formatTxnTime, toPaise, fromPaise, sumMoney } from './utils';
import { RowsSkeleton } from './Skeletons';
import CategoryManager from './CategoryManager';
import { TXN_TYPES } from './txnTypes';
import TransactionDialog, { txnSplits } from './TransactionDialog';
import SlateDialog from './SlateDialog';
import { EditLendDialog, EditRepaymentDialog, paymentFromTxn, type Payment } from './LendsTab';
import { useToday } from '@/hooks/use-today';
import { useOnChange } from '@/hooks/use-on-change';

// Mirror the server-side tag parser (links.go tagRe): #tag, first char a
// letter/number/_, then letters/numbers/_-/; trailing -/_ trimmed; lowered.
const HASHTAG_RE = /(?:^|[^\w&])#([\p{L}\p{N}_][\p{L}\p{N}_\-/]*)/gu;

function extractHashtags(s: string): string[] {
  if (!s) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const m of s.matchAll(HASHTAG_RE)) {
    const tag = m[1].toLowerCase().replace(/^[-/_]+|[-/_]+$/g, '');
    if (tag && !seen.has(tag)) {
      seen.add(tag);
      out.push(tag);
    }
  }
  return out;
}

interface Tally {
  spent: number;
  earned: number;
  lent: number;
  returned: number;
}
interface Bucket extends Tally {
  key: string;
}
interface DayBucket extends Bucket {
  items: FinTransaction[];
  /** Attached to the latest day of a week/month, and only once that period
   *  has closed — a part-week total invites comparison against whole ones. */
  week?: Tally;
  month?: Tally;
}
interface WeekBucket extends Bucket {
  days: DayBucket[];
}
interface MonthBucket extends Bucket {
  weeks: WeekBucket[];
}

// Days, newest first. Week and month totals ride on the latest day of their
// period rather than living in their own header bands — the periods nest, but
// the reader only ever needs one line of totals per day.
function buildLedger(txns: FinTransaction[], today: string): DayBucket[] {
  const months = new Map<string, MonthBucket>();

  for (const t of txns) {
    // A transfer's two legs cancel out; counting both would double every
    // total. The out-leg carries the pair.
    // Money back from an investment has no out-leg, so it stays.
    if (t.type === 'transfer_in' && !t.investment_id) continue;
    const day = txnAtToParts(t.txn_at).date; // IST calendar day
    const monday = format(startOfWeek(parseISO(day), { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const monthKey = day.slice(0, 7);

    let m = months.get(monthKey);
    if (!m) {
      m = { key: monthKey, spent: 0, earned: 0, lent: 0, returned: 0, weeks: [] };
      months.set(monthKey, m);
    }
    let w = m.weeks.find((x) => x.key === monday);
    if (!w) {
      w = { key: monday, spent: 0, earned: 0, lent: 0, returned: 0, days: [] };
      m.weeks.push(w);
    }
    let d = w.days.find((x) => x.key === day);
    if (!d) {
      d = { key: day, spent: 0, earned: 0, lent: 0, returned: 0, items: [] };
      w.days.push(d);
    }

    d.items.push(t);
    // Tallies accumulate in paise (exact) and convert back below.
    const paise = toPaise(t.amount);
    // A split bill's own amount is the user's part; everyone else's share
    // is lent. A refund nets off spending; a forgiven lend is spending.
    const share = txnSplits(t).reduce((p, sp) => p + toPaise(sp.share), 0);
    for (const b of [m, w, d] as Tally[]) {
      if (t.type === 'expense' || t.type === 'writeoff') b.spent += paise;
      if (t.type === 'refund') b.spent -= paise;
      if (t.type === 'income') b.earned += paise;
      if (t.type === 'lend') b.lent += paise;
      if (t.type === 'lend_repayment') b.returned += paise;
      b.lent += share;
    }
  }

  const toRupees = (b: Tally) => {
    b.spent = fromPaise(b.spent);
    b.earned = fromPaise(b.earned);
    b.lent = fromPaise(b.lent);
    b.returned = fromPaise(b.returned);
  };
  for (const m of months.values()) {
    toRupees(m);
    for (const w of m.weeks) {
      toRupees(w);
      w.days.forEach(toRupees);
    }
  }

  const out: DayBucket[] = [];
  for (const m of months.values()) {
    // The source list is newest-first, so only weeks straddling a month
    // boundary land out of order.
    m.weeks.sort((a, b) => b.key.localeCompare(a.key));
    const monthOver = format(endOfMonth(parseISO(m.key + '-01')), 'yyyy-MM-dd') < today;
    let firstOfMonth = true;
    for (const w of m.weeks) {
      const weekOver = format(endOfWeek(parseISO(w.key), { weekStartsOn: 1 }), 'yyyy-MM-dd') < today;
      let firstOfWeek = true;
      for (const d of w.days) {
        if (firstOfWeek && weekOver) d.week = { spent: w.spent, earned: w.earned, lent: w.lent, returned: w.returned };
        if (firstOfMonth && monthOver)
          d.month = { spent: m.spent, earned: m.earned, lent: m.lent, returned: m.returned };
        firstOfWeek = false;
        firstOfMonth = false;
        out.push(d);
      }
    }
  }
  return out;
}

interface Props {
  accounts: FinAccount[];
  categories: FinCategory[];
  slates: FinSlate[];
  transactions: FinTransaction[];
  lends: FinLend[];
  loaded: boolean;
  /** Server-side slate filter: null off, N that slate. Plain is a real row. */
  slateFilter: number | null;
  onSlateFilter: (id: number | null) => void;
  reload: () => void;
  reloadCategories: () => void;
  /** The server capped the result, so the oldest day is partial. */
  truncated: boolean;
  canLoadEarlier: boolean;
  onLoadEarlier: () => void;
  /** Open the sheet: the header's Add, or pre-filled from Lends (a new
   *  lend, or a payment back). */
  sheetRequest: SheetRequest | null;
  /** The visible tab. Hidden tabs stay mounted, so the phone's Add FAB needs it. */
  active: boolean;
}

export interface SheetRequest {
  kind: 'expense' | 'lend' | 'settle' | 'borrow' | 'payback';
  person: string;
  n: number;
}

export default function TransactionsTab({
  accounts,
  categories,
  slates,
  transactions,
  lends,
  loaded,
  slateFilter,
  onSlateFilter,
  reload,
  reloadCategories,
  truncated,
  canLoadEarlier,
  onLoadEarlier,
  sheetRequest,
  active,
}: Props) {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [editing, setEditing] = useState<FinTransaction | null>(null);
  const [editingLend, setEditingLend] = useState<FinLend | null>(null);
  const [editingRepayment, setEditingRepayment] = useState<Payment | null>(null);
  const [creating, setCreating] = useState(false);
  const [createKind, setCreateKind] = useState<TxnKind | 'lend' | 'settle' | 'borrow' | 'payback'>('expense');
  const [createPerson, setCreatePerson] = useState('');
  const [manageCats, setManageCats] = useState(false);
  const [search, setSearch] = useState('');
  // Any of these accounts; empty = all.
  // Filters last for the session (lib/sessionState), so a trip elsewhere
  // comes back to the same view.
  const [accountFilter, setAccountFilter] = useSessionState<string[]>('fin:txn:accounts', []);
  // Any of these categories; empty = all.
  const [categoryFilter, setCategoryFilter] = useSessionState<string[]>('fin:txn:categories', []);
  const [typeFilter, setTypeFilter] = useSessionState<string>('fin:txn:type', '');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [newSlate, setNewSlate] = useState(false);
  const [sweeping, setSweeping] = useState(false);

  useOnChange([sheetRequest], () => {
    if (!sheetRequest) return;
    setCreateKind(sheetRequest.kind);
    setCreatePerson(sheetRequest.person);
    setCreating(true);
  });

  // Optimistic edits (esp. account switches). Keyed by txn id, layered over the
  // parent's list so a row updates the instant you save — no wait for reload,
  // no flash of a raw account id. We hold an override until the server's reload
  // reflects the same account_id, so a slow/stale reload can't revert a newer
  // change and rapid switches always settle on the latest pick.
  const [overrides, setOverrides] = useState<Record<number, Partial<FinTransaction>>>({});
  useEffect(() => {
    // Reconcile against the freshly-reloaded list: drop an override once the
    // server reflects the same account_id. Conditional + no-op when unchanged,
    // so this can't cascade.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOverrides((prev) => {
      const ids = Object.keys(prev);
      if (!ids.length) return prev;
      let changed = false;
      const next = { ...prev };
      for (const t of transactions) {
        const ov = next[t.id];
        if (ov && ov.account_id === t.account_id) {
          delete next[t.id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [transactions]);

  const accountNameById = (id: number | null) => accounts.find((a) => a.id === id)?.name || '';
  const slateById = (id: number) => slates.find((s) => s.id === id);
  // Spending categories first, then income, each by name. Rows waiting for
  // a category are in Unknown, an ordinary entry here.
  const sortedCategories = useMemo(
    () =>
      [...categories].sort(
        (a, b) => (a.kind === b.kind ? 0 : a.kind === 'expense' ? -1 : 1) || a.name.localeCompare(b.name),
      ),
    [categories],
  );

  const merged = useMemo(
    () => transactions.map((t) => (overrides[t.id] ? { ...t, ...overrides[t.id] } : t)),
    [transactions, overrides],
  );

  // Filter client-side off the parent's cached list so changes are instant.
  // (Backend filtering kicks in only when reload() is called after a mutation.)
  const filtered = useMemo(() => {
    return merged.filter((t) => {
      if (
        search &&
        !t.description.toLowerCase().includes(search.toLowerCase()) &&
        !(t.category_name || '').toLowerCase().includes(search.toLowerCase())
      )
        return false;
      if (accountFilter.length && !accountFilter.includes(String(t.account_id))) return false;
      if (categoryFilter.length && !categoryFilter.includes(String(t.category_id ?? ''))) return false;
      if (typeFilter) {
        if (
          typeFilter === 'transfer_out' &&
          t.type !== 'transfer_out' &&
          !(t.type === 'transfer_in' && t.investment_id)
        )
          return false;
        if (typeFilter !== 'transfer_out' && t.type !== typeFilter) return false;
      }
      return true;
    });
  }, [merged, search, accountFilter, categoryFilter, typeFilter]);

  // Month > week > day, each level carrying its own net. One day tells you
  // nothing on its own — a ₹4,000 Saturday is normal or alarming depending on
  // the week it sits in — so all three totals stay on screen above every row.
  // `truncated` means the server capped the result, so the oldest day present
  // is mid-day and its totals would be wrong. Drop it rather than show a
  // figure that looks authoritative and isn't.
  const today = useToday();
  const days = useMemo(() => {
    const all = buildLedger(filtered, today);
    return truncated ? all.slice(0, -1) : all;
  }, [filtered, truncated, today]);

  // Selection is WYSIWYG: anything the filters hide is dropped, so the count in
  // the action bar always matches what the user can see and check.
  const visibleIds = useMemo(
    () => new Set(days.flatMap((d) => d.items.filter((t) => !peopleRow(t)).map((t) => t.id))),
    [days],
  );
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelected((prev) => {
      if (!prev.size) return prev;
      const next = new Set([...prev].filter((id) => visibleIds.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [visibleIds]);

  const selecting = selected.size > 0;
  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const openTransaction = (txn: FinTransaction) => {
    if (txn.type === 'netoff') {
      void undoNetOff(txn, reload);
      return;
    }
    if (txn.type === 'lend_repayment' || txn.type === 'writeoff') {
      const payment = paymentFromTxn(txn);
      if (payment) setEditingRepayment(payment);
      else toast.error('Payment details are unavailable. Refresh and try again.');
      return;
    }
    if (txn.type !== 'lend' && !(txn.type === 'owed' && txn.lend_id)) {
      setEditing(txn);
      return;
    }
    const lend = lends.find((item) => item.id === txn.lend_id);
    if (!lend) {
      toast.error('Lend details are unavailable. Refresh and try again.');
      return;
    }
    setEditingLend(lend);
  };

  const selectedTotal = useMemo(
    () =>
      fromPaise(
        filtered
          .filter((t) => selected.has(t.id))
          .filter((t) => t.type === 'expense')
          .reduce((s, t) => s + toPaise(t.amount), 0),
      ),
    [filtered, selected],
  );

  const sweep = async (slateId: number, label: string) => {
    if (sweeping || !selected.size) return;
    setSweeping(true);
    const ids = [...selected];
    let res: Awaited<ReturnType<typeof finance.moveTransactionsToSlate>>;
    try {
      res = await finance.moveTransactionsToSlate(ids, slateId);
    } catch (e) {
      toast.error(failureText(e));
      setSweeping(false);
      return;
    }
    setSelected(new Set());
    // Optimistic so the spines redraw before the refetch lands.
    setOverrides((prev) => {
      const next = { ...prev };
      for (const id of ids) next[id] = { ...next[id], slate_id: res.slate_id, slate_name: res.slate_name };
      return next;
    });
    toast.success(`${res.moved === 1 ? '1 transaction' : `${res.moved} transactions`} moved to ${label}`);
    reload();
    setSweeping(false);
  };

  const linkedAccountName = (id: number | null) => accounts.find((a) => a.id === id)?.name || '';
  const plain = slates.find((s) => s.is_plain);
  const viewing = slateFilter === null ? null : slateById(slateFilter);
  // Archived slates stay out of the picker, except the one currently being
  // viewed — the Slates tab can open an archived slate, and a filter that is
  // active but absent from its own dropdown reads as broken.
  const activeSlates = slates.filter((s) => !s.archived || s.id === slateFilter);
  // What's set, as chips under the search: [key, label, clear].
  const activeFilters: [string, string, () => void][] = [];
  if (accountFilter.length)
    activeFilters.push([
      'accounts',
      accountFilter.length === 1
        ? accountNameById(Number(accountFilter[0])) || '1 account'
        : `${accountFilter.length} accounts`,
      () => setAccountFilter([]),
    ]);
  if (categoryFilter.length)
    activeFilters.push([
      'categories',
      categoryFilter.length === 1
        ? (categories.find((c) => String(c.id) === categoryFilter[0])?.name ?? '1 category')
        : `${categoryFilter.length} categories`,
      () => setCategoryFilter([]),
    ]);
  if (typeFilter)
    activeFilters.push(['type', TXN_TYPES.find(([v]) => v === typeFilter)?.[1] ?? typeFilter, () => setTypeFilter('')]);
  if (slateFilter !== null) activeFilters.push(['slate', viewing?.name ?? 'Slate', () => onSlateFilter(null)]);
  const named = (list: { id: number; name: string }[]) => list.map((x) => ({ value: String(x.id), label: x.name }));
  const filterSections: FilterSection[] = [
    {
      label: 'Accounts',
      all: 'All accounts',
      several: true,
      groups: [{ options: named(accounts) }],
      picked: accountFilter,
      onChange: setAccountFilter,
    },
    {
      label: 'Categories',
      all: 'All categories',
      several: true,
      // Spending first, then income, each by name.
      groups: [
        { label: 'Spending', options: named(sortedCategories.filter((c) => c.kind === 'expense')) },
        { label: 'Income', options: named(sortedCategories.filter((c) => c.kind !== 'expense')) },
      ].filter((g) => g.options.length > 0),
      picked: categoryFilter,
      onChange: setCategoryFilter,
    },
    {
      label: 'Type',
      all: 'All types',
      groups: [{ options: TXN_TYPES.map(([value, label]) => ({ value, label })) }],
      picked: typeFilter ? [typeFilter] : [],
      onChange: ([type]) => setTypeFilter(type ?? ''),
    },
  ];
  // With only Plain there is nothing to choose.
  if (activeSlates.length > 1)
    filterSections.push({
      label: 'Slate',
      all: 'All slates',
      groups: [{ options: named(activeSlates) }],
      picked: slateFilter === null ? [] : [String(slateFilter)],
      onChange: ([id]) => onSlateFilter(id ? Number(id) : null),
    });

  return (
    // Bottom room on phones so the last rows clear the Add FAB.
    <div className="flex flex-col gap-4 pb-20 md:pb-0">
      {/* Search, and the Filter panel. What's set also shows as chips under the
          search, each cleared with a tap. */}
      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          <SearchField className="flex-1" placeholder="Search transactions" value={search} onValueChange={setSearch} />
          <FilterMenu
            className="h-12 rounded-[16px] px-4"
            sections={filterSections}
            actions={[{ label: 'Manage categories', onClick: () => setManageCats(true) }]}
          />
        </div>
        {activeFilters.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {activeFilters.map(([key, label, clear]) => (
              <button
                key={key}
                type="button"
                onClick={clear}
                aria-label={`Clear ${label}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-[hsl(var(--on-surface)/0.09)] pr-2 pl-3 text-[13px] font-medium transition-colors outline-none hover:bg-[hsl(var(--on-surface)/0.13)] focus-visible:ring-2 focus-visible:ring-ring/45"
              >
                {label}
                <X className="size-3.5 opacity-80" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Filtering to a slate is how you ask "what did the trip cost" — so
          answer it, instead of leaving a bare filtered list. */}
      {viewing && (
        <div className={cardClass({ variant: 'filled', accent: viewing.color }, 'flex items-center gap-3 px-4 py-3')}>
          <CardAccent color={viewing.color} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{viewing.name}</div>
            <div className="font-mono text-xs text-muted-foreground">
              {viewing.is_plain
                ? 'normal life: what your budgets count by default'
                : 'kept out of your ordinary budgets'}
            </div>
          </div>
          <div className="shrink-0 text-right">
            <Money value={viewing.total_spend} className="block text-lg font-semibold" />
            <div className="font-mono text-xs text-muted-foreground">
              {viewing.txn_count === 1 ? '1 txn' : `${viewing.txn_count} txns`}, lifetime
            </div>
          </div>
        </div>
      )}

      {/* Ledger */}
      {!loaded && transactions.length === 0 ? (
        <RowsSkeleton rows={6} />
      ) : days.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">
          {transactions.length === 0 ? 'No transactions yet' : 'No matches'}
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          <AnimatePresence initial={false}>
            {days.map((d) => (
              <motion.section
                key={d.key}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col gap-1.5"
              >
                {/* Week / month close out as a small stat panel on the day
                    that closes them (once per period, not banding every
                    group). The day's own total sits in the group header. */}
                {(d.week || d.month) && (
                  <div className="grid gap-0.5 overflow-hidden rounded-xl">
                    {d.month && <PeriodStats label={format(parseISO(d.key), 'MMMM')} t={d.month} />}
                    {d.week && (
                      <PeriodStats
                        label={`Week of ${format(startOfWeek(parseISO(d.key), { weekStartsOn: 1 }), 'd MMM')}`}
                        t={d.week}
                      />
                    )}
                  </div>
                )}

                {/* The day's name as a quiet label, its figures beside it,
                    and the rows joined under it (Kit list). */}
                <div className="flex items-baseline justify-between gap-3 px-2 pt-1">
                  <span className="text-sm font-semibold text-muted-foreground">
                    {format(parseISO(d.key), 'EEE, d MMM')}
                  </span>
                  <DayFigures t={d} />
                </div>
                <div className="flex flex-col gap-0.5 overflow-hidden rounded-3xl">
                  {d.items.map((t) => (
                    <LedgerRow
                      key={t.id}
                      txn={t}
                      slate={slateById(t.slate_id)}
                      selecting={selecting}
                      checked={selected.has(t.id)}
                      onToggle={() => (peopleRow(t) ? openTransaction(t) : toggle(t.id))}
                      onOpen={() => openTransaction(t)}
                      account={accounts.find((a) => a.id === t.account_id)}
                      accountName={accountNameById(t.account_id) || t.account_name}
                      linkedName={t.investment_name ?? linkedAccountName(t.linked_account)}
                      onTag={(tag) => navigate(`/tags/${encodeURIComponent(tag)}`)}
                    />
                  ))}
                </div>
              </motion.section>
            ))}
          </AnimatePresence>

          {canLoadEarlier && (
            <Button variant="outline" onClick={onLoadEarlier} className="self-center">
              Load earlier months
            </Button>
          )}
        </div>
      )}

      {/* Contextual action bar — the sweep. Sticky so a long selection run
          never leaves the action offscreen. */}
      <AnimatePresence>
        {selecting && (
          <motion.div
            initial={{ opacity: 0, transform: 'translateY(12px)' }}
            animate={{ opacity: 1, transform: 'translateY(0)' }}
            exit={{ opacity: 0, transform: 'translateY(12px)' }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="m3-elev-3 sticky bottom-3 z-20 flex items-center gap-2 rounded-full border border-border bg-[hsl(var(--surface-container-high))] px-2 py-2"
          >
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              aria-label="Clear selection"
              className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-[hsl(var(--on-surface)/0.08)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))]"
            >
              <X className="size-4" />
            </button>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-sm font-medium">{selected.size} selected</div>
              {selectedTotal > 0 && (
                <div className="font-mono text-xs text-muted-foreground tabular-nums">
                  <Money value={selectedTotal} /> spent
                </div>
              )}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger
                disabled={sweeping}
                className="tap-highlight-none inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[hsl(var(--primary))] px-4 text-sm font-medium text-[hsl(var(--primary-foreground))] transition-opacity outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))] focus-visible:ring-offset-2 disabled:opacity-50"
              >
                <Wallet className="size-4" /> {sweeping ? 'Moving…' : 'Move to slate'}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="top">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Move out of the budget baseline</DropdownMenuLabel>
                  {/* Never a sweep target: archiving a slate means it is finished. */}
                  {slates
                    .filter((s) => !s.archived && !s.is_plain)
                    .map((s) => (
                      <DropdownMenuItem key={s.id} onClick={() => sweep(s.id, s.name)}>
                        <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: s.color }} />
                        {s.name}
                      </DropdownMenuItem>
                    ))}
                  <DropdownMenuItem onClick={() => setNewSlate(true)}>
                    <Plus /> New slate…
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => sweep(0, plain?.name ?? 'Plain')}>
                  <Check /> Back to normal life
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Phones: Add is the FAB above the dock, as on Tasks and Media.
          Desktop: it's in the page header, which stays pinned as you
          scroll. Portalled: the tab panel's transform would pin a fixed
          child to the panel. The sweep bar owns the bottom while selecting. */}
      {active &&
        isMobile &&
        !selecting &&
        createPortal(
          <Button
            size="fab"
            aria-label="Add transaction"
            onClick={() => {
              setCreateKind('expense');
              setCreatePerson('');
              setCreating(true);
            }}
            className="fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+84px)] z-40 bg-[hsl(var(--primary-container))] text-[hsl(var(--on-primary-container))] hover:bg-[hsl(var(--primary-container))] hover:brightness-[0.97]"
          >
            <Plus />
          </Button>,
          document.body,
        )}

      <TransactionDialog
        open={creating || editing !== null}
        txn={editing}
        accounts={accounts}
        categories={categories}
        slates={slates}
        initialType={createKind}
        initialPerson={createPerson}
        onEditLend={(lendId) => {
          const lend = lends.find((item) => item.id === lendId);
          setEditing(null);
          if (lend) setEditingLend(lend);
          else toast.error('Lend details are unavailable. Refresh and try again.');
        }}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSaved={(patch) => {
          setCreating(false);
          setEditing(null);
          // Optimistic: show the edit immediately, reconcile on reload.
          if (patch) setOverrides((prev) => ({ ...prev, [patch.id]: { ...prev[patch.id], ...patch } }));
          reload();
        }}
      />
      <EditLendDialog
        lend={editingLend}
        accounts={accounts}
        onClose={() => setEditingLend(null)}
        onSaved={() => {
          setEditingLend(null);
          reload();
        }}
        onRemoved={() => {
          setEditingLend(null);
          reload();
        }}
      />
      <EditRepaymentDialog
        payment={editingRepayment}
        onClose={() => setEditingRepayment(null)}
        onChanged={reload}
        onRemoved={() => {
          setEditingRepayment(null);
          reload();
        }}
      />
      {/* Create-then-sweep in one motion: back from a trip, select the rows,
          name the slate, done. */}
      <SlateDialog
        open={newSlate}
        slate={null}
        onClose={() => setNewSlate(false)}
        onSaved={(id) => {
          setNewSlate(false);
          reload();
          if (id) sweep(id, 'the new slate');
        }}
      />
      <CategoryManager
        open={manageCats}
        categories={categories}
        onClose={() => setManageCats(false)}
        onChanged={reloadCategories}
      />
    </div>
  );
}

/** Match Android ledgerInk. Keep the source hue and limit saturation so
 *  neither label competes with the amount, even on a selected row. */
function ledgerInk(hex: string | null | undefined, dark: boolean, selected: boolean) {
  if (!hex || !/^#?[0-9a-f]{6}$/i.test(hex)) return undefined;
  const source = Hct.fromInt(argbFromHex(hex));
  const tone = dark ? (selected ? 87 : 77) : selected ? 30 : 38;
  return hexFromArgb(Hct.from(source.hue, Math.min(source.chroma, 42), tone).toInt());
}

/** Account first, then category. Moves use plain words. */
function LedgerRow({
  txn: t,
  slate,
  selecting,
  checked,
  onToggle,
  onOpen,
  account,
  accountName,
  linkedName,
  onTag,
}: {
  txn: FinTransaction;
  slate?: FinSlate;
  selecting: boolean;
  checked: boolean;
  onToggle: () => void;
  onOpen: () => void;
  account?: FinAccount;
  accountName: string;
  linkedName: string;
  onTag: (tag: string) => void;
}) {
  // Money back from an investment is the in-leg with no pair.
  const fromInvestment = t.type === 'transfer_in' && !!t.investment_id;
  const isTransfer = t.type === 'transfer_out' || fromInvestment;
  const isLend = t.type === 'lend';
  const isLendRepayment = t.type === 'lend_repayment';
  // Money the user owes, debts from before Sajni and net-offs: no category.
  const isOwedKind = ['borrow', 'borrow_repayment', 'owed', 'netoff'].includes(t.type);
  const isMove = isTransfer || isLend || isLendRepayment || isOwedKind;
  // In: income and money back. Green only for what earns it.
  const moneyIn = ['income', 'refund', 'lend_repayment', 'borrow'].includes(t.type);
  const earns = ['income', 'refund', 'lend_repayment'].includes(t.type);
  // A split bill shows the charge as it hit the account; the user's part
  // sits under it.
  const splits = txnSplits(t);
  const shown = splits.length ? sumMoney([t.amount, ...splits.map((sp) => sp.share)], (v) => v) : t.amount;
  const person = t.owed?.person ?? t.lend_borrower ?? '';
  const title =
    t.description ||
    (isLend
      ? 'Lend'
      : isLendRepayment
        ? 'Paid back'
        : isTransfer
          ? 'Transfer'
          : t.type === 'borrow'
            ? 'Borrowed'
            : t.type === 'borrow_repayment'
              ? 'Paid back'
              : t.type === 'owed' || t.type === 'netoff'
                ? 'Owed'
                : t.category_name || (t.type === 'expense' || t.type === 'writeoff' ? 'Expense' : 'Income'));
  const { mode } = useTheme();
  const cat = isMove ? undefined : ledgerInk(t.category_color, mode === 'dark', checked);
  const acc = isMove ? undefined : ledgerInk(account?.color, mode === 'dark', checked);
  // A move in plain words (no category, no colour): what happened, and
  // whether money moved on an account (owed and net-offs move none).
  const moveWhat = !isMove
    ? null
    : t.type === 'transfer_out'
      ? linkedName
        ? `To ${linkedName}`
        : 'Transfer'
      : fromInvestment
        ? `From ${linkedName || 'investment'}`
        : isLend
          ? person
            ? `Lent to ${person}`
            : 'Lend'
          : isLendRepayment
            ? person
              ? `Paid back by ${person}`
              : 'Paid back'
            : t.type === 'borrow'
              ? person
                ? `Borrowed from ${person}`
                : 'Borrowed'
              : t.type === 'borrow_repayment'
                ? person
                  ? `Paid back to ${person}`
                  : 'Paid back'
                : t.type === 'owed'
                  ? t.owed
                    ? `You owed ${t.owed.person}`
                    : t.lend_borrower
                      ? `${t.lend_borrower} owed you`
                      : 'Owed, no money moved'
                  : `Netted with ${person || 'them'}`;
  const moveOnAccount = isMove && t.type !== 'owed' && t.type !== 'netoff';
  // The phone's one line: a transfer reads "Kotak Neo to UPI Lite".
  const moveLine = !moveWhat
    ? null
    : t.type === 'transfer_out' && linkedName
      ? `${accountName} to ${linkedName}`
      : fromInvestment
        ? `${linkedName || 'Investment'} to ${accountName}`
        : moveOnAccount
          ? `${moveWhat}, ${accountName}`
          : moveWhat;
  // What else this row is: a split, a refund, an adjustment, a slate.
  const extras = [
    t.type === 'refund' && 'refund',
    t.type === 'writeoff' && 'adjusted',
    splits.length > 0 && `split with ${splits.map((sp) => sp.borrower).join(', ')}`,
    !!slate && !slate.is_plain && slate.name,
  ].filter(Boolean) as string[];
  const tags = extractHashtags(t.note);
  const catWord = (
    <span className={cat && 'font-medium'} style={{ color: cat }}>
      {t.category_name || 'Unknown'}
    </span>
  );
  const accWord = (
    <span className={acc && 'font-medium'} style={{ color: acc }}>
      {accountName}
    </span>
  );
  const tagLinks = tags.slice(0, 3).map((tag) => (
    <span
      key={tag}
      role="link"
      onClick={(e) => {
        e.stopPropagation();
        onTag(tag);
      }}
      className="ml-2 hover:text-foreground hover:underline"
    >
      #{tag}
    </span>
  ));
  const selectable = !peopleRow(t);
  const amountTone = earns ? 'text-[hsl(var(--color-complete))]' : isMove ? 'text-muted-foreground' : 'text-foreground';

  return (
    <div
      className={cn(
        'group relative flex min-h-[4.25rem] items-stretch rounded-[6px] transition-colors md:min-h-14',
        checked ? 'bg-[hsl(var(--secondary-container))]' : 'bg-card hover:brightness-[0.985]',
      )}
    >
      <button
        type="button"
        onClick={selecting ? onToggle : onOpen}
        // Touch: a long press selects (the phone's way); a right click too.
        onContextMenu={(e) => {
          if (!selectable) return;
          e.preventDefault();
          onToggle();
        }}
        className="tap-highlight-none grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 py-3 pr-4 pl-[1.125rem] text-left outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))] focus-visible:ring-inset md:grid-cols-[minmax(0,1fr)_10rem_10rem_5rem_8rem] md:gap-x-4 md:pl-5"
      >
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-medium">{title}</span>
          <span className="mt-0.5 line-clamp-2 text-[13px] wrap-anywhere text-muted-foreground md:hidden">
            {moveLine ?? (
              <>
                {accountName && <>{accWord}, </>}
                {catWord}
              </>
            )}
            {extras.map((x) => `, ${x}`).join('')}
            {tagLinks}
          </span>
          {/* Desktop: the columns carry category and account; only extras here. */}
          {(extras.length > 0 || tags.length > 0) && (
            <span className="mt-0.5 hidden truncate text-[13px] text-muted-foreground md:block">
              {extras.join(', ').replace(/^./, (c) => c.toUpperCase())}
              {tagLinks}
            </span>
          )}
        </span>
        <span className="hidden truncate text-sm text-muted-foreground md:block">
          {!isMove || moveOnAccount ? accWord : ''}
        </span>
        <span className="hidden truncate text-sm text-muted-foreground md:block">{moveWhat ?? catWord}</span>
        <span className="hidden text-sm whitespace-nowrap text-muted-foreground tabular-nums md:block">
          {formatTxnTime(t.txn_at)}
        </span>
        <span className="flex flex-col items-end text-right">
          <Money
            value={shown}
            sign={moneyIn ? '+' : ''}
            className={cn('text-[15px] font-semibold whitespace-nowrap', amountTone)}
          />
          <span className="mt-0.5 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
            {splits.length > 0 ? (
              <>
                yours <Money value={t.amount} />
              </>
            ) : (
              <span className="md:hidden">{formatTxnTime(t.txn_at)}</span>
            )}
          </span>
        </span>
      </button>
      {/* Selecting: a check at the row's end, shown while selecting or on
          hover (pointer); touch selects with a long press instead. */}
      {selectable && (
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={checked}
          aria-label={checked ? `Deselect ${title}` : `Select ${title}`}
          className={cn(
            'tap-highlight-none my-auto mr-3 grid size-8 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))]',
            checked
              ? 'text-primary'
              : selecting
                ? 'border border-[hsl(var(--outline))] text-transparent'
                : // Space kept on desktop so hovering doesn't push the row left.
                  'hidden border border-[hsl(var(--outline))] text-transparent focus-visible:visible md:invisible md:grid md:group-hover:visible',
          )}
        >
          <Check className="size-5" />
        </button>
      )}
      {/* Lends and paybacks can't be selected; the same space keeps their
          columns in line with the rest on desktop. */}
      {!selectable && <span aria-hidden className="my-auto mr-3 hidden size-8 shrink-0 md:block" />}
    </div>
  );
}

// Day figures beside its name: money in (green, +), money out (plain).
function DayFigures({ t }: { t: Tally }) {
  const into = sumMoney([t.earned, t.returned], (v) => v);
  const out = sumMoney([t.spent, t.lent], (v) => v);
  return (
    <span className="flex items-baseline justify-end gap-3 text-sm font-medium whitespace-nowrap tabular-nums">
      {into > 0 && <Money value={into} sign="+" className="text-[hsl(var(--color-complete))]" />}
      {out > 0 && <Money value={out} className="text-muted-foreground" />}
    </span>
  );
}

// Period close-out: the period on the left, one labelled figure per non-zero
// side. in (+) and out rather than a single net — a quiet month and a heavy one
// can both net to zero, and only one of them is quiet.
function PeriodStats({ label, t }: { label: string; t: Tally }) {
  const figures = [
    { name: 'Income', tag: 'in', v: t.earned, sign: '+', cls: 'text-[hsl(var(--color-complete))]' },
    { name: 'Spent', tag: 'spent', v: t.spent, sign: '', cls: 'text-foreground' },
    { name: 'Lent', tag: 'lent', v: t.lent, sign: '', cls: 'text-muted-foreground' },
    { name: 'Returned', tag: 'back', v: t.returned, sign: '+', cls: 'text-[hsl(var(--color-complete))]' },
  ];
  if (figures.every((f) => f.v <= 0)) return null;
  return (
    <div className="bg-card px-4 py-3">
      {/* Phone: exact figures with a one-word tag. Figures are never
          compacted, so a busy period wraps onto a second line instead. */}
      <div className="flex items-baseline gap-3 md:hidden">
        <span className="shrink-0 text-sm font-semibold">{label}</span>
        <span className="ml-auto flex min-w-0 flex-wrap items-baseline justify-end gap-x-2.5 gap-y-0.5 text-sm tabular-nums">
          {figures
            .filter((f) => f.v > 0)
            .map((f) => (
              <span key={f.name} className={cn('whitespace-nowrap', f.cls)}>
                <Money value={f.v} sign={f.sign} /> <span className="text-xs text-muted-foreground">{f.tag}</span>
              </span>
            ))}
        </span>
      </div>
      {/* Desktop: month and week share four aligned figure columns, so
          Income sits under Income; empty sides keep their (blank) column. */}
      <div className="hidden gap-x-6 md:grid md:grid-cols-[minmax(0,1fr)_repeat(4,8.5rem)] md:items-center">
        <span className="text-sm font-semibold">{label}</span>
        {figures.map((f) =>
          f.v > 0 ? (
            <span key={f.name} className="flex flex-col items-end">
              <span className="text-xs text-muted-foreground">{f.name}</span>
              <Money value={f.v} sign={f.sign} className={cn('text-lg leading-tight font-semibold', f.cls)} />
            </span>
          ) : (
            <span key={f.name} aria-hidden />
          ),
        )}
      </div>
    </div>
  );
}

/** Rows People owns (lends, repayments, adjustments, net-offs, a lend from
 *  before Sajni): opened, never selected or moved in bulk. */
function peopleRow(t: FinTransaction) {
  return (
    t.type === 'lend' ||
    t.type === 'lend_repayment' ||
    t.type === 'writeoff' ||
    t.type === 'netoff' ||
    (t.type === 'owed' && !!t.lend_id)
  );
}

/** A net-off is undone as a whole: both debts come back. */
export async function undoNetOff(
  t: { settlement: FinTransaction['settlement']; lend_borrower: string | null; amount: number },
  done: () => void,
) {
  if (!t.settlement) return;
  if (
    !(await confirmDialog(
      `Undo this net-off? You and ${t.lend_borrower ?? 'they'} both owe the ${formatMoney(t.amount, false)} again.`,
    ))
  )
    return;
  try {
    await finance.deleteLendSettlement(t.settlement.id);
    done();
  } catch (e) {
    toast.error(failureText(e));
  }
}
