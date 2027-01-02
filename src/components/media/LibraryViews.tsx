import { Poster } from '@/components/media/Poster';
import { SeriesStack } from '@/components/media/SeriesStack';
import { PixelIcon } from '@/components/ui/pixel-icon';
import {
  mediaMeta,
  nextEpisode,
  posterAt,
  seriesProgress,
  standingLine,
  progressLabel,
  totalEpisodes,
} from '@/lib/mediaProgress';
import { cn } from '@/lib/utils';
import type { MediaEntry } from '@/types';

/** The movies of one series, shown as one thing. */
export interface SeriesRow {
  kind: 'series';
  collectionId: string;
  collectionName: string;
  /** Every one you have, oldest first, also when a filter matched only some. */
  members: MediaEntry[];
  /** The ones the search and filters matched: they decide its section. */
  matched: MediaEntry[];
}

/** One thing in the library: a title, or a series. */
export type LibraryRow = { kind: 'single'; item: MediaEntry } | SeriesRow;

export interface LibrarySection {
  label: string;
  rows: LibraryRow[];
}

type OnOpen = (item: MediaEntry) => void;

interface ViewProps {
  sections: LibrarySection[];
  onOpen: OnOpen;
  onOpenSeries: (row: SeriesRow) => void;
}

const rowKey = (row: LibraryRow) => (row.kind === 'single' ? `item-${row.item.id}` : `series-${row.collectionId}`);
/** "The Mummy Collection" is shown as "The Mummy". */
export const seriesName = (name: string) => name.replace(/ Collection$/, '');

/** Your rating, always in the same place; nothing when there isn't one. */
export function Stars({ value }: { value?: number | null }) {
  if (!value) return null;
  return (
    <span role="img" aria-label={`${value} of 5 stars`} className="inline-flex shrink-0 gap-px text-secondary">
      {Array.from({ length: value }, (_, i) => (
        <PixelIcon key={i} name="star" solid className="size-3" />
      ))}
    </span>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <h2
      data-shuffle={`heading-${children}`}
      className="serif mb-3 text-[19px] leading-tight font-semibold tracking-[-0.01em]"
    >
      {children}
    </h2>
  );
}

// ─── Up next ─────────────────────────────────────────────────────────────

/** What you're in the middle of (or, with nothing started, what to start), as
 *  large pictures above the list and the posters. */
