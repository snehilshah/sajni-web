import { createContext, useContext } from 'react';

import { Coin } from '@/components/ui/coin';
import {
  BookOpen,
  ChartColumn,
  CheckSquare,
  Film,
  Flame,
  Home,
  Lightbulb,
  Notebook,
  StickyNote,
  type IconType,
} from '@/components/ui/icons';

export interface NavItem {
  path: string;
  label: string;
  icon: IconType;
}

// The primary navigation destinations.
export const NAV_ITEMS: NavItem[] = [
  { path: '/', label: 'Today', icon: Home },
  { path: '/notes', label: 'Notes', icon: Notebook },
  { path: '/memos', label: 'Memos', icon: StickyNote },
  { path: '/journal', label: 'Journal', icon: BookOpen },
  { path: '/tasks', label: 'Tasks', icon: CheckSquare },
  { path: '/habits', label: 'Habits', icon: Flame },
  { path: '/projects', label: 'Projects', icon: Lightbulb },
  { path: '/media', label: 'Media', icon: Film },
  { path: '/finance', label: 'Finance', icon: Coin },
  { path: '/analytics', label: 'Analytics', icon: ChartColumn },
];

export function isActivePath(pathname: string, path: string): boolean {
  return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(path + '/');
}

// `calm` is raised by a document page while the user writes (Notes): the
// mobile dock steps away. The sidebar stays put.
export const NavChromeContext = createContext<{ setCalm: (b: boolean) => void }>({ setCalm: () => {} });

export function useNavChrome() {
  return useContext(NavChromeContext);
}
