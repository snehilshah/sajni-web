import type { ReactNode } from 'react';

import { CurrencyMark } from '@/components/ui/currency-mark';
import { useCurrency } from '@/lib/currency';
import { cn } from '@/lib/utils';

import { useFinancePrivacy } from './useFinancePrivacy';
import { MONEY_MASK, moneyParts } from './utils';

/** A money figure, typeset: fixed-width digits so columns line up,
 *  the currency sign our own smaller, muted mark, paise a touch lighter (`.money` in index.css).
 *  Always formatMoney's exact two decimals. `sign` prefixes a +/− the caller
 *  derives from the transaction type; a negative value carries its own.
 *  Masked, the figure shows no sign: "+***" never lines up with "***". */
export function Money({
  value,
  sign,
  className,
  privacy: privacyOverride,
}: {
  value: number;
  sign?: string;
  className?: string;
  /** Force masking on/off; Finance's privacy toggle otherwise. Journal passes false. */
  privacy?: boolean;
}) {
  const privacyMode = useFinancePrivacy();
  const privacy = privacyOverride ?? privacyMode;
  const currency = useCurrency();
  const parts = moneyParts(value, privacy, currency);
  if (!parts) return <span className={cn('money', className)}>{MONEY_MASK}</span>;
  return (
    <span className={cn('money', className)}>
      {sign}
      {parts.sign}
      <CurrencyMark currency={currency} />
      {parts.whole}
      <span className="money-fraction">{parts.fraction}</span>
    </span>
  );
}

/** A +/− written in front of a figure; hidden while privacy masks figures. */
export function MoneySign({ children }: { children: ReactNode }) {
  return useFinancePrivacy() ? null : <>{children}</>;
}
