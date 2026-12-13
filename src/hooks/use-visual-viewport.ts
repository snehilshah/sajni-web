import { useSyncExternalStore } from 'react';

// Tracks the *visual* viewport while a full-height mobile surface (chat
// sheet, media form sheet) is open, so a sticky footer / input stays
// above the on-screen keyboard. On iOS Safari the layout viewport keeps
// its size when the keyboard appears — dvh units don't shrink — so a
// fixed full-height sheet leaves controls hidden behind the keyboard.
// visualViewport reports the truth on both platforms; offsetTop covers
// iOS pushing the viewport upward.
type Box = { height: number; top: number };

function subscribe(onChange: () => void) {
  const vv = window.visualViewport;
  vv?.addEventListener('resize', onChange);
  vv?.addEventListener('scroll', onChange);
  return () => {
    vv?.removeEventListener('resize', onChange);
    vv?.removeEventListener('scroll', onChange);
  };
}

// The same object while the numbers hold, as useSyncExternalStore needs.
let last: Box | null = null;
function measure(): Box | null {
  const vv = window.visualViewport;
  if (!vv) return null;
  const height = Math.round(vv.height);
  const top = Math.round(vv.offsetTop);
  if (last?.height !== height || last.top !== top) last = { height, top };
  return last;
}

const none = () => null;

export function useVisualViewportBox(active: boolean) {
  return useSyncExternalStore(active ? subscribe : noSubscribe, active ? measure : none, none);
}

const noSubscribe = () => () => {};
