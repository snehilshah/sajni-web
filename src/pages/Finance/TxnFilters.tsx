import { useState, type ReactNode } from 'react';

import type { FinCategory } from '@/api';
import { Check, ChevronRight } from '@/components/ui/icons';
import { Dialog, DialogContent, DialogSheetHeader } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

/** The ledger's type filter: value ('' = all) and label. */
export const TXN_TYPE_FILTERS: [string, string][] = [
  ['', 'All types'],
  ['expense', 'Expense'],
  ['income', 'Income'],
  ['refund', 'Refund'],
  ['transfer_out', 'Transfer'],
  ['lend', 'Lend'],
  ['lend_repayment', 'Lend repayment'],
  ['writeoff', 'Adjusted'],
  ['borrow', 'Borrowed'],
  ['borrow_repayment', 'Paid back'],
];

type Page = 'accounts' | 'categories' | 'type' | 'slate' | null;

/**
 * Every Transactions filter in one sheet, shaped like Claude's model picker
 * (Android `FiltersSheet`): grouped rows, each with its current choice on the
 * right; a row opens its list, a check marks what's chosen (accounts and
 * categories take several). Managing categories lives here too.
 */
export function TxnFiltersDialog({
  open,
  onClose,
  accounts,
  accountFilter,
  onAccounts,
  categories,
  categoryFilter,
  onCategories,
  typeFilter,
  onType,
  slates,
  slateFilter,
  onSlate,
  filterCount,
  onClear,
  onManageCategories,
}: {
  open: boolean;
  onClose: () => void;
  accounts: { id: number; name: string }[];
  accountFilter: string[];
  onAccounts: (ids: string[]) => void;
  /** Spending first, then income, each by name. */
  categories: FinCategory[];
  categoryFilter: string[];
  onCategories: (ids: string[]) => void;
  typeFilter: string;
  onType: (t: string) => void;
  /** Empty when there's only Plain (nothing to filter by). */
  slates: { id: number; name: string }[];
  slateFilter: number | null;
  onSlate: (id: number | null) => void;
  filterCount: number;
  onClear: () => void;
  onManageCategories: () => void;
}) {
  const [page, setPage] = useState<Page>(null);
  const close = () => {
    onClose();
    setPage(null);
  };
  const names = (ids: string[], all: { id: number; name: string }[], plural: string) =>
    !ids.length
      ? 'All'
      : ids.length === 1
        ? (all.find((a) => String(a.id) === ids[0])?.name ?? '1')
        : `${ids.length} ${plural}`;
  const toggle = (ids: string[], id: string) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  const title =
    page === 'accounts'
      ? 'Accounts'
      : page === 'categories'
        ? 'Categories'
        : page === 'type'
          ? 'Type'
          : page === 'slate'
            ? 'Slate'
            : 'Filters';

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent showCloseButton={false} className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <DialogSheetHeader title={title} back={page !== null} onClose={page !== null ? () => setPage(null) : close} />
        {page === null && (
          <div className="flex flex-col gap-3.5">
            <PickGroup>
              <PickRow
                label="Accounts"
                value={names(accountFilter, accounts, 'accounts')}
                onClick={() => setPage('accounts')}
              />
              <PickRow
                label="Categories"
                value={names(categoryFilter, categories, 'categories')}
                onClick={() => setPage('categories')}
              />
              <PickRow
                label="Type"
                value={typeFilter ? (TXN_TYPE_FILTERS.find(([v]) => v === typeFilter)?.[1] ?? typeFilter) : 'All'}
                onClick={() => setPage('type')}
              />
              {slates.length > 0 && (
                <PickRow
                  label="Slate"
                  value={slates.find((s) => s.id === slateFilter)?.name ?? 'All'}
                  onClick={() => setPage('slate')}
                />
              )}
            </PickGroup>
            <PickGroup>
              <PickRow
                label="Manage categories"
                value=""
                onClick={() => {
                  close();
                  onManageCategories();
                }}
              />
            </PickGroup>
            {filterCount > 0 && (
              <PickGroup>
                <button
                  type="button"
                  onClick={onClear}
                  className="min-h-14 w-full bg-card text-sm font-semibold text-primary outline-none hover:bg-accent/40 focus-visible:bg-accent/60"
                >
                  Clear filters
                </button>
              </PickGroup>
            )}
          </div>
        )}
        {page === 'accounts' && (
          <div className="flex flex-col gap-3.5">
            <PickGroup>
              <PickRow label="All accounts" checked={!accountFilter.length} onClick={() => onAccounts([])} />
            </PickGroup>
            <PickGroup>
              {accounts.map((a) => (
                <PickRow
                  key={a.id}
                  label={a.name}
                  checked={accountFilter.includes(String(a.id))}
                  onClick={() => onAccounts(toggle(accountFilter, String(a.id)))}
                />
              ))}
            </PickGroup>
            <p className="px-2 text-xs text-muted-foreground">Pick as many as you like. None picked means all.</p>
          </div>
        )}
        {page === 'categories' && (
          <div className="flex flex-col gap-3.5">
            <PickGroup>
              <PickRow label="All categories" checked={!categoryFilter.length} onClick={() => onCategories([])} />
            </PickGroup>
            {(
              [
                ['Spending', categories.filter((c) => c.kind === 'expense')],
                ['Income', categories.filter((c) => c.kind !== 'expense')],
              ] as const
            ).map(
              ([label, list]) =>
                list.length > 0 && (
                  <div key={label} className="flex flex-col gap-1.5">
                    <span className="px-2 text-xs font-semibold text-muted-foreground">{label}</span>
                    <PickGroup>
                      {list.map((c) => (
                        <PickRow
                          key={c.id}
                          label={c.name}
                          checked={categoryFilter.includes(String(c.id))}
                          onClick={() => onCategories(toggle(categoryFilter, String(c.id)))}
                        />
                      ))}
                    </PickGroup>
                  </div>
                ),
            )}
          </div>
        )}
        {page === 'type' && (
          <PickGroup>
            {TXN_TYPE_FILTERS.map(([value, label]) => (
              <PickRow
                key={value || 'all'}
                label={label}
                checked={typeFilter === value}
                onClick={() => {
                  onType(value);
                  setPage(null);
                }}
              />
            ))}
          </PickGroup>
        )}
        {page === 'slate' && (
          <PickGroup>
            <PickRow
              label="All slates"
              checked={slateFilter === null}
              onClick={() => {
                onSlate(null);
                setPage(null);
              }}
            />
            {slates.map((s) => (
              <PickRow
                key={s.id}
                label={s.name}
                checked={slateFilter === s.id}
                onClick={() => {
                  onSlate(s.id);
                  setPage(null);
                }}
              />
            ))}
          </PickGroup>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Rows joined into one card: 2px apart, round outer corners (Kit list). */
function PickGroup({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-0.5 overflow-hidden rounded-3xl">{children}</div>;
}

/** A label, then either its current value and a chevron, or a check when chosen. */
function PickRow({
  label,
  value,
  checked = false,
  onClick,
}: {
  label: string;
  value?: string;
  checked?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={value === undefined ? checked : undefined}
      className={cn(
        'flex min-h-14 w-full items-center gap-3 rounded-[6px] bg-card px-5 text-left transition-colors outline-none hover:bg-accent/40 focus-visible:bg-accent/60',
      )}
    >
      <span className="min-w-0 flex-1 truncate text-[15px]">{label}</span>
      {value !== undefined ? (
        <>
          {value && <span className="max-w-[45%] truncate text-sm text-muted-foreground">{value}</span>}
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </>
      ) : (
        checked && <Check aria-label="Chosen" className="size-5 shrink-0 text-primary" />
      )}
    </button>
  );
}