export function UpNext({ items, onOpen }: { items: MediaEntry[]; onOpen: OnOpen }) {
  if (items.length === 0) return null;
  const many = items.length > 2;
  return (
    <section aria-label="Up next">
      <Heading>Up next</Heading>
      <div
        className={cn(
          'grid gap-3.5',
          // Phones: one or two stack; more go sideways, so the library isn't pushed far down.
          many
            ? 'no-scrollbar snap-x snap-mandatory auto-cols-[86%] grid-flow-col overflow-x-auto md:auto-cols-auto md:grid-flow-row md:grid-cols-2 md:overflow-visible lg:grid-cols-3'
            : 'md:grid-cols-2',
        )}
      >
        {items.map((item) => (
          <UpNextCard key={item.id} item={item} tall={!many} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}

function UpNextCard({ item, tall, onOpen }: { item: MediaEntry; tall: boolean; onOpen: OnOpen }) {
  const total = totalEpisodes(item);
  const next = nextEpisode(item);
  const progress = progressLabel(item);
  const line = item.status === 'new_season' ? 'New season out' : next ? `Next: ${next}` : mediaMeta(item);
  return (
    <button
      type="button"
      data-shuffle={`item-${item.id}`}
      onClick={() => onOpen(item)}
      className={cn(
        'relative h-[200px] snap-start overflow-hidden rounded-[24px] bg-neutral-800 text-left text-white outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset',
        tall ? 'md:h-[300px]' : 'md:h-[250px]',
      )}
    >
      {item.poster_url && (
        <img
          draggable={false}
          src={posterAt(item.poster_url, 'w780')}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[center_18%]"
        />
      )}
      {/* Keeps the words readable over any picture. */}
      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 via-40% to-transparent to-75%" />
      <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4">
        <span className="min-w-0">
          <span className="serif line-clamp-2 text-[22px] leading-tight font-semibold">{item.title}</span>
          <span className="mt-0.5 block truncate text-[13px] text-white/90">{line}</span>
        </span>
        {progress && <span className="shrink-0 text-[13px] text-white/90 tabular-nums">{progress}</span>}
      </span>
      {progress && (
        <span className="absolute inset-x-0 bottom-0 h-[5px] bg-white/25">
          <span
            className="block h-full bg-[hsl(var(--primary-container))] dark:bg-primary"
            style={{ width: `${Math.min(100, (item.episodes_watched / total) * 100)}%` }}
          />
        </span>
      )}
    </button>
  );
}

// ─── List ────────────────────────────────────────────────────────────────

/** Two columns of plain rows: cover, name, year and genre, how far in; your
 *  stars at the right end. */
export function LibraryList({ sections, onOpen, onOpenSeries }: ViewProps) {
  return sections.map(({ label, rows }) => (
    <section key={label} aria-label={label}>
      <Heading>{label}</Heading>
      <div className="grid md:grid-cols-2 md:gap-x-12">
        {rows.map((row) => {
          const single = row.kind === 'single';
          const meta = single ? mediaMeta(row.item) : '';
          const standing = single ? standingLine(row.item) : seriesProgress(row.members);
          return (
            <button
              key={rowKey(row)}
              data-shuffle={rowKey(row)}
              type="button"
              onClick={() => (single ? onOpen(row.item) : onOpenSeries(row))}
              className="group flex min-w-0 items-center gap-4 border-t border-[hsl(var(--outline-variant))] py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="block h-[81px] w-[54px] shrink-0">
                {single ? (
                  <Poster item={row.item} size="w185" className="h-full rounded-[8px]" />
                ) : (
                  <SeriesStack members={row.members} size="w185" radius="rounded-[8px]" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[15.5px] leading-snug font-medium transition-colors group-hover:text-primary">
                  {single ? row.item.title : seriesName(row.collectionName)}
                </span>
                {meta && <span className="block truncate text-[13px] text-muted-foreground">{meta}</span>}
                {standing && (
                  <span className="block truncate text-[13px] text-muted-foreground tabular-nums">{standing}</span>
                )}
              </span>
              {single && <Stars value={row.item.rating} />}
            </button>
          );
        })}
      </div>
    </section>
  ));
}

// ─── Posters ─────────────────────────────────────────────────────────────

/** Large posters straight on the page. Under each: name, year with your stars
 *  at the end, and how far in. */
export function PosterWall({ sections, onOpen, onOpenSeries }: ViewProps) {
  return sections.map(({ label, rows }) => (
    <section key={label} aria-label={label}>
      <Heading>{label}</Heading>
      <div className="grid grid-cols-3 gap-x-3 gap-y-5 md:[grid-template-columns:repeat(auto-fill,minmax(150px,1fr))] md:gap-x-[18px] md:gap-y-7">
        {rows.map((row) => {
          const single = row.kind === 'single';
          const standing = single ? standingLine(row.item) : seriesProgress(row.members);
          const year = single && row.item.year ? String(row.item.year) : '';
          const rating = single ? row.item.rating : null;
          return (
            <button
              key={rowKey(row)}
              data-shuffle={rowKey(row)}
              type="button"
              onClick={() => (single ? onOpen(row.item) : onOpenSeries(row))}
              className="group flex min-w-0 flex-col rounded-[12px] text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
            >
              <span className="block aspect-[2/3] w-full">
                {single ? (
                  <Poster
                    item={row.item}
                    size="w342"
                    className="h-full rounded-[12px] transition-shadow group-hover:shadow-[var(--m3-elev-3)]"
                  />
                ) : (
                  <SeriesStack members={row.members} size="w342" radius="rounded-[12px]" deal />
                )}
              </span>
              <span className="mt-2.5 line-clamp-2 text-[13px] leading-tight font-medium md:text-[14.5px]">
                {single ? row.item.title : seriesName(row.collectionName)}
              </span>
              {(year || rating) && (
                <span className="mt-0.5 flex w-full flex-wrap items-center justify-between gap-x-2 text-[13px] text-muted-foreground">
                  <span>{year}</span>
                  <Stars value={rating} />
                </span>
              )}
              {standing && <span className="mt-0.5 text-[13px] text-muted-foreground tabular-nums">{standing}</span>}
            </button>
          );
        })}
      </div>
    </section>
  ));
}
