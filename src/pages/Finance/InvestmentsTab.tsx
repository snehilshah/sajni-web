import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { format, parseISO, differenceInDays } from 'date-fns';
import { Plus, Trash2, Repeat } from '@/components/ui/icons';

import { finance, type FinAccount, type FinInvestment, type InvDraft } from '@/api';
import { confirmDialog } from '@/lib/confirm';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-picker';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogSheetHeader } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AnimatedMoney } from './AnimatedMoney';
import { useFinanceFormatters } from './useFinancePrivacy';
import { INVESTMENT_TYPES, sumMoney, subMoney } from './utils';
import { ListSkeleton } from './Skeletons';
import { Stat, StatGroup } from './StatGroup';
import { cardClass } from '@/components/ui/card';
import { DateBadge } from '@/components/ui/state-chip';
import { Money, MoneySign } from './Money';
import { useEditorDraft } from '@/hooks/use-editor-draft';
import { EditActions } from '@/components/editor-actions';

interface Props {
  accounts: FinAccount[];
  investments: FinInvestment[];
  loaded: boolean;
  reload: () => void;
}

export default function InvestmentsTab({ accounts, investments, loaded, reload }: Props) {
  const { formatPercent } = useFinanceFormatters();
  const [editing, setEditing] = useState<FinInvestment | null>(null);
  const [creating, setCreating] = useState(false);
  useEffect(() => {}, []);

  const totals = useMemo(() => {
    const invested = sumMoney(investments, (i) => i.invested_amount);
    const current = sumMoney(investments, (i) => i.current_value);
    const monthly = sumMoney(
      investments.filter((i) => i.frequency === 'monthly'),
      (i) => i.monthly_amount,
    );
    return {
      invested,
      current,
      monthly,
      gain: subMoney(current, invested),
      gainPct: invested > 0 ? ((current - invested) / invested) * 100 : 0,
    };
  }, [investments]);

  return (
    <div className="flex flex-col gap-4">
      <StatGroup className="grid-cols-2 md:grid-cols-4">
        <Stat label="Invested" value={<AnimatedMoney value={totals.invested} />} />
        <Stat label="Current value" value={<AnimatedMoney value={totals.current} />} tone="primary" />
        <Stat
          label={totals.gain >= 0 ? 'Gain' : 'Loss'}
          value={
            <>
              <MoneySign>{totals.gain >= 0 ? '+' : ''}</MoneySign>
              <AnimatedMoney value={totals.gain} />{' '}
              <span className="text-base">{formatPercent(totals.gainPct, 1)}</span>
            </>
          }
          tone={totals.gain >= 0 ? 'primary' : 'destructive'}
        />
        <Stat label="Monthly outflow" value={<AnimatedMoney value={totals.monthly} />} />
      </StatGroup>

      <div className="flex items-center justify-between gap-2">
        <h2 className="font-serif text-lg font-semibold">Investments</h2>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="mr-1 size-4" /> Add investment
        </Button>
      </div>

      {!loaded && investments.length === 0 ? (
        <ListSkeleton rows={4} />
      ) : investments.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">No investments yet</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {investments.map((inv) => {
            const gain = subMoney(inv.current_value, inv.invested_amount);
            const gainPct = inv.invested_amount > 0 ? (gain / inv.invested_amount) * 100 : 0;
            const positive = gain >= 0;
            const matDays = inv.maturity_date ? differenceInDays(parseISO(inv.maturity_date), new Date()) : null;
            // Closed: everything came back (an RD matured). Show what it earned.
            const closed = !!inv.closed_on;
            return (
              <motion.div
                key={inv.id}
                layout
                initial={{ opacity: 0, transform: 'translateY(4px)' }}
                animate={{ opacity: 1, transform: 'translateY(0)' }}
                whileTap={{ transform: 'scale(0.99)' }}
                onClick={() => setEditing(inv)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setEditing(inv);
                }}
                className={cardClass({ interactive: true }, 'p-4')}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{inv.name}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {INVESTMENT_TYPES.find((t) => t.value === inv.type)?.label ?? inv.type.replace('_', ' ')}
                      {inv.frequency === 'monthly' && inv.monthly_amount > 0 && (
                        <>
                          {', '}
                          <Money value={inv.monthly_amount} />
                          /mo
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {closed ? (
                  <ClosedSummary inv={inv} />
                ) : (
                  <>
                    <div className="mt-3 flex items-baseline justify-between gap-2">
                      <div className="font-serif text-2xl font-semibold tabular-nums">
                        <Money value={inv.current_value} />
                      </div>
                      <div
                        className={`text-sm font-medium whitespace-nowrap tabular-nums ${positive ? 'text-primary' : 'text-destructive'}`}
                      >
                        <MoneySign>{positive ? '+' : ''}</MoneySign>
                        <Money value={gain} /> ({formatPercent(gainPct, 1)})
                      </div>
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      of <Money value={inv.invested_amount} /> invested
                      {!(inv.type === 'rd' || inv.type === 'fd') &&
                        inv.last_updated &&
                        ', ' + format(parseISO(inv.last_updated), 'd MMM')}
                    </div>
                  </>
                )}

                {/* Cadence and dates as badges; auto-debit is the one that
                    acts on its own, so it carries the accent. */}
                {!closed && (inv.frequency !== 'lumpsum' || inv.maturity_date) && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {inv.frequency !== 'lumpsum' && (
                      <DateBadge tone={inv.auto_debit ? 'accent' : 'neutral'} icon={<Repeat />}>
                        {inv.frequency.charAt(0).toUpperCase() + inv.frequency.slice(1)}
                        {inv.auto_debit && ', auto'}
                      </DateBadge>
                    )}
                    {inv.auto_debit && inv.next_debit_date && (
                      <DateBadge>Next {format(parseISO(inv.next_debit_date), 'd MMM')}</DateBadge>
                    )}
                    {inv.maturity_date && matDays !== null && (
                      <DateBadge tone={matDays <= 0 ? 'positive' : 'neutral'}>
                        {matDays > 0 ? `Matures in ${matDays}d` : matDays === 0 ? 'Matures today' : 'Matured'}
                      </DateBadge>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      <InvestmentDialog
        open={creating || editing !== null}
        investment={editing}
        accounts={accounts}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSaved={() => {
          setCreating(false);
          setEditing(null);
          reload();
        }}
      />
    </div>
  );
}

// The investment editor's fields as one value: the editor compares it to tell what's unsaved.
interface InvestmentValues {
  name: string;
  type: FinInvestment['type'];
  accountId: string;
  invested: string;
  current: string;
  monthly: string;
  frequency: string;
  startDate: string;
  maturityDate: string;
  expectedReturn: string;
  notes: string;
  autoDebit: boolean;
  nextDebitDate: string;
}

function investmentValues(inv: FinInvestment): InvestmentValues {
  return {
    name: inv.name,
    type: inv.type,
    accountId: inv.account_id ? String(inv.account_id) : '',
    invested: String(inv.invested_amount),
    current: String(inv.current_value),
    monthly: String(inv.monthly_amount),
    frequency: inv.frequency,
    startDate: inv.start_date || '',
    maturityDate: inv.maturity_date || '',
    expectedReturn: String(inv.expected_return),
    notes: inv.notes,
    autoDebit: inv.auto_debit,
    nextDebitDate: inv.next_debit_date || '',
  };
}

// The PUT/POST body. RD/FD value is estimated from the rate; auto-debit is
// only kept when it can run (same rules the server enforces).
function investmentDraft(v: InvestmentValues): InvDraft {
  const fixedDeposit = v.type === 'rd' || v.type === 'fd';
  const recurring = v.type === 'rd' || v.type === 'sip';
  const cycleAmt = parseFloat(v.monthly) || 0;
  const autoDebitOn = v.autoDebit && recurring && !!v.accountId && cycleAmt > 0;
  const estimated = estimateFixedInvestmentValue({
    type: v.type,
    investedAmount: parseFloat(v.invested) || 0,
    cycleAmount: cycleAmt,
    frequency: v.frequency,
    startDate: v.startDate,
    maturityDate: v.maturityDate,
    annualRate: parseFloat(v.expectedReturn) || 0,
  });
  return {
    name: v.name.trim(),
    type: v.type,
    account_id: v.accountId ? parseInt(v.accountId) : null,
    invested_amount: parseFloat(v.invested) || 0,
    current_value: fixedDeposit ? estimated : parseFloat(v.current) || parseFloat(v.invested) || 0,
    monthly_amount: recurring ? cycleAmt : 0,
    frequency: recurring ? v.frequency : 'lumpsum',
    start_date: v.startDate || null,
    maturity_date: v.maturityDate || null,
    expected_return: v.type === 'other' || v.type === 'mutual_fund' ? 0 : parseFloat(v.expectedReturn) || 0,
    notes: v.notes,
    auto_debit: autoDebitOn,
    next_debit_date: autoDebitOn && v.nextDebitDate ? v.nextDebitDate : null,
  };
}

function InvestmentDialog({
  open,
  investment,
  accounts,
  onClose,
  onSaved,
}: {
  open: boolean;
  investment: FinInvestment | null;
  accounts: FinAccount[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState('');
  const [type, setType] = useState<FinInvestment['type']>('fd');
  const [accountId, setAccountId] = useState('');
  const [invested, setInvested] = useState('');
  const [current, setCurrent] = useState('');
  const [monthly, setMonthly] = useState('');
  const [frequency, setFrequency] = useState('monthly');
  const [startDate, setStartDate] = useState('');
  const [maturityDate, setMaturityDate] = useState('');
  const [expectedReturn, setExpectedReturn] = useState('');
  const [notes, setNotes] = useState('');
  const [autoDebit, setAutoDebit] = useState(false);
  const [nextDebitDate, setNextDebitDate] = useState('');

  const values: InvestmentValues = {
    name,
    type,
    accountId,
    invested,
    current,
    monthly,
    frequency,
    startDate,
    maturityDate,
    expectedReturn,
    notes,
    autoDebit,
    nextDebitDate,
  };
  const apply = (v: InvestmentValues) => {
    setName(v.name);
    setType(v.type);
    setAccountId(v.accountId);
    setInvested(v.invested);
    setCurrent(v.current);
    setMonthly(v.monthly);
    setFrequency(v.frequency);
    setStartDate(v.startDate);
    setMaturityDate(v.maturityDate);
    setExpectedReturn(v.expectedReturn);
    setNotes(v.notes);
    setAutoDebit(v.autoDebit);
    setNextDebitDate(v.nextDebitDate);
  };
  // Nothing saves until Save; a new investment is created explicitly.
  const editor = useEditorDraft({
    open: open,
    editing: !!(open && investment),
    value: values,
    invalid: name.trim() ? null : 'an investment needs a name.',
    save: async (v) => {
      if (!investment) return;
      await finance.updateInvestment(investment.id, investmentDraft(v));
    },
  });
  const loadDraft = editor.load;
  const requestClose = () => editor.close(onClose);

  // Fills the form each time the dialog opens, or opens on another item.
  const reset = useEffectEvent((v: InvestmentValues) => {
    apply(v);
    loadDraft(v);
  });
  useEffect(() => {
    const v: InvestmentValues = investment
      ? investmentValues(investment)
      : {
          name: '',
          type: 'sip',
          accountId: '',
          invested: '',
          current: '',
          monthly: '',
          frequency: 'monthly',
          startDate: '',
          maturityDate: '',
          expectedReturn: '',
          notes: '',
          autoDebit: false,
          nextDebitDate: '',
        };
    reset(v);
  }, [investment, open]);

  const fixedDeposit = type === 'rd' || type === 'fd';
  const recurring = type === 'rd' || type === 'sip';

  // Auto-debit needs a source account, a per-cycle amount, and a recurring
  // frequency — same validation the server enforces.
  const cycleAmt = parseFloat(monthly) || 0;
  const autoDebitBlocked = !accountId ? 'link an account first' : cycleAmt <= 0 ? 'set the per-cycle amount' : null;
  const autoDebitOn = autoDebit && recurring && !autoDebitBlocked;
  const estimatedValue = estimateFixedInvestmentValue({
    type,
    investedAmount: parseFloat(invested) || 0,
    cycleAmount: cycleAmt,
    frequency,
    startDate,
    maturityDate,
    annualRate: parseFloat(expectedReturn) || 0,
  });

  const save = async () => {
    if (investment) {
      await editor.save(onSaved);
      return;
    }
    if (!name.trim()) return;
    await finance.createInvestment(investmentDraft(values));
    onSaved();
  };

  const remove = async () => {
    if (!investment) return;
    if (!(await confirmDialog('Delete this investment?'))) return;
    editor.cancel();
    await finance.deleteInvestment(investment.id);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && requestClose()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogSheetHeader
          title={investment ? 'Edit investment' : 'New investment'}
          onClose={requestClose}
          warning={editor.warning}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name" className="col-span-2">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Nifty 50 SIP" />
          </Field>
          <Field label="Type">
            <Select
              value={type}
              onValueChange={(v) => setType((v as FinInvestment['type']) || 'sip')}
              items={INVESTMENT_TYPES}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INVESTMENT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Linked account">
            <Select
              value={accountId || 'none'}
              onValueChange={(v) => setAccountId(!v || v === 'none' ? '' : v)}
              items={[
                { value: 'none', label: 'None' },
                ...accounts.map((a) => ({ value: String(a.id), label: a.name })),
              ]}
            >
              <SelectTrigger>
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {accounts.map((a) => (
                  <SelectItem key={a.id} value={String(a.id)}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field
            label={type === 'rd' ? 'Total deposited' : type === 'fd' ? 'Deposit amount' : 'Total invested'}
            hint={type === 'rd' ? 'Principal paid into this RD so far.' : undefined}
          >
            <Input
              type="number"
              min="0"
              inputMode="decimal"
              value={invested}
              onChange={(e) => setInvested(e.target.value)}
              placeholder="₹ 0"
            />
          </Field>
          {!fixedDeposit && (
            <Field
              label={type === 'sip' ? 'Current market value' : 'Current value'}
              hint={
                type === 'sip'
                  ? 'Use the value from your latest statement; market prices are not estimated.'
                  : undefined
              }
            >
              <Input
                type="number"
                min="0"
                inputMode="decimal"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                placeholder="Defaults to invested"
              />
            </Field>
          )}
          {recurring && (
            <Field label="Frequency">
              <Select
                value={frequency}
                onValueChange={(v) => setFrequency(v ?? 'monthly')}
                items={[
                  { value: 'monthly', label: 'Monthly' },
                  { value: 'quarterly', label: 'Quarterly' },
                  { value: 'yearly', label: 'Yearly' },
                ]}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          )}
          {recurring && (
            <Field label="Amount per cycle">
              <Input
                type="number"
                inputMode="decimal"
                value={monthly}
                onChange={(e) => setMonthly(e.target.value)}
                placeholder="e.g. 5000"
              />
            </Field>
          )}
          {recurring && (
            <div className="col-span-2 divide-y divide-border rounded-xl border border-border">
              <CheckRow
                label="Automatically debit?"
                desc="Each cycle Sajni records a transfer from the linked account into this investment. It isn't spending. You'll get a notification."
                checked={autoDebit && !autoDebitBlocked}
                onChange={setAutoDebit}
                disabled={!!autoDebitBlocked}
                disabledReason={autoDebitBlocked ?? undefined}
              />
              {autoDebitOn && (
                <div className="flex flex-col gap-1.5 p-3">
                  <Label className="label-kicker font-mono text-xs text-muted-foreground">Next debit date</Label>
                  <DatePicker value={nextDebitDate} onChange={setNextDebitDate} />
                  <p className="text-xs text-muted-foreground">Leave blank to project it from the start date.</p>
                </div>
              )}
            </div>
          )}
          {type !== 'other' && type !== 'mutual_fund' && (
            <>
              <Field label="Start date">
                <DatePicker value={startDate} onChange={setStartDate} showWeekday={false} />
              </Field>
              <Field label={type === 'fd' ? 'Maturity date' : 'End date'}>
                <DatePicker value={maturityDate} onChange={setMaturityDate} showWeekday={false} />
              </Field>
              <Field label={fixedDeposit ? 'Interest rate (p.a.)' : 'Expected return (p.a.)'}>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={expectedReturn}
                  onChange={(e) => setExpectedReturn(e.target.value)}
                  placeholder="e.g. 6.6"
                />
              </Field>
            </>
          )}
          {fixedDeposit && (
            <div className="col-span-2 rounded-xl bg-secondary/45 px-4 py-3">
              <div className="label-kicker font-mono text-xs text-muted-foreground">Estimated current value</div>
              <div className="mt-0.5 font-serif text-2xl font-semibold tabular-nums">
                <AnimatedMoney value={estimatedValue} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Pre-tax estimate to today, capped at maturity, using quarterly compounding. Your bank may round
                differently.
              </p>
            </div>
          )}
          <Field label="Notes" className="col-span-2">
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
          </Field>
        </div>
        <DialogFooter className="flex-row items-center gap-2">
          {investment && (
            <Button variant="destructive-quiet" size="lg" onClick={remove}>
              <Trash2 className="mr-1 size-4" /> Delete
            </Button>
          )}
          <EditActions
            headed
            draft={editor}
            onCancel={onClose}
            onSave={save}
            saveLabel={investment ? 'Save' : 'Create investment'}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  hint,
  className = '',
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <Label className="label-kicker font-mono text-xs text-muted-foreground">{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function estimateFixedInvestmentValue({
  type,
  investedAmount,
  cycleAmount,
  frequency,
  startDate,
  maturityDate,
  annualRate,
}: {
  type: FinInvestment['type'];
  investedAmount: number;
  cycleAmount: number;
  frequency: string;
  startDate: string;
  maturityDate: string;
  annualRate: number;
}) {
  if ((type !== 'rd' && type !== 'fd') || investedAmount <= 0 || annualRate <= 0 || !startDate) {
    return investedAmount;
  }
  const start = parseISO(startDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const maturity = maturityDate ? parseISO(maturityDate) : null;
  const asOf = maturity && maturity < today ? maturity : today;
  if (asOf <= start) return investedAmount;
  const rate = annualRate / 100;
  if (type === 'fd' || cycleAmount <= 0) {
    return roundMoney(compoundDeposit(investedAmount, rate, start, asOf));
  }

  let remaining = investedAmount;
  let value = 0;
  let due = start;
  while (remaining > 0 && due <= asOf) {
    const deposit = Math.min(cycleAmount, remaining);
    value += compoundDeposit(deposit, rate, due, asOf);
    remaining -= deposit;
    due = advanceCycle(due, frequency, start.getDate());
  }
  return roundMoney(value + remaining);
}

function compoundDeposit(principal: number, annualRate: number, from: Date, to: Date) {
  let value = principal;
  let cursor = from;
  while (true) {
    const next = advanceCycle(cursor, 'quarterly', from.getDate());
    if (next > to) break;
    value *= 1 + annualRate / 4;
    cursor = next;
  }
  const days = differenceInDays(to, cursor);
  if (days > 0) value *= 1 + (annualRate * days) / 365;
  return value;
}

function advanceCycle(date: Date, frequency: string, anchorDay: number) {
  const months = frequency === 'yearly' ? 12 : frequency === 'quarterly' ? 3 : 1;
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(anchorDay, lastDay));
  return target;
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

// Labelled toggle row with an inline reason when disabled (same pattern as
// the billers dialog) so it's obvious WHY the option can't be picked yet.
function CheckRow({
  label,
  desc,
  checked,
  onChange,
  disabled,
  disabledReason,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  disabledReason?: string;
}) {
  return (
    <label className={'flex items-start gap-3 p-3 ' + (disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer')}>
      <Checkbox
        checked={checked}
        onCheckedChange={(c) => {
          if (!disabled) onChange(c === true);
        }}
        disabled={disabled}
        className="mt-0.5"
      />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-sm leading-none font-medium">
          {label}
          {disabled && disabledReason ? (
            <span className="label-kicker font-mono text-xs text-[hsl(var(--tertiary))]">({disabledReason})</span>
          ) : null}
        </div>
        <div className="mt-1 text-xs text-muted-foreground">{desc}</div>
      </div>
    </label>
  );
}

/** A closed investment (everything came back): what went in, what came back,
 *  and what it earned. */
function ClosedSummary({ inv }: { inv: FinInvestment }) {
  const { formatPercent } = useFinanceFormatters();
  const back = inv.returned_amount ?? 0;
  const earned = inv.earned_amount ?? 0;
  const putIn = subMoney(back, earned);
  const pct = putIn > 0 ? (earned / putIn) * 100 : 0;
  return (
    <div className="mt-3 flex flex-col gap-0.5 text-sm">
      <div className="text-xs text-muted-foreground">
        Closed {inv.closed_on ? format(parseISO(inv.closed_on), 'd MMM yyyy') : ''}
      </div>
      <div className="tabular-nums">
        Put in <Money value={putIn} />, got back <Money value={back} />
      </div>
      {earned > 0 && (
        <div className="text-primary tabular-nums">
          Earned <Money value={earned} /> ({formatPercent(pct, 1)})
        </div>
      )}
    </div>
  );
}
