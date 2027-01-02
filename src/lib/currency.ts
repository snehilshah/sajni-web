import { useSyncExternalStore } from 'react';

import { readLocal, writeLocal } from '@/lib/storage';

// The currency amounts are shown in: its sign and its digit grouping. Display
// only, chosen in Settings and kept on the device; nothing is converted, and
// what's stored doesn't change.

export type Currency = 'INR' | 'USD';

export const CURRENCIES: Record<Currency, { label: string; symbol: string; locale: string; icon: 'rupee' | 'dollar' }> =
  {
    INR: { label: 'Rupees', symbol: '₹', locale: 'en-IN', icon: 'rupee' },
    USD: { label: 'Dollars', symbol: '$', locale: 'en-US', icon: 'dollar' },
  };

const KEY = 'sajni:currency';
const listeners = new Set<() => void>();
let current: Currency = readLocal(KEY) === 'USD' ? 'USD' : 'INR';

export const getCurrency = (): Currency => current;

export function setCurrency(next: Currency) {
  current = next;
  writeLocal(KEY, next);
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export const useCurrency = (): Currency => useSyncExternalStore(subscribe, getCurrency);
