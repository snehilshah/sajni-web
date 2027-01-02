import { useCallback, useContext } from 'react';

import { useCurrency } from '@/lib/currency';

import { FinancePrivacyContext } from './finance-privacy-context';
import { formatMoney as formatMoneyValue, formatPercent as formatPercentValue, isPrivacyMode } from './utils';

export function useFinancePrivacy(): boolean {
  const privacy = useContext(FinancePrivacyContext);
  return privacy ?? isPrivacyMode();
}

// Privacy and currency are explicit formatter dependencies so React Compiler
// cannot reuse an old figure after either changes. Consumers rerender through context;
// data-owning tabs stay mounted, so no fetch effect runs again.
export function useFinanceFormatters() {
  const privacy = useFinancePrivacy();
  const currency = useCurrency();
  const formatMoney = useCallback((amount: number) => formatMoneyValue(amount, privacy, currency), [privacy, currency]);
  const formatPercent = useCallback(
    (value: number, fractionDigits = 0) => formatPercentValue(value, fractionDigits, privacy),
    [privacy],
  );
  return { formatMoney, formatPercent };
}
