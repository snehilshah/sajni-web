import { CURRENCIES, type Currency } from '@/lib/currency';

// Our own ₹ and $, drawn as tall as a digit and in the text's colour, so a
// figure looks the same in any font. `.currency-mark` (index.css) sizes them.
export const SIGN: Record<Currency, string> = {
  INR: 'M2 2H12M2 6.4H12M2 2H5.2A4.4 4.4 0 0 1 5.2 10.8H2.4L10 18',
  USD: 'M7 0V20M12 5.4A4.4 3.4 0 0 0 7.6 2.6H6.4A4.2 3.5 0 0 0 6.4 9.7H7.6A4.2 3.8 0 0 1 7.6 17.4H6.4A4.4 3.4 0 0 1 2 14.6',
};

export function CurrencyMark({ currency }: { currency: Currency }) {
  return (
    <>
      <svg className="currency-mark" viewBox="0 0 14 20" fill="none" stroke="currentColor" aria-hidden>
        <path d={SIGN[currency]} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="sr-only">{CURRENCIES[currency].symbol}</span>
    </>
  );
}
