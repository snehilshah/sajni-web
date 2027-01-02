import { CURRENCIES, useCurrency } from '@/lib/currency';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { DateBadge } from '@/components/ui/state-chip';
import { HuePill } from '@/components/ui/hue-pill';
import { Check, Plus } from '@/components/ui/icons';
import { SegmentedButton } from '@/components/ui/segmented-button';
import { Money } from './Money';
import { PrefixedInput, SummaryRow, decimalOnly, personKey } from './TransactionDialog';
import { fromPaise, toPaise } from './utils';

// The Split add-on: everyone who owes part of a bill. Equally divides the
// bill between them (and the user, with Include me on: ½ for one person);
// Custom takes each person's share and leaves the rest as the user's part.
// One person with Include me off is the old "All": money lent.

export type SplitMode = 'equal' | 'custom';

export interface SplitState {
  /** People added as chips. */
  people: string[];
  /** A name still being typed; it counts as one more person. */
  draft: string;
  mode: SplitMode;
  includeMe: boolean;
  /** Custom shares as typed, by personKey. */
  custom: Record<string, string>;
}

export const emptySplit = (people: string[] = [], includeMe = true): SplitState => ({
  people,
  draft: '',
  mode: 'equal',
  includeMe,
  custom: {},
});

/** Everyone in the split: the chips, then a name still being typed. */
export function splitNames(s: SplitState): string[] {
  const typed = s.draft.trim();
  const dup = s.people.some((p) => personKey(p) === personKey(typed));
  return typed && !dup ? [...s.people, typed] : s.people;
}

export interface SplitResult {
  shares: { borrower: string; share: number }[];
  /** The user's part of the bill. */
  mine: number;
  error: { person?: string; share?: string } | null;
}

/** Who owes what out of `total`. Equal shares round down to the paisa; the
 *  leftover paise are the user's, or the first person's when Include me is off. */
export function computeSplit(total: number, s: SplitState): SplitResult {
  const names = splitNames(s);
  const totalP = toPaise(total > 0 ? total : 0);
  if (names.length === 0) return { shares: [], mine: fromPaise(totalP), error: { person: 'Enter who owes this.' } };
  let shareP: number[];
  if (s.mode === 'equal') {
    const k = names.length + (s.includeMe ? 1 : 0);
    const each = Math.floor(totalP / k);
    shareP = names.map(() => each);
    if (!s.includeMe) shareP[0] += totalP - each * k;
  } else {
    shareP = names.map((n) => {
      const v = parseFloat(s.custom[personKey(n)] ?? '');
      return Number.isFinite(v) ? toPaise(v) : 0;
    });
  }
  const sumP = shareP.reduce((a, b) => a + b, 0);
  const shares = names.map((borrower, i) => ({ borrower, share: fromPaise(shareP[i]) }));
  const mine = fromPaise(totalP - sumP);
  if (shareP.some((p) => p <= 0)) {
    return {
      shares,
      mine,
      error: { share: names.length > 1 ? 'Every share has to be above zero.' : 'Their share has to be above zero.' },
    };
  }
  if (sumP > totalP) return { shares, mine, error: { share: 'The shares add up to more than the bill.' } };
  return { shares, mine, error: null };
}

/** One person, the whole bill, by Equally with Include me off: money lent. */
export const isAllTheirs = (s: SplitState) => s.mode === 'equal' && !s.includeMe && splitNames(s).length === 1;

