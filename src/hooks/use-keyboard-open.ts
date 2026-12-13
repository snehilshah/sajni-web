import { useSyncExternalStore } from 'react';

// True while the on-screen keyboard is (very likely) up: the visual
// viewport is meaningfully shorter than the layout viewport. Used to
// slide the mobile bottom dock out of the way while typing.
const KEYBOARD_MIN_PX = 140;

function subscribe(onChange: () => void) {
  const vv = window.visualViewport;
  vv?.addEventListener('resize', onChange);
  return () => vv?.removeEventListener('resize', onChange);
}

const keyboardUp = () => {
  const vv = window.visualViewport;
  return !!vv && window.innerHeight - vv.height > KEYBOARD_MIN_PX;
};
const never = () => false;
const noSubscribe = () => () => {};

export function useKeyboardOpen(enabled = true) {
  return useSyncExternalStore(enabled ? subscribe : noSubscribe, enabled ? keyboardUp : never, never);
}
