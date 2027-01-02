import { BookOpen, Film, Tv } from '@/components/ui/icons';
import { posterAt } from '@/lib/mediaProgress';
import { cn } from '@/lib/utils';
import type { MediaEntry } from '@/types';

const TYPE_ICON = { movie: Film, show: Tv, book: BookOpen };

/** A cover, or its kind's icon when there is none. */
export function Poster({
  item,
  size,
  now = false,
  className,
}: {
  item: MediaEntry;
  size: 'w185' | 'w342';
  /** Already loaded elsewhere on the page: paint it in the very first frame. */
  now?: boolean;
  className?: string;
}) {
  const Icon = TYPE_ICON[item.type] ?? Film;
  return (
    <span
      className={cn(
        'block overflow-hidden bg-[hsl(var(--surface-container-high))] shadow-[var(--m3-elev-1)]',
        className,
      )}
    >
      {item.poster_url ? (
        <img
          draggable={false}
          src={posterAt(item.poster_url, size)}
          alt=""
          loading={now ? 'eager' : 'lazy'}
          decoding={now ? 'sync' : 'auto'}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="grid h-full w-full place-items-center text-muted-foreground">
          <Icon className="size-1/3 max-h-8 max-w-8 opacity-40" />
        </span>
      )}
    </span>
  );
}
