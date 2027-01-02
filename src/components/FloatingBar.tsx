import { useRef, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'framer-motion';

import { isActivePath, useNavIcon, type NavItem } from '@/components/nav-chrome';
import { PixelIcon } from '@/components/ui/pixel-icon';
import { SPATIAL } from '@/lib/motion';
import { placeHref } from '@/lib/sessionState';
import { cn } from '@/lib/utils';

// Set once the indicator has painted, so only later moves stretch.
let navLanded = false;

// ─── Dock icon — macOS-style proximity magnification ─────────────────────
// `pointerX` carries the pointer's clientX while it's over the dock
// (Infinity when it leaves); each icon springs its slot WIDTH by distance
// and scales its glyph to match. Subtle by design: +8px at dead centre,
// felt more than seen. Height and the active/hover circles stay at `base`:
// growing them swelled the circles into the pill's edges, so the bar
// seemed to bob up and down under the pointer.
export function DockNavIcon({
  pointerX,
  path,
  label,
  icon,
  isActive,
  base,
  max,
  activeLayoutId,
  hovered = false,
  hoverLayoutId,
  onHover,
}: {
  pointerX: MotionValue<number>;
  path: string;
  label: string;
  icon: Parameters<typeof PixelIcon>[0]['name'];
  isActive: boolean;
  base: number;
  max: number;
  activeLayoutId: string;
  /** True when this icon is the one being hovered — renders the shared
      hover circle here so framer slides it over from the previous icon. */
  hovered?: boolean;
  hoverLayoutId?: string;
  onHover?: () => void;
}) {
  const navIcon = useNavIcon();
  const ref = useRef<HTMLAnchorElement>(null);
  const distance = useTransform(pointerX, (x) => {
    const b = ref.current?.getBoundingClientRect();
    return b ? x - (b.left + b.width / 2) : Infinity;
  });
  const size = useSpring(useTransform(distance, [-96, 0, 96], [base, max, base]), {
    mass: 0.1,
    stiffness: 220,
    damping: 16,
  });
  const iconScale = useTransform(size, (s) => s / base);
  // A fixed base-sized circle centred in the (wider) slot.
  const circle = { width: base, left: '50%', marginLeft: -base / 2 };

  return (
    <NavLink
      ref={ref}
      // The space's last page this session (lib/sessionState); its start
      // when you're already in it.
      to={isActive ? path : placeHref(path, '')}
      end={path === '/'}
      title={label}
      aria-label={label}
      onMouseEnter={onHover}
      onFocus={onHover}
      className="flex shrink-0 items-center justify-center"
    >
      <motion.span
        style={{ width: size, height: base }}
        className={cn(
          // Kit press: the slot squeezes on the fast spring.
          'relative inline-flex items-center justify-center rounded-full transition-[color,background-color,transform] duration-[var(--dur-fast)] ease-fast active:scale-90',
          isActive
            ? 'text-[hsl(var(--on-secondary-container))]'
            : 'text-foreground/80 active:bg-[hsl(var(--on-surface)/0.08)]',
        )}
      >
        {isActive && (
          // Chosen = squarer (Kit): a rounded square, not a circle. It slides
          // over from the last icon on the spatial spring and stretches in
          // flight, landing with a small overshoot.
          <motion.span
            layoutId={activeLayoutId}
            style={circle}
            // The very first paint lands still; later moves stretch.
            initial={navLanded ? { scaleX: 1 } : false}
            animate={{ scaleX: [1, 1.45, 1] }}
            onAnimationComplete={() => {
              navLanded = true;
            }}
            transition={{ ...SPATIAL, scaleX: { duration: 0.42, times: [0, 0.35, 1], ease: [0.3, 0, 0.2, 1] } }}
            className="absolute inset-y-0 rounded-selected glass-tile"
          />
        )}
        {/* Shared-element hover circle, centred on the icon; the shared
            layoutId makes framer slide it here from whichever icon had it
            last. */}
        {!isActive && hovered && hoverLayoutId && (
          <motion.span
            layoutId={hoverLayoutId}
            style={circle}
            className="absolute inset-y-0 z-0 rounded-full bg-[hsl(var(--on-surface)/0.08)]"
            transition={{ type: 'spring', stiffness: 500, damping: 40, mass: 0.6 }}
          />
        )}
        <motion.span style={{ scale: iconScale }} className="relative z-10 inline-flex">
          <PixelIcon name={navIcon(icon)} solid={isActive} className={base >= 44 ? 'size-[20px]' : 'size-[19px]'} />
        </motion.span>
      </motion.span>
    </NavLink>
  );
}

/** A floating frosted pill of icon links with a sliding indicator, hover and
 *  magnification; `children` are extra buttons after a divider. It was the
 *  desktop menu before the sidebar. Not used today: the owner is keeping it to
 *  reuse elsewhere, so don't remove it as dead code. The caller places it. */
export default function FloatingBar({
  items,
  pathname,
  label,
  id = 'floating',
  children,
}: {
  items: NavItem[];
  pathname: string;
  /** Names the bar for screen readers. */
  label: string;
  /** Unique per bar on screen: the indicator slides within one bar. */
  id?: string;
  children?: ReactNode;
}) {
  const pointerX = useMotionValue(Infinity);
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);
  // The hover circle uses a shared layoutId so it SLIDES between icons. But
  // framer remembers a layoutId's last box across unmount, which makes it
  // "fly in" from there when it reappears. So we bump `session` (→ a fresh
  // layoutId) every time the circle appears from nothing — a brand-new id
  // has no prior box, so it mounts in place. It stays stable while visibly
  // moving icon→icon, and unmounting on leave hides it in place.
  const [session, setSession] = useState(0);
  const enterIcon = (path: string) => {
    const curVisible = hoveredPath != null && !isActivePath(pathname, hoveredPath);
    const nextVisible = !isActivePath(pathname, path);
    if (nextVisible && !curVisible) setSession((s) => s + 1);
    setHoveredPath(path);
  };
  return (
    <nav
      onMouseMove={(e) => pointerX.set(e.clientX)}
      onMouseLeave={() => {
        pointerX.set(Infinity);
        setHoveredPath(null);
      }}
      className="flex h-12 w-max items-center gap-0.5 rounded-full px-1.5 glass-island"
      aria-label={label}
    >
      {items.map(({ path, label: name, icon }) => (
        <DockNavIcon
          key={path}
          pointerX={pointerX}
          path={path}
          label={name}
          icon={icon}
          isActive={isActivePath(pathname, path)}
          base={40}
          max={48}
          activeLayoutId={`${id}-active`}
          hovered={hoveredPath === path}
          hoverLayoutId={`${id}-hover-${session}`}
          onHover={() => enterIcon(path)}
        />
      ))}
      {children && (
        <>
          <span className="mx-1 h-5 w-px bg-[hsl(var(--outline-variant))]" aria-hidden="true" />
          {children}
        </>
      )}
    </nav>
  );
}
