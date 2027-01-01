// The desktop sidebar's two widths and whether it's open, remembered per
// device. Until it's been toggled, narrow windows start minimised.
export const SIDEBAR_OPEN = 232;
export const SIDEBAR_CLOSED = 68;
const KEY = 'sajni-sidebar-open';

export function readSidebarOpen(): boolean {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return saved === '1';
  } catch {
    /* private mode */
  }
  return window.innerWidth >= 1100;
}

export function saveSidebarOpen(open: boolean) {
  try {
    localStorage.setItem(KEY, open ? '1' : '0');
  } catch {
    /* private mode */
  }
}
