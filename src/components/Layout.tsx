import { Suspense, useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import ErrorBoundary from '@/components/ErrorBoundary';
import { lazyPage, prefetchPages } from '@/lib/lazyPage';
import { AnimatePresence, motion, useMotionValue } from 'framer-motion';
import { LogOut, Search, Settings, Sparkles, Loader2, BookOpen, History } from '@/components/ui/icons';
import { useAuth, type User } from '@/auth/AuthContext';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import type { ChatOpenDetail, ChatOpenRequest } from '@/components/AIChat';
import Backdrop from '@/components/Backdrop';
import { NAV_ITEMS, NavChromeContext, isActivePath } from '@/components/nav-chrome';
import { DockNavIcon } from '@/components/FloatingBar';
import Sidebar from '@/components/Sidebar';
import { SIDEBAR_CLOSED, SIDEBAR_OPEN, readSidebarOpen, saveSidebarOpen } from '@/lib/sidebar';
import { rememberPlace } from '@/lib/sessionState';
import { useIsMobile } from '@/hooks/use-mobile';
import { useKeyboardOpen } from '@/hooks/use-keyboard-open';
import { cn } from '@/lib/utils';
import { readDockWidth, saveDockWidth, useDockMode } from '@/lib/chatDock';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const CommandPalette = lazyPage(() => import('@/components/CommandPalette'));
const AIChat = lazyPage(() => import('@/components/AIChat'));

function MenuRow({
  icon: Icon,
  label,
  hint,
  onClick,
  danger,
  disabled,
  spinning,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  hint?: ReactNode;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
  spinning?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || spinning}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors',
        danger
          ? 'text-destructive hover:bg-[hsl(var(--error-container))]'
          : 'text-foreground/90 hover:bg-[hsl(var(--on-surface)/0.08)]',
        (disabled || spinning) && 'cursor-not-allowed opacity-50',
      )}
    >
      <Icon className={cn('size-4 shrink-0', spinning && 'animate-spin')} />
      <span className="flex-1">{label}</span>
      {hint && <span className="mono text-xs tracking-[0.05em] text-muted-foreground">{hint}</span>}
    </button>
  );
}

function UserMenuBody({
  user,
  onOpenCommand,
  onOpenChat,
  onSettings,
  onDocs,
  onChangelog,
  onSignOut,
  onAction,
  signingOut,
}: {
  user: User;
  onOpenCommand: () => void;
  onOpenChat: () => void;
  onSettings: () => void;
  onDocs: () => void;
  onChangelog: () => void;
  onSignOut: () => void;
  onAction?: () => void;
  signingOut: boolean;
}) {
  const runAction = (action: () => void) => () => {
    onAction?.();
    action();
  };

  return (
    <div className="p-1">
      <div className="flex items-center gap-3.5 px-3 pt-3 pb-2">
        <ProfileAvatar user={user} size={64} />
        <div className="min-w-0">
          <div className="serif truncate text-sm leading-tight font-semibold">{user.name || 'Sajni user'}</div>
          <div className="mt-1 truncate text-xs text-muted-foreground">{user.email}</div>
        </div>
      </div>
      <div className="sajni-sep my-2" />
      <MenuRow icon={Search} label="Search" hint="⌘K" onClick={runAction(onOpenCommand)} />
      <MenuRow icon={Sparkles} label="Ask Sajni" onClick={runAction(onOpenChat)} />
      <div className="sajni-sep my-2" />
      <MenuRow icon={Settings} label="Settings" onClick={runAction(onSettings)} />
      <MenuRow icon={BookOpen} label="Field guide" hint="/docs" onClick={runAction(onDocs)} />
      <MenuRow icon={History} label="What's new" hint="/changelog" onClick={runAction(onChangelog)} />
      <MenuRow
        icon={signingOut ? Loader2 : LogOut}
        label={signingOut ? 'Signing out…' : 'Sign out'}
        danger
        spinning={signingOut}
        onClick={runAction(onSignOut)}
      />
    </div>
  );
}

// ─── Bottom dock (mobile) ────────────────────────────────────────────────
// Always visible: nav must stay in thumb reach. Icons scroll horizontally
// when they overflow; search + avatar are pinned at the trailing edge.
/** Pixels of the layout viewport hidden under browser chrome at the bottom
 *  (a bottom URL bar that overlays instead of resizing). Zero when the
 *  browser resizes the viewport, zoomed in, or the keyboard is the cause. */
function useBottomOcclusion() {
  const [px, setPx] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      const gap = window.innerHeight - (vv.height + vv.offsetTop);
      // > 160px is the on-screen keyboard (the dock hides for that anyway).
      setPx(vv.scale > 1.01 || gap < 1 || gap > 160 ? 0 : Math.round(gap));
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);
  return px;
}

