import { createContext, useContext } from 'react';

import type { PixelIconName } from '@/components/ui/pixel-icon';
import { CURRENCIES, useCurrency } from '@/lib/currency';

export interface NavItem {
  path: string;
  label: string;
  icon: PixelIconName;
}

// The primary navigation destinations.
export const NAV_ITEMS: NavItem[] = [
  { path: '/', label: 'Today', icon: 'home' },
  { path: '/notes', label: 'Notes', icon: 'pen-nib' },
  { path: '/memos', label: 'Memos', icon: 'notebook' },
  { path: '/journal', label: 'Journal', icon: 'book' },
  { path: '/tasks', label: 'Tasks', icon: 'check-list' },
  { path: '/habits', label: 'Habits', icon: 'fire' },
  { path: '/projects', label: 'Projects', icon: 'sparkles' },
  { path: '/media', label: 'Media', icon: 'video-camera' },
  { path: '/finance', label: 'Finance', icon: 'rupee' },
  { path: '/analytics', label: 'Analytics', icon: 'analytics' },
];

/** An item's icon; Finance wears the coin of the currency in use. */
export function useNavIcon(): (icon: PixelIconName) => PixelIconName {
  const coin = CURRENCIES[useCurrency()].icon;
  return (icon) => (icon === 'rupee' ? coin : icon);
}

export function isActivePath(pathname: string, path: string): boolean {
  return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(path + '/');
}

// `calm` is raised by a document page while the user writes (Notes): the
// mobile dock steps away. The sidebar stays put.
export const NavChromeContext = createContext<{ setCalm: (b: boolean) => void }>({ setCalm: () => {} });

export function useNavChrome() {
  return useContext(NavChromeContext);
}