export function SplitFields({
  value,
  onChange,
  total,
  suggestions,
  errors,
  autoFocus,
  children,
}: {
  value: SplitState;
  onChange: (next: SplitState) => void;
  total: number;
  /** People who have owed before, to tap in. */
  suggestions: string[];
  errors?: { person?: string; share?: string };
  autoFocus?: boolean;
  /** Extra rows under the shares (due date, remind). */
  children?: React.ReactNode;
}) {
  const { symbol } = CURRENCIES[useCurrency()];
  const s = value;
  const names = splitNames(s);
  const result = computeSplit(total, s);
  const set = (patch: Partial<SplitState>) => onChange({ ...s, ...patch });
  const add = (name: string) => {
    const n = name.trim();
    if (!n || s.people.some((p) => personKey(p) === personKey(n))) {
      set({ draft: '' });
      return;
    }
    set({ people: [...s.people, n], draft: '' });
  };
  const remove = (name: string) => {
    const custom = { ...s.custom };
    delete custom[personKey(name)];
    set({ people: s.people.filter((p) => p !== name), custom });
  };
  // One row of people under the box: earlier names in a fixed order, then
  // anyone added by typing. Tapping one switches it in or out where it sits,
  // so nothing jumps around as people are picked.
  const pool = suggestions.slice(0, 6);
  const row = [...pool, ...s.people.filter((p) => !pool.some((q) => personKey(q) === personKey(p)))];

  return (
    <div className="flex flex-col gap-2">
      <Input
        value={s.draft}
        onChange={(e) => {
          const v = e.target.value;
          // A comma finishes a name.
          if (v.endsWith(',')) add(v.slice(0, -1));
          else set({ draft: v });
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && s.draft.trim()) {
            e.preventDefault();
            add(s.draft);
          }
        }}
        onBlur={() => {
          if (s.draft.trim()) add(s.draft);
        }}
        placeholder={s.people.length ? 'Add someone' : 'Who owes this?'}
        aria-label="Who owes this"
        aria-invalid={!!errors?.person}
        autoFocus={autoFocus}
        className={cn(errors?.person && 'border-destructive')}
      />
      {row.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {row.map((p) => {
            const picked = s.people.find((q) => personKey(q) === personKey(p));
            // One weight in both states, and + to add, ✓ once in (the same
            // width), so picking doesn't widen the pill.
            return (
              <HuePill
                key={personKey(p)}
                selected={!!picked}
                icon={picked ? Check : Plus}
                onClick={() => (picked ? remove(picked) : add(p))}
                className="h-8 font-medium"
              >
                {p}
              </HuePill>
            );
          })}
        </div>
      )}
      {errors?.person && <p className="text-xs text-destructive">{errors.person}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <SegmentedButton<SplitMode>
          aria-label="How to split"
          value={s.mode}
          onChange={(mode) => set({ mode })}
          options={[
            { value: 'equal', label: 'Equally' },
            { value: 'custom', label: 'Custom' },
          ]}
        />
        {s.mode === 'equal' && (
          <button
            type="button"
            aria-pressed={s.includeMe}
            onClick={() => set({ includeMe: !s.includeMe })}
            className={cn(
              'inline-flex h-11 items-center rounded-xl px-3.5 text-sm font-semibold transition-colors outline-none focus-visible:shadow-[inset_0_0_0_2px_hsl(var(--primary))]',
              s.includeMe
                ? 'bg-[hsl(var(--secondary-container))] text-[hsl(var(--on-secondary-container))]'
                : 'bg-[hsl(var(--surface-container-highest))] text-muted-foreground hover:text-foreground',
            )}
          >
            Include me
          </button>
        )}
      </div>

      {s.mode === 'custom' &&
        names.map((n) => (
          <PrefixedInput
            key={personKey(n)}
            prefix={`${n} ${symbol}`}
            value={s.custom[personKey(n)] ?? ''}
            onChange={(v) => {
              const key = personKey(n);
              set({ custom: { ...s.custom, [key]: decimalOnly(v) } });
            }}
            invalid={!!errors?.share}
          />
        ))}
      {errors?.share && <p className="text-xs text-destructive">{errors.share}</p>}
      {/* Who owes what comes before the due rows, so a tap shows its effect. */}
      <SummaryRow>
        {total > 0 && names.length > 0 && !result.error && (
          <>
            {result.mine > 0 && (
              <DateBadge>
                You <Money value={result.mine} />
              </DateBadge>
            )}
            {result.shares.map((sh) => (
              <DateBadge key={personKey(sh.borrower)} tone="accent">
                {sh.borrower} owes <Money value={sh.share} />
              </DateBadge>
            ))}
          </>
        )}
      </SummaryRow>
      {children}
    </div>
  );
}