function BottomDock({
  pathname,
  hidden,
  onOpenCommand,
  userMenuContent,
  user,
  accountMenuOpen,
  setAccountMenuOpen,
}: {
  pathname: string;
  hidden: boolean;
  onOpenCommand: () => void;
  userMenuContent: ReactNode;
  user: User;
  accountMenuOpen: boolean;
  setAccountMenuOpen: (open: boolean) => void;
}) {
  const pointerX = useMotionValue(Infinity);
  const occluded = useBottomOcclusion();
  return (
    <motion.div
      initial={false}
      // Slides fully off-screen while the keyboard is up so typing gets
      // the whole shortened viewport.
      animate={{ transform: hidden ? 'translateY(96px)' : 'translateY(0)', opacity: hidden ? 0 : 1 }}
      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
      // Anchored to the 100dvh shell (absolute), not the layout viewport
      // (fixed): a bottom URL bar shrinks dvh as it slides in, so the dock
      // rides above it instead of being covered. `occluded` covers browsers
      // that overlay their bar without resizing the viewport.
      className="pointer-events-none absolute inset-x-0 z-40 flex justify-center px-3 md:hidden"
      style={{ bottom: `calc(env(safe-area-inset-bottom, 0px) + ${10 + occluded}px)` }}
    >
      <nav
        className="pointer-events-auto flex h-14 max-w-full items-center gap-0.5 rounded-full pr-2 pl-1.5 glass-island"
        aria-label="Primary"
      >
        <div
          className="no-scrollbar flex items-center gap-0.5 overflow-x-auto"
          // Magnify under the thumb while sliding across; settle on lift.
          onTouchMove={(e) => pointerX.set(e.touches[0]?.clientX ?? Infinity)}
          onTouchEnd={() => pointerX.set(Infinity)}
          onTouchCancel={() => pointerX.set(Infinity)}
        >
          {NAV_ITEMS.map(({ path, label, icon }) => (
            <DockNavIcon
              key={path}
              pointerX={pointerX}
              path={path}
              label={label}
              icon={icon}
              isActive={isActivePath(pathname, path)}
              base={44}
              max={52}
              activeLayoutId="dock-active"
            />
          ))}
        </div>
        <span className="mx-0.5 h-5 w-px shrink-0 bg-[hsl(var(--outline-variant))]" aria-hidden="true" />
        <button
          onClick={() => window.dispatchEvent(new CustomEvent('chat:open'))}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--primary-container))] text-[hsl(var(--on-primary-container))] transition-transform active:scale-[0.96]"
          title="Ask Sajni"
          aria-label="Ask Sajni"
        >
          <Sparkles className="size-[19px]" />
        </button>
        <button
          onClick={onOpenCommand}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors active:bg-[hsl(var(--on-surface)/0.08)]"
          title="Ask anything"
          aria-label="Ask anything"
        >
          <Search className="size-[19px]" />
        </button>
        <DropdownMenu open={accountMenuOpen} onOpenChange={setAccountMenuOpen}>
          <DropdownMenuTrigger
            render={
              <button
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/45 active:scale-[0.96] active:bg-[hsl(var(--on-surface)/0.08)]"
                title="Account"
                aria-label="Account"
              >
                <ProfileAvatar user={user} size={32} view="nav" />
              </button>
            }
          />
          <DropdownMenuContent align="end" side="top" sideOffset={12} className="w-[300px]">
            {userMenuContent}
          </DropdownMenuContent>
        </DropdownMenu>
      </nav>
    </motion.div>
  );
}

