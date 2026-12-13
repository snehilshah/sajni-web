import * as React from 'react';
import { CalendarIcon } from '@/components/ui/icons';
import { format, parseISO } from 'date-fns';

import { cn } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useToday } from '@/hooks/use-today';

/**
 * M3 outlined date field. Drop-in replacement for `<Input type="date" />`.
 *
 *  value / onChange use ISO `YYYY-MM-DD` strings (matches HTML date input contract).
 */
export interface DatePickerProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
  showWeekday?: boolean;
  /** Muted lead-in inside the field ("Due"), so it reads without a label. */
  prefix?: React.ReactNode;
  /** Always show the year ("Sat, 14 Nov 2026"); otherwise only when it isn't this year. */
  withYear?: boolean;
}

function isoToDate(iso?: string): Date | undefined {
  if (!iso) return undefined;
  try {
    return parseISO(iso);
  } catch {
    return undefined;
  }
}

function dateToIso(d?: Date): string {
  if (!d) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function DatePicker({
  value,
  onChange,
  placeholder = 'Pick a date',
  className,
  disabled,
  id,
  name,
  showWeekday = true,
  prefix,
  withYear = false,
}: DatePickerProps) {
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;
  const [open, setOpen] = React.useState(false);
  const selected = isoToDate(value);
  const today = useToday();
  const year = withYear || (selected && selected.getFullYear() !== Number(today.slice(0, 4))) ? ' yyyy' : '';
  const display = selected ? format(selected, showWeekday ? 'EEE, d MMM' + year : 'd MMM yyyy') : placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <input type="hidden" name={name ?? fieldId} value={value ?? ''} />
      <PopoverTrigger
        id={fieldId}
        disabled={disabled}
        className={cn(
          'group inline-flex h-11 w-full items-center justify-between gap-2',
          'rounded-xl border border-transparent bg-[hsl(var(--surface-container-highest))] px-3.5 py-2.5 text-sm',
          'text-foreground transition-[border-color,box-shadow,background-color] duration-150 ease-[cubic-bezier(0.2,0,0,1)]',
          'hover:border-transparent',
          'data-[popup-open]:border-transparent data-[popup-open]:shadow-[inset_0_0_0_2px_hsl(var(--primary))]',
          'disabled:pointer-events-none disabled:opacity-50',
          !selected && 'text-muted-foreground',
          className,
        )}
      >
        <span className="min-w-0 flex-1 truncate text-left">
          {prefix && <span className="mr-1.5 text-muted-foreground">{prefix}</span>}
          {display}
        </span>
        <CalendarIcon className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={(d) => {
            onChange?.(dateToIso(d));
            setOpen(false);
          }}
          // `dropdown` gives editable month AND year selects (not just month).
          captionLayout="dropdown"
          startMonth={new Date(1970, 0)}
          endMonth={new Date(2100, 11)}
          // Always render 6 week rows so the popover height never jumps when
          // moving between months with 4/5/6 weeks.
          fixedWeeks
        />
      </PopoverContent>
    </Popover>
  );
}
