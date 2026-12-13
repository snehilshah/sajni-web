import { useState } from 'react';

/**
 * Runs `update` while rendering, on mount and whenever one of `deps` changes
 * (compared with Object.is): state that follows a prop, like a form filled
 * when its dialog opens. React's "adjust state while rendering" pattern, so
 * there is no extra render showing the old values, as an effect would give.
 * `update` may only set this component's own state (no refs, no router, no
 * other component's state); anything else stays in an effect.
 */
export function useOnChange(deps: readonly unknown[], update: () => void) {
  const [seen, setSeen] = useState<readonly unknown[] | null>(null);
  if (seen === null || deps.some((d, i) => !Object.is(d, seen[i]))) {
    setSeen(deps);
    update();
  }
}