// ─── Layout root ────────────────────────────────────────────────────────
// Desktop: the sidebar (Sidebar.tsx) beside the page. Phones: the bottom dock.
// Each page owns its header (PageShell).
export default function Layout() {
  const location = useLocation();
  useEffect(() => {
    rememberPlace(location.pathname, location.search);
  }, [location.pathname, location.search]);
  // Signed in: fetch every screen's chunk once idle (lib/lazyPage).
  useEffect(() => {
    prefetchPages();
  }, []);
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const isMobile = useIsMobile();
  const keyboardOpen = useKeyboardOpen(isMobile);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [chatOpenRequest, setChatOpenRequest] = useState<ChatOpenRequest | null>(null);
  const dockMode = useDockMode();
  const [dockWidth, setDockWidth] = useState(readDockWidth);
  useEffect(() => {
    saveDockWidth(dockWidth);
  }, [dockWidth]);
  const docked = aiChatOpen && dockMode !== 'sheet';
  const [sidebarOpen, setSidebarOpen] = useState(readSidebarOpen);
  const toggleSidebar = () => {
    saveSidebarOpen(!sidebarOpen);
    setSidebarOpen(!sidebarOpen);
  };
  // For page panels fixed to the window: they start where the sidebar ends.
  const navInset = isMobile ? 0 : sidebarOpen ? SIDEBAR_OPEN : SIDEBAR_CLOSED;
  // Toasts keep clear of a panel that pushes the page aside.
  const dockInset = docked && dockMode === 'push' ? dockWidth : 0;
  useEffect(() => {
    document.documentElement.style.setProperty('--dock-inset', `${dockInset}px`);
  }, [dockInset]);
  const [accountMenuState, setAccountMenuState] = useState({ pathname: location.pathname, open: false });
  const [signingOut, setSigningOut] = useState(false);

  // Calm is per page: leaving the page drops it.
  const [calmState, setCalmState] = useState({ pathname: location.pathname, calm: false });
  const calm = calmState.pathname === location.pathname && calmState.calm;
  const setCalm = useCallback(
    (value: boolean) => {
      setCalmState((previous) =>
        previous.pathname === location.pathname && previous.calm === value
          ? previous
          : { pathname: location.pathname, calm: value },
      );
    },
    [location.pathname],
  );
  const chromeCtx = useMemo(() => ({ setCalm }), [setCalm]);

  const accountMenuOpen = accountMenuState.pathname === location.pathname && accountMenuState.open;
  const setAccountMenuOpen = useCallback(
    (open: boolean) => {
      setAccountMenuState({ pathname: location.pathname, open });
    },
    [location.pathname],
  );

  const setAIChatOpen = useCallback((open: boolean) => {
    setAiChatOpen(open);
    if (!open) setChatOpenRequest(null);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.key === 'k' || event.key === 'K') && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setCommandPaletteOpen((open) => !open);
      } else if (event.key === 'Escape') {
        setCommandPaletteOpen(false);
      }
    };
    const onPaletteOpen = () => setCommandPaletteOpen(true);
    const onChatOpen = (event: Event) => {
      setAiChatOpen(true);
      setChatOpenRequest({
        id: Date.now(),
        detail: (event as CustomEvent<ChatOpenDetail>).detail ?? {},
      });
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('palette:open', onPaletteOpen);
    window.addEventListener('chat:open', onChatOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('palette:open', onPaletteOpen);
      window.removeEventListener('chat:open', onChatOpen);
    };
  }, []);

  const openCommand = () => setCommandPaletteOpen(true);

  const onSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    await logout().finally(() => setSigningOut(false));
  };

  if (!user) return null;

  const userMenuBody = (
    <UserMenuBody
      user={user}
      onOpenCommand={openCommand}
      onOpenChat={() => {
        setChatOpenRequest(null);
        setAiChatOpen(true);
      }}
      onSettings={() => navigate('/settings')}
      onDocs={() => navigate('/docs')}
      onChangelog={() => navigate('/changelog')}
      onSignOut={onSignOut}
      onAction={() => setAccountMenuOpen(false)}
      signingOut={signingOut}
    />
  );

  return (
    <>
      <Backdrop />

      <div
        className="relative z-10 flex h-[100dvh] flex-col overflow-hidden text-foreground"
        style={{ '--nav-inset': `${navInset}px` } as CSSProperties}
      >
        {/* The page and, on desktop, the sidebar and docked Sajni beside it. */}
        <div className="relative flex min-h-0 flex-1">
          {!isMobile && (
            <Sidebar
              pathname={location.pathname}
              open={sidebarOpen}
              onToggle={toggleSidebar}
              onOpenCommand={openCommand}
              chatDocked={docked}
              onCloseChat={() => setAIChatOpen(false)}
              user={user}
              userMenuContent={userMenuBody}
              accountMenuOpen={accountMenuOpen}
              setAccountMenuOpen={setAccountMenuOpen}
            />
          )}
          <NavChromeContext.Provider value={chromeCtx}>
            <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              {/* Per page: a page that fails keeps the nav usable; navigating resets it.
                  Finance's tabs are paths of one page, which must stay mounted. */}
              <ErrorBoundary
                key={location.pathname.startsWith('/finance') ? '/finance' : location.pathname}
                resetKey={location.pathname}
              >
                <Outlet />
              </ErrorBoundary>
            </main>
          </NavChromeContext.Provider>
          <AnimatePresence initial={false}>
            {aiChatOpen && (
              <ErrorBoundary key="sajni" fallback={null}>
                <Suspense fallback={null}>
                  <AIChat
                    open
                    onOpenChange={setAIChatOpen}
                    openRequest={chatOpenRequest}
                    dock={
                      dockMode === 'sheet' ? undefined : { mode: dockMode, width: dockWidth, onResize: setDockWidth }
                    }
                  />
                </Suspense>
              </ErrorBoundary>
            )}
          </AnimatePresence>
        </div>

        {isMobile && (
          <BottomDock
            pathname={location.pathname}
            hidden={keyboardOpen || calm}
            onOpenCommand={openCommand}
            userMenuContent={userMenuBody}
            user={user}
            accountMenuOpen={accountMenuOpen}
            setAccountMenuOpen={setAccountMenuOpen}
          />
        )}

        {commandPaletteOpen && (
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <CommandPalette onOpenChange={setCommandPaletteOpen} />
            </Suspense>
          </ErrorBoundary>
        )}
      </div>
    </>
  );
}
