import { useEffect, useRef, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

import type { User } from '@/auth/AuthContext';
import { NAV_ITEMS, isActivePath, useNavIcon } from '@/components/nav-chrome';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { PanelLeft, Search, Sparkles } from '@/components/ui/icons';
import { PixelIcon } from '@/components/ui/pixel-icon';
import { placeHref } from '@/lib/sessionState';
import { SIDEBAR_CLOSED, SIDEBAR_OPEN } from '@/lib/sidebar';
import { cn } from '@/lib/utils';

const ROW =
  'flex h-10 w-full shrink-0 items-center overflow-hidden rounded-full text-left text-sm transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-inset';

/** The icon's 44px slot and the label beside it. The slot never changes, so
 *  minimising only narrows the row and fades the label: no icon moves. */
function RowBody({ icon, label, open, hint }: { icon: ReactNode; label: string; open: boolean; hint?: string }) {
  return (
    <>
      <span className="inline-flex h-10 w-11 shrink-0 items-center justify-center">{icon}</span>
      <span
        aria-hidden
        className={cn(
          'flex w-36 shrink-0 items-center pl-1 transition-opacity duration-150 motion-reduce:transition-none',
          !open && 'opacity-0',
        )}
      >
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {hint && <span className="mono text-xs text-muted-foreground">{hint}</span>}
      </span>
    </>
  );
}

/** The desktop menu: every space by name down the left edge, Search, Sajni and
 *  the account at the foot. Minimises to its icons (lib/sidebar). */
export default function Sidebar({
  pathname,
  open,
  onToggle,
  onOpenCommand,
  chatDocked,
  onCloseChat,
  user,
  userMenuContent,
  accountMenuOpen,
  setAccountMenuOpen,
}: {
  pathname: string;
  open: boolean;
  onToggle: () => void;
  onOpenCommand: () => void;
  /** Sajni is docked open: its row shows on and closes it. */
  chatDocked: boolean;
  onCloseChat: () => void;
  user: User;
  userMenuContent: ReactNode;
  accountMenuOpen: boolean;
  setAccountMenuOpen: (open: boolean) => void;
}) {
  const navIcon = useNavIcon();
  const activeIndex = NAV_ITEMS.findIndex(({ path }) => isActivePath(pathname, path));
  const navRef = useRef<HTMLElement>(null);
  // A short window scrolls the list: keep the current space in sight.
  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);
  const idle = 'text-muted-foreground hover:bg-[hsl(var(--on-surface)/0.05)] hover:text-foreground';
  // Minimised, a row's name shows as its tooltip.
  const tip = (label: string) => (open ? undefined : label);
  const toggleLabel = open ? 'Minimise sidebar' : 'Open sidebar';
  const chatLabel = chatDocked ? 'Close Sajni' : 'Ask Sajni';

  return (
    <aside
      style={{ width: open ? SIDEBAR_OPEN : SIDEBAR_CLOSED }}
      className="relative z-30 flex h-full shrink-0 flex-col overflow-hidden bg-surface-container-low px-3 pt-[calc(env(safe-area-inset-top,0px)+14px)] pb-3 transition-[width] duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none dark:bg-surface-container-lowest"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={toggleLabel}
        title={toggleLabel}
        className={cn(ROW, 'mb-3 text-foreground hover:bg-[hsl(var(--on-surface)/0.05)]')}
      >
        <span className="inline-flex h-10 w-11 shrink-0 items-center justify-center">
          <PanelLeft className="size-5 text-muted-foreground" />
        </span>
        <span
          aria-hidden
          className={cn(
            'serif shrink-0 pl-1 text-xl font-semibold tracking-tight transition-opacity duration-150 motion-reduce:transition-none',
            !open && 'opacity-0',
          )}
        >
          Sajni
        </span>
      </button>

      <nav ref={navRef} aria-label="Primary" className="no-scrollbar min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
        <div className="flex flex-col gap-0.5">
          {NAV_ITEMS.map(({ path, label, icon }, i) => {
            const active = i === activeIndex;
            return (
              <NavLink
                key={path}
                // The space's last page this session (lib/sessionState); its
                // start when you're already in it.
                to={active ? path : placeHref(path, '')}
                end={path === '/'}
                aria-label={label}
                title={tip(label)}
                className={cn(
                  ROW,
                  active ? 'bg-[hsl(var(--on-surface)/0.09)] font-semibold text-foreground' : cn('font-medium', idle),
                )}
              >
                <RowBody
                  open={open}
                  label={label}
                  icon={<PixelIcon name={navIcon(icon)} solid={active} className="size-5 shrink-0" />}
                />
              </NavLink>
            );
          })}
        </div>
      </nav>

      <div className="flex shrink-0 flex-col gap-0.5 pt-3">
        <button
          type="button"
          onClick={onOpenCommand}
          aria-label="Search"
          title={tip('Search (⌘K)')}
          className={cn(ROW, 'font-medium', idle)}
        >
          <RowBody open={open} label="Search" hint="⌘K" icon={<Search className="size-5" />} />
        </button>
        <button
          type="button"
          onClick={() => (chatDocked ? onCloseChat() : window.dispatchEvent(new CustomEvent('chat:open')))}
          aria-label={chatLabel}
          aria-pressed={chatDocked}
          title={tip(chatLabel)}
          className={cn(ROW, 'font-medium', chatDocked ? 'bg-[hsl(var(--on-surface)/0.09)] text-foreground' : idle)}
        >
          <RowBody open={open} label="Ask Sajni" icon={<Sparkles className="size-5" />} />
        </button>
        <DropdownMenu open={accountMenuOpen} onOpenChange={setAccountMenuOpen}>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                aria-label="Account"
                title={tip('Account')}
                className={cn(ROW, 'font-medium', idle)}
              >
                <RowBody
                  open={open}
                  label={user.name || 'Account'}
                  icon={<ProfileAvatar user={user} size={28} view="nav" />}
                />
              </button>
            }
          />
          <DropdownMenuContent side="right" align="end" sideOffset={12} className="w-[300px]">
            {userMenuContent}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}
