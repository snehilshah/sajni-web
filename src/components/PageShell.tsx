import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
  type Ref,
} from 'react';
import { createPortal } from 'react-dom';

import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

// Content clearance for the page header, which floats over the body: scrollers pad
// their tops to start below it (safe+10, h48).
export function chromeClearance(isMobile: boolean): string {
  return `calc(env(safe-area-inset-top, 0px) + ${isMobile ? 68 : 70}px)`;
}

/** Gives the header the scrollbar gutter its scroller keeps (each browser has
 *  its own width), so both centre on the same column. Set on the page root,
 *  before paint. */
export function usePageGutter(ref: React.RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const el = ref.current;
    el?.parentElement?.style.setProperty('--page-gutter', `${el.offsetWidth - el.clientWidth}px`);
  }, [ref]);
}

// The page column: max width + horizontal padding shared by the page header
// and the scroll body, so both sit on the same leading/trailing edges (the
// edge rule, DESIGN.md). Pages with a different body width pass their own.
export const PAGE_COLUMN = 'max-w-6xl px-4 md:px-8';

const ActionsSlotContext = createContext<HTMLElement | null>(null);

/** The header's buttons, from a body that shares its header with other tabs
 *  (`PageShell actionsSlot`): the header stays mounted, only these change. */
export function PageActions({ children }: { children: ReactNode }) {
  const slot = useContext(ActionsSlotContext);
  return slot && createPortal(children, slot);
}

// PageChrome — the page's header: one flat row on the page column's edges.
// Title and tabs start on the leading edge, actions end on the trailing edge.
// It sits in the page (whose root must be `relative`) over the scroll body and
// never moves or changes shape: not on scroll, not between tabs.
export function PageChrome({
  title,
  leading,
  navigation,
  actions,
  actionsRef,
  columnClassName = PAGE_COLUMN,
}: {
  title: ReactNode;
  leading?: ReactNode;
  navigation?: ReactNode;
  actions?: ReactNode;
  /** An empty slot for the body's own `PageActions`. */
  actionsRef?: Ref<HTMLDivElement>;
  /** Width + horizontal padding of the page body this header aligns to. */
  columnClassName?: string;
}) {
  return (
    <div
      className="absolute top-0 left-0 z-40 bg-[hsl(var(--background))] pt-[calc(env(safe-area-inset-top,0px)+10px)]"
      // Short of the scrollbar, which stays visible and grabbable.
      style={{ right: 'var(--page-gutter, 0px)' }}
    >
      <header className={cn('mx-auto flex min-h-12 w-full min-w-0 items-center gap-4', columnClassName)}>
        {leading && <div className="flex shrink-0 items-center">{leading}</div>}
        {/* Not an <h1>: that carries the display face (index.css). */}
        <div
          role="heading"
          aria-level={1}
          className="serif max-w-[150px] shrink-0 truncate text-xl font-semibold tracking-tight"
        >
          {title}
        </div>
        {navigation && <div className="min-w-0 flex-1 overflow-hidden">{navigation}</div>}
        {(actions || actionsRef) && (
          <div ref={actionsRef} className="ml-auto flex shrink-0 items-center gap-1.5">
            {actions}
          </div>
        )}
      </header>
    </div>
  );
}

