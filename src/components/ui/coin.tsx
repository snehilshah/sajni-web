import { SIGN } from '@/components/ui/currency-mark';
import type { IconType } from '@/components/ui/icons';
import { useCurrency } from '@/lib/currency';

/** Finance's icon: a coin with the sign of the currency in use, drawn to match
 *  the other icons. */
export const Coin: IconType = ({ size = 24, filled = false, children: _children, ...props }) => {
  const sign = (
    <path
      d={SIGN[useCurrency()]}
      transform="translate(7.8 6.2) scale(0.6 0.58)"
      fill="none"
      stroke={filled ? 'black' : 'currentColor'}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" {...props}>
      {filled ? (
        <>
          <mask id="coin-sign">
            <rect width="24" height="24" fill="white" />
            {sign}
          </mask>
          <circle cx="12" cy="12" r="10" fill="currentColor" mask="url(#coin-sign)" />
        </>
      ) : (
        <>
          <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.5" />
          {sign}
        </>
      )}
    </svg>
  );
};
