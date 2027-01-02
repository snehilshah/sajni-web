import { useEffect, useRef, useState } from 'react';

import { Poster } from '@/components/media/Poster';
import { cn } from '@/lib/utils';
import type { MediaEntry } from '@/types';

/** How long the page rests between two deals. */
const REST_MS = 4500;

// One clock for every stack on the page: each tick, the next stack in view
// turns one card, so there is never more than one thing moving. It runs only
// while some stack is in view.
const waiting: (() => void)[] = [];
let clock: number | undefined;
function join(deal: () => void) {
  waiting.push(deal);
  clock ??= window.setInterval(() => {
    if (document.hidden) return;
    const next = waiting.shift();
    if (!next) return;
    waiting.push(next);
    next();
  }, REST_MS);
  return () => {
    const at = waiting.indexOf(deal);
    if (at >= 0) waiting.splice(at, 1);
    if (waiting.length === 0) {
      window.clearInterval(clock);
      clock = undefined;
    }
  };
}

/**
 * A series' covers as a stack of cards inside one poster's space: three show,
 * the ones behind peeking out on the right. With `deal`, the front card slides
 * away every now and then, the next one steps up and the first is last again;
 * under the mouse the stack fans out and holds still.
 */
export function SeriesStack({
  members,
  size,
  radius,
  deal = false,
}: {
  members: MediaEntry[];
  size: 'w185' | 'w342';
  radius: string;
  deal?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [front, setFront] = useState(0);
  const count = members.length;

  useEffect(() => {
    const el = ref.current;
    if (!deal || !el || count < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const turn = () => {
      // Someone is looking at it: under the mouse, or focused.
      if (el.closest('button')?.matches(':hover, :focus-visible')) return;
      setFront((f) => f + 1);
    };
    let leave: (() => void) | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) leave ??= join(turn);
        else {
          leave?.();
          leave = undefined;
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      leave?.();
    };
  }, [deal, count]);

  const peeking = Math.min(count, 3) - 1;
  const cover = cn('h-full ring-1 ring-[hsl(var(--background))]', radius);
  return (
    <span ref={ref} className="series-stack" style={{ '--peek': peeking } as React.CSSProperties}>
      {members.map((m, i) => {
        const place = (((i - front) % count) + count) % count;
        // Further back than the next one up: nothing of it shows, so it isn't drawn.
        if (place > 3 && place < count - 1) return null;
        return (
          <span
            key={m.id}
            className="series-card"
            style={{ '--slot': Math.min(place, 2), zIndex: count - place } as React.CSSProperties}
          >
            <Poster item={m} size={size} className={cover} />
          </span>
        );
      })}
      {/* The card that leaves is a copy on top, so the real ones never change
          order in sight: by the time it has faded, its original is at the back.
          The next copy already waits unseen, its picture ready. */}
      {deal &&
        count > 1 &&
        [front - 1, front].map(
          (turn) =>
            turn >= 0 && (
              <span
                key={`copy-${turn}`}
                aria-hidden="true"
                className={cn('series-card', turn < front ? 'series-card-leaving' : 'opacity-0')}
                style={{ zIndex: count + 1 }}
              >
                <Poster item={members[turn % count]} size={size} now className={cover} />
              </span>
            ),
        )}
    </span>
  );
}