// PageShell — the header + scroll body.
export default function PageShell({
  title,
  leading,
  actions,
  actionsSlot = false,
  scrollKey,
  navigation,
  children,
  contentClassName,
  columnClassName = PAGE_COLUMN,
  hideScrollbar = false,
}: {
  title: ReactNode;
  leading?: ReactNode;
  actions?: ReactNode;
  /** The body brings its own buttons with `PageActions`. */
  actionsSlot?: boolean;
  /** A change (another tab) starts the body from the top again. */
  scrollKey?: string;
  navigation?: ReactNode;
  children: ReactNode;
  contentClassName?: string;
  /** Width + horizontal padding shared by the header and the body. */
  columnClassName?: string;
  hideScrollbar?: boolean;
}) {
  const isMobile = useIsMobile();

  const scrollRef = useRef<HTMLDivElement>(null);
  usePageGutter(scrollRef);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [scrollKey]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <PageChrome
        title={title}
        leading={leading}
        navigation={navigation}
        actions={actions}
        actionsRef={actionsSlot ? setSlot : undefined}
        columnClassName={columnClassName}
      />

      {/* stable-scrollbar reserves the scrollbar gutter so content doesn't
          shift sideways when a page grows tall enough to show the bar (e.g.
          expanding the missed-tasks banner). No gutter needed when the bar
          is hidden outright. */}
      <div
        ref={scrollRef}
        className={cn(
          'page-fade-in min-h-0 flex-1 overflow-y-auto overscroll-contain',
          hideScrollbar ? 'no-scrollbar' : 'stable-scrollbar',
        )}
        style={{ paddingTop: chromeClearance(isMobile) }}
      >
        <div
          className={
            contentClassName ?? cn('mx-auto flex w-full flex-col gap-6 pt-5 pb-28 md:pt-6 md:pb-20', columnClassName)
          }
        >
          <ActionsSlotContext value={slot}>{children}</ActionsSlotContext>
        </div>
      </div>
    </div>
  );
}

export interface PageShellTabOption<V extends string = string> {
  value: V;
  label: ReactNode;
  icon?: ComponentType<{ className?: string }>;
  disabled?: boolean;
}

export function PageShellTabs<V extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  className,
  bare = false,
}: {
  value: V;
  options: readonly PageShellTabOption<V>[];
  onChange: (value: V) => void;
  ariaLabel: string;
  className?: string;
  /** Bare = no bordered container; for the page header. */
  bare?: boolean;
}) {
  // Overflow edges: tabs never clip silently. When the row scrolls, the
  // overflowing end fades out, and the active tab is kept in view.
  const navRef = useRef<HTMLElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const measure = () =>
      setEdges({
        start: el.scrollLeft > 1,
        end: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
      });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener('scroll', measure, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', measure);
    };
  }, []);
  useEffect(() => {
    navRef.current
      ?.querySelector<HTMLElement>('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [value]);
  const fadeMask =
    edges.start || edges.end
      ? `linear-gradient(to right, ${edges.start ? 'transparent, black 24px' : 'black'}, ${edges.end ? 'black calc(100% - 24px), transparent' : 'black'})`
      : undefined;

  return (
    <nav
      ref={navRef}
      aria-label={ariaLabel}
      className={cn('no-scrollbar max-w-full min-w-0 overflow-x-auto overflow-y-hidden', className)}
      style={fadeMask ? { maskImage: fadeMask, WebkitMaskImage: fadeMask } : undefined}
    >
      <div
        className={cn(
          'flex w-max max-w-none items-center gap-1',
          !bare && 'mx-auto',
          bare
            ? 'p-0.5'
            : 'rounded-[28px] border border-[hsl(var(--outline-variant))] bg-[hsl(var(--surface-container))] p-1',
        )}
      >
        {options.map((option) => {
          const Icon = option.icon;
          const active = option.value === value;

          return (
            <button
              key={option.value}
              type="button"
              disabled={option.disabled}
              aria-current={active ? 'page' : undefined}
              aria-pressed={active}
              aria-label={typeof option.label === 'string' ? option.label : undefined}
              onClick={() => onChange(option.value)}
              className={cn(
                'inline-flex items-center justify-center rounded-[22px] px-2.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50 sm:px-3 sm:text-sm',
                bare ? 'h-9' : 'h-9 sm:h-10',
                active
                  ? 'bg-[hsl(var(--secondary-container))] text-[hsl(var(--on-secondary-container))]'
                  : 'text-muted-foreground hover:bg-[hsl(var(--on-surface)/0.07)] hover:text-foreground',
              )}
            >
              {Icon && <Icon className="size-3.5 shrink-0" />}
              <span className={Icon ? 'ml-1.5 sm:ml-2' : undefined}>{option.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
