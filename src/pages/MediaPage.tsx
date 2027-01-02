import { Fragment, startTransition, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

import { media as mediaApi, type CollectionPart, type MediaEventRow } from '@/api';
import { useMedia, useCreateMedia, useSaveMedia, useDeleteMedia } from '@/queries/media';
import BookmarksPanel from '@/pages/BookmarksPanel';
import type { MediaEntry, MediaStatus, MediaSearchResult, MediaPatch } from '@/types';
import { formatDistanceToNow, format, parseISO } from 'date-fns';
import PageShell, { PageShellTabs } from '@/components/PageShell';
import { PixelIcon as KitIcon } from '@/components/ui/pixel-icon';
import { LibraryToolbar } from '@/components/media/LibraryToolbar';
import {
  LibraryList,
  PosterWall,
  seriesName,
  Stars,
  UpNext,
  type LibraryRow,
  type SeriesRow,
} from '@/components/media/LibraryViews';
import { M3CookieLoader } from '@/components/ui/shapes';
import { SegmentedProgress } from '@/components/ui/segmented-progress';
import { titleToneVars, tt } from '@/lib/titleTones';
import {
  formatReleaseDate,
  nextEpisode,
  nextEpisodeStep,
  posterAt,
  progressLabel,
  seriesProgress,
  totalEpisodes,
} from '@/lib/mediaProgress';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { msg } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { IntInput } from '@/components/ui/int-input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogSheetHeader, DialogTitle } from '@/components/ui/dialog';
import { PanelDialog } from '@/components/ui/panel-dialog';
import type { ViewLayout } from '@/components/ui/view-menu';
import { segment, segmentTrack } from '@/components/ui/segmented-button';
import { Reshuffle } from '@/components/ui/reshuffle';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { useVisualViewportBox } from '@/hooks/use-visual-viewport';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Plus,
  Pencil,
  ArrowLeft,
  ChevronRight,
  Trash2,
  Search,
  Film,
  Tv,
  BookOpen,
  ImageIcon,
  X,
  MonitorPlay,
  Globe,
  Play,
  Sparkles,
  CalendarClock,
  Hourglass,
  Clock,
  CheckCircle2,
  Archive,
  Ban,
  type LucideIcon,
} from '@/components/ui/icons';

// Pixel-art platform glyphs (pixelarticons), imported as raw SVG strings so
// they bundle offline (no runtime fetch) and render at a fixed size. Each
// platform maps to a DISTINCT glyph + brand-color tint so they stay
// tell-apart even though the set has no real brand logos.
import pxTv from 'pixelarticons/svg/tv.svg?raw';
import pxVideo from 'pixelarticons/svg/video.svg?raw';
import pxCastle from 'pixelarticons/svg/castle.svg?raw';
import pxMonitor from 'pixelarticons/svg/monitor.svg?raw';
import pxAirplay from 'pixelarticons/svg/airplay.svg?raw';
import pxSparkle from 'pixelarticons/svg/sparkle.svg?raw';
import pxSparkles from 'pixelarticons/svg/sparkles.svg?raw';
import pxPlay from 'pixelarticons/svg/play.svg?raw';
import pxBuilding from 'pixelarticons/svg/building.svg?raw';
import pxDownload from 'pixelarticons/svg/download.svg?raw';
import pxImage from 'pixelarticons/svg/image.svg?raw';
import { useEditorDraft } from '@/hooks/use-editor-draft';
import { EditActions } from '@/components/editor-actions';
import { failureText } from '@/lib/errors';
import { readLocal, writeLocal } from '@/lib/storage';
import { useOnChange } from '@/hooks/use-on-change';

const MEDIA_VIEW_KEY = 'sajni:media:view';
const MEDIA_SORT_KEY = 'sajni:media:sort';

type ViewMode = 'grid' | 'list' | 'table';
const VIEW_MODES: ViewLayout<ViewMode>[] = [
  { value: 'grid', label: 'Posters', drawing: 'posters' },
  { value: 'list', label: 'List', drawing: 'list' },
  { value: 'table', label: 'Table', drawing: 'table' },
];

type SortKey =
  | 'updated_desc' // last touched (existing default)
  | 'added_desc' // newest add first
  | 'added_asc'
  | 'completed_desc' // most recently finished
  | 'rating_desc'
  | 'year_desc'
  | 'year_asc'
  | 'title_asc'
  | 'status';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'updated_desc', label: 'Recently updated' },
  { value: 'added_desc', label: 'Recently added' },
  { value: 'added_asc', label: 'Oldest added' },
  { value: 'completed_desc', label: 'Recently completed' },
  { value: 'rating_desc', label: 'Highest rated' },
  { value: 'year_desc', label: 'Year (new → old)' },
  { value: 'year_asc', label: 'Year (old → new)' },
  { value: 'title_asc', label: 'Title (A → Z)' },
  { value: 'status', label: 'Status' },
];

// STATUS_ORDER groups items by lifecycle when sortBy = 'status' so
// in-progress / pending stay near the top and dropped/scratched sink.
const STATUS_ORDER: Record<MediaStatus, number> = {
  in_progress: 0,
  new_season: 1,
  upcoming: 2,
  pending: 3,
  waiting: 4,
  complete: 5,
  archived: 6,
  dropped: 7,
  scratched: 8,
};

const STATUS_OPTIONS: { value: MediaStatus; label: string }[] = [
  { value: 'in_progress', label: 'In progress' },
  { value: 'new_season', label: 'New Season' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'pending', label: 'Pending' },
  { value: 'waiting', label: 'Waiting' },
  { value: 'complete', label: 'Complete' },
  { value: 'archived', label: 'Archived' },
  { value: 'dropped', label: 'Dropped' },
  { value: 'scratched', label: 'Scratched' },
];
// One status palette on web and Android (Android: mediaStatusColor).
// Status shows as a solid badge in its colour, never a dot.
const STATUS_SOLID: Record<MediaStatus, { bg: string; fg: string }> = {
  in_progress: { bg: '#3A6FD8', fg: '#fff' },
  new_season: { bg: '#3A6FD8', fg: '#fff' },
  upcoming: { bg: 'hsl(var(--tertiary-container))', fg: 'hsl(var(--on-tertiary-container))' },
  pending: { bg: '#E39A00', fg: '#fff' },
  waiting: { bg: '#64748B', fg: '#fff' },
  complete: { bg: '#1F9D6A', fg: '#fff' },
  archived: { bg: '#78716C', fg: '#fff' },
  dropped: { bg: '#8A6F5C', fg: '#fff' },
  scratched: { bg: '#6B7280', fg: '#fff' },
};

// A platform's own colour (its brand where it has one) and the ink on it.
const PLATFORM_BRAND: Record<string, { bg: string; fg: string }> = {
  netflix: { bg: '#E50914', fg: '#fff' },
  amazon: { bg: '#00A8E1', fg: '#fff' },
  disney: { bg: '#113CCF', fg: '#fff' },
  hotstar: { bg: '#0F1E4A', fg: '#fff' },
  hbo: { bg: '#5822B4', fg: '#fff' },
  apple: { bg: '#1D1D1F', fg: '#fff' },
  hulu: { bg: '#1CE783', fg: '#0B2A18' },
  cinema: { bg: '#C9932E', fg: '#fff' },
  youtube: { bg: '#FF0033', fg: '#fff' },
  torrent: { bg: '#2E7D5B', fg: '#fff' },
};
// Filter chips and the status menu: status glyph + its palette colour.
const STATUS_LOOK: Record<MediaStatus, { icon: LucideIcon; hue: string }> = {
  in_progress: { icon: Play, hue: STATUS_SOLID.in_progress.bg },
  new_season: { icon: Sparkles, hue: STATUS_SOLID.new_season.bg },
  upcoming: { icon: CalendarClock, hue: 'hsl(var(--tertiary))' },
  pending: { icon: Hourglass, hue: STATUS_SOLID.pending.bg },
  waiting: { icon: Clock, hue: STATUS_SOLID.waiting.bg },
  complete: { icon: CheckCircle2, hue: STATUS_SOLID.complete.bg },
  archived: { icon: Archive, hue: STATUS_SOLID.archived.bg },
  dropped: { icon: X, hue: STATUS_SOLID.dropped.bg },
  scratched: { icon: Ban, hue: STATUS_SOLID.scratched.bg },
};

function MediaStatusBadge({
  status,
  label,
  title,
  className,
}: {
  status: MediaStatus;
  label?: string;
  title?: string;
  className?: string;
}) {
  const look = STATUS_SOLID[status] ?? STATUS_SOLID.pending;
  return (
    <span
      title={title}
      className={cn('inline-flex h-6 max-w-full items-center rounded-lg px-2 text-xs font-semibold', className)}
      style={{ background: look.bg, color: look.fg }}
    >
      <span className="truncate">{label ?? STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status}</span>
    </span>
  );
}
const EDITABLE_STATUS_OPTIONS = STATUS_OPTIONS.filter(
  (status) => status.value !== 'upcoming' && status.value !== 'new_season',
);

const PLATFORM_OPTIONS = [
  { value: 'netflix', label: 'Netflix' },
  { value: 'amazon', label: 'Amazon Prime' },
  { value: 'disney', label: 'Disney+' },
  { value: 'hotstar', label: 'Hotstar' },
  { value: 'hbo', label: 'HBO Max' },
  { value: 'apple', label: 'Apple TV+' },
  { value: 'hulu', label: 'Hulu' },
  { value: 'cinema', label: 'Cinema' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'torrent', label: 'Downloaded' },
  { value: 'other', label: 'Other' },
];

const TYPE_META: Record<string, { label: string; plural: string; icon: typeof Film }> = {
  movie: { label: 'Movie', plural: 'Movies', icon: Film },
  show: { label: 'Show', plural: 'Shows', icon: Tv },
  book: { label: 'Book', plural: 'Books', icon: BookOpen },
  // Bookmark shelves — same tab strip, different panel underneath.
  video: { label: 'Video', plural: 'Videos', icon: MonitorPlay },
  site: { label: 'Site', plural: 'Sites', icon: Globe },
};
const BOOKMARK_TYPES = new Set(['video', 'site']);
type MediaKind = MediaEntry['type'];

// `?tab=` ↔ activeType. The share-capture flow deep-links here.
const TAB_TO_TYPE: Record<string, string> = {
  movies: 'movie',
  shows: 'show',
  books: 'book',
  videos: 'video',
  sites: 'site',
};
const TYPE_TO_TAB: Record<string, string> = Object.fromEntries(Object.entries(TAB_TO_TYPE).map(([tab, t]) => [t, tab]));

const statusMeta = (s: MediaStatus) => STATUS_OPTIONS.find((o) => o.value === s);
const platformLabel = (p: string) => PLATFORM_OPTIONS.find((o) => o.value === p)?.label || p;

function mediaKind(value: string): MediaKind {
  if (value === 'show' || value === 'book') return value;
  return 'movie';
}

function dateOnly(value?: string | null): string {
  const raw = (value || '').trim();
  return /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : '';
}

function todayISODate(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function isUpcomingRelease(item: Pick<MediaEntry, 'status' | 'release_date'>): boolean {
  const d = dateOnly(item.release_date);
  return (item.status === 'pending' || item.status === 'upcoming') && !!d && d > todayISODate();
}

function hasFutureRelease(type: MediaKind, releaseDate?: string | null): boolean {
  const d = dateOnly(releaseDate);
  return (type === 'movie' || type === 'show') && !!d && d > todayISODate();
}

function isUpcomingCollectionPart(part: Pick<CollectionPart, 'release_date' | 'release_state'>): boolean {
  const d = dateOnly(part.release_date);
  return part.release_state === 'upcoming' || (!!d && d > todayISODate());
}

function mediaStatusDisplay(item: MediaEntry): { label: string; shortLabel: string; color: string; chipClass: string } {
  if (isUpcomingRelease(item)) {
    const when = formatReleaseDate(item.release_date);
    return {
      label: when ? `Upcoming ${when}` : 'Upcoming',
      // Poster overlays are too narrow for a date — the full label stays
      // available as the pill's title/tooltip.
      shortLabel: 'Upcoming',
      color: 'hsl(var(--tertiary))',
      chipClass: 'chip-upcoming',
    };
  }
  const label = statusMeta(item.status)?.label || item.status;
  return {
    label,
    shortLabel: label,
    color: statusPillColor(item.status),
    chipClass: chipClassFor(item.status),
  };
}

function nextUpcomingMember(members: MediaEntry[]): MediaEntry | null {
  return (
    members
      .filter(isUpcomingRelease)
      .sort((a, b) => dateOnly(a.release_date).localeCompare(dateOnly(b.release_date)))[0] || null
  );
}

// Per-platform pixel glyph (distinct each) + brand-color tint. The pixel set
// has no real brand logos, so a varied glyph + colour keeps platforms apart.
// Colour is an intentional exception to the theme-token rule so a platform
// reads as itself; `currentColor` ones inherit the surrounding text colour.
const PIXEL_SVGS: Record<string, string> = {
  tv: pxTv,
  video: pxVideo,
  castle: pxCastle,
  monitor: pxMonitor,
  airplay: pxAirplay,
  sparkle: pxSparkle,
  sparkles: pxSparkles,
  play: pxPlay,
  building: pxBuilding,
  download: pxDownload,
  image: pxImage,
};

const PLATFORM_PIXEL: Record<string, { glyph: keyof typeof PIXEL_SVGS; color: string }> = {
  netflix: { glyph: 'tv', color: '#E50914' },
  amazon: { glyph: 'video', color: '#00A8E1' },
  disney: { glyph: 'castle', color: '#113CCF' },
  hotstar: { glyph: 'sparkle', color: '#00AEEF' },
  hbo: { glyph: 'monitor', color: '#9D4EDD' },
  apple: { glyph: 'airplay', color: 'currentColor' },
  hulu: { glyph: 'sparkles', color: '#1CE783' },
  youtube: { glyph: 'play', color: '#FF0000' },
  cinema: { glyph: 'building', color: 'currentColor' },
  torrent: { glyph: 'download', color: 'currentColor' },
  other: { glyph: 'image', color: 'currentColor' },
};

// Renders a raw pixelarticons SVG string at a FIXED size. The source SVG uses
// `fill="currentColor"`, so a `color` on the wrapper tints it; the child-svg
// size utilities override the file's intrinsic 24×24 so every glyph is uniform.
function PixelIcon({ glyph, className, style }: { glyph: string; className?: string; style?: React.CSSProperties }) {
  const svg = PIXEL_SVGS[glyph];
  if (!svg) return null;
  return (
    <span
      aria-hidden
      className={cn('inline-grid size-4 shrink-0 place-items-center [&>svg]:size-full', className)}
      style={style}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

// Pixel glyph + label for a media entry's platform. `showLabel=false` renders
// the mark alone (tight rows / dropdown trigger). Fixed-size glyph throughout.
function PlatformLogo({
  platform,
  showLabel = true,
  className,
  iconClassName,
}: {
  platform: string;
  showLabel?: boolean;
  className?: string;
  iconClassName?: string;
}) {
  const meta = PLATFORM_PIXEL[platform] || PLATFORM_PIXEL.other;
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1.5 align-middle', className)}>
      <PixelIcon glyph={meta.glyph} className={iconClassName} style={{ color: meta.color }} />
      {showLabel && <span className="truncate">{platformLabel(platform)}</span>}
    </span>
  );
}

// Returns the accent color for status-colored UI elements (poster pill, etc.)
function statusPillColor(status: MediaStatus): string {
  switch (status) {
    case 'in_progress':
      return 'hsl(var(--secondary))';
    case 'new_season':
      return 'hsl(var(--secondary))';
    case 'complete':
      return 'hsl(var(--color-complete))';
    case 'dropped':
    case 'scratched':
      return 'hsl(var(--destructive))';
    case 'waiting':
      return 'hsl(var(--color-waiting))';
    case 'pending':
      return 'hsl(var(--muted-foreground))';
    case 'upcoming':
      return 'hsl(var(--tertiary))';
    default:
      return 'hsl(var(--muted-foreground))';
  }
}

function normalizeMediaTitle(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function yearFromMedia(value: Pick<MediaEntry, 'year' | 'release_date'>): number | null {
  if (value.year) return value.year;
  const raw = dateOnly(value.release_date);
  if (!raw) return null;
  const year = parseInt(raw.slice(0, 4), 10);
  return Number.isNaN(year) ? null : year;
}

function findDuplicateMedia(pool: MediaEntry[], draft: FormState, skipId?: number): MediaEntry | null {
  const title = normalizeMediaTitle(draft.title);
  const ext = draft.external_id.trim();
  const draftYear = yearFromMedia(draft);
  if (!title && !ext) return null;
  return (
    pool.find((item) => {
      if (skipId && item.id === skipId) return false;
      if (item.type !== draft.type) return false;
      if (ext && item.external_id === ext) return true;
      if (normalizeMediaTitle(item.title) !== title) return false;
      const itemYear = yearFromMedia(item);
      return !draftYear || !itemYear || draftYear === itemYear;
    }) || null
  );
}

function duplicateMediaDescription(item: MediaEntry): string {
  const type = TYPE_META[item.type]?.label || 'Item';
  const year = yearFromMedia(item);
  const status = statusMeta(item.status)?.label || item.status;
  return `${type}${year ? `, ${year}` : ''}, ${status}`;
}

function SegmentedBar({
  watched,
  total,
  status,
  units,
  showLabel = false,
  label = '',
  variant = 'row',
  boxH = 6,
}: {
  watched: number;
  total: number;
  status: MediaStatus;
  /** Number of bars to draw. For shows pass seasons_total; for books we
      fall back to a smart bucket count when omitted. */
  units?: number;
  showLabel?: boolean;
  label?: string;
  variant?: 'row' | 'wrap';
  boxH?: number;
}) {
  return (
    <SegmentedProgress
      value={watched}
      total={total}
      units={units}
      state={status === 'complete' ? 'complete' : status === 'dropped' || status === 'scratched' ? 'dropped' : 'active'}
      height={boxH}
      variant={variant}
      label={units && units > 0 ? `${units} ${units === 1 ? 'season' : 'seasons'}` : label}
      showLabel={showLabel}
    />
  );
}

// ProgressBar — kept as alias for SegmentedBar for backward compat.
function ProgressBar({
  watched,
  total,
  label,
  itemStatus = 'in_progress',
}: {
  watched: number;
  total: number;
  label: string;
  itemStatus?: MediaStatus;
  color?: string;
}) {
  return (
    <SegmentedBar
      watched={watched}
      total={total}
      status={itemStatus}
      boxH={10}
      variant="wrap"
      showLabel
      label={label}
    />
  );
}

function StarRating({
  value,
  interactive = false,
  onChange,
  size = 'sm',
}: {
  value: number;
  interactive?: boolean;
  onChange?: (v: number) => void;
  size?: 'sm' | 'md';
}) {
  const sizeCls = size === 'md' ? 'size-5' : 'size-3.5';
  return (
    <div className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <KitIcon
          key={n}
          name="star"
          solid={n <= value}
          className={cn(
            sizeCls,
            'transition-colors',
            n <= value ? 'text-secondary' : 'text-muted-foreground/60',
            interactive && 'cursor-pointer hover:text-secondary',
          )}
          onClick={interactive && onChange ? () => onChange(n === value ? 0 : n) : undefined}
        />
      ))}
    </div>
  );
}

// Movie/Show badge label for a search row. Derived from the external_id
// the backend mints (tmdb:movie:… / tmdb:tv:…) so combined results stay
// tell-apart; null for Open Library books (no badge).
function tmdbKindLabel(ext: string): 'Movie' | 'Show' | null {
  if (ext.startsWith('tmdb:tv:')) return 'Show';
  if (ext.startsWith('tmdb:movie:')) return 'Movie';
  return null;
}

/**
 * TitleAutocomplete — single Title field with inline TMDB / Open Library
 * suggestions. Replaces the old split "Search DB" + "Title" inputs so
 * manual entries flow the same as DB-backed ones: type a name → either
 * pick a suggestion or just commit the free-text title.
 */
function TitleAutocomplete({
  value,
  type,
  onChange,
  onSelect,
  autoFocus,
  source,
}: {
  value: string;
  type: string;
  onChange: (v: string) => void;
  onSelect: (r: MediaSearchResult) => void;
  autoFocus?: boolean;
  /** Set once a suggestion is picked — used to suppress the dropdown. */
  source?: string;
}) {
  const [results, setResults] = useState<MediaSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  // Local copy of the input text. Typing updates THIS (only re-rendering the
  // autocomplete), and we sync up to the parent `form` only on the search
  // debounce / blur / select. That keeps every keystroke off the heavy
  // MediaPage render path — otherwise the controlled `value={form.title}`
  // couldn't repaint until MediaPage finished committing, which is what froze
  // the field during a TMDB search.
  const [text, setText] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emittedValue = useRef<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  // Cancels the in-flight search so a slow earlier request can't resolve
  // after a newer one and clobber the dropdown (or pin the spinner open).
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => abortRef.current?.abort(), []);

  // Close dropdown when clicking outside.
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  // Re-seed local text when the parent value changes for an external reason
  // (opening an edit, a picked suggestion filling the title, TMDB details).
  // While typing, value only changes via our own debounced onChange to the
  // same string, so this is a no-op mid-type and never reverts the input.
  useEffect(() => {
    if (emittedValue.current === value) {
      emittedValue.current = null;
      return;
    }
    setText(value);
  }, [value]);

  const doSearch = useCallback(
    async (q: string) => {
      if (q.length < 2) {
        startTransition(() => setResults([]));
        return;
      }
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;
      startTransition(() => setLoading(true));
      try {
        const res = await mediaApi.search(q, type, ac.signal);
        if (!ac.signal.aborted) {
          startTransition(() => {
            setResults(res);
            setLoading(false);
          });
        }
      } catch {
        // A superseded request rejects with AbortError — ignore it; the
        // newer request now owns the spinner + results.
        if (!ac.signal.aborted) {
          startTransition(() => {
            setResults([]);
            setLoading(false);
          });
        }
      }
    },
    [type],
  );

  const handleChange = (val: string) => {
    setText(val); // instant, local — does NOT touch MediaPage
    setHighlight(0);
    setOpen(true);
    if (timer.current) clearTimeout(timer.current);
    // Sync the parent + fire the search together, after the user pauses.
    timer.current = setTimeout(() => {
      timer.current = null;
      emittedValue.current = val;
      startTransition(() => onChange(val));
      doSearch(val);
    }, 320);
  };

  // Push the locally-typed text to the parent immediately — used on blur so a
  // Save click (which blurs first) always sees the latest title.
  const flush = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    emittedValue.current = text;
    onChange(text);
  };

  // Commit a picked suggestion: cancel any pending debounce, hand the row to
  // the parent, mirror the title locally, and close.
  const pick = (r: MediaSearchResult) => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    emittedValue.current = null;
    onSelect(r);
    setText(r.title);
    setOpen(false);
    setResults([]);
  };

  const placeholder =
    type === 'book'
      ? 'Title: search Open Library or type manually'
      : 'Title: search movies & shows on TMDB or type manually';

  return (
    <div className="group relative" ref={wrapRef}>
      <Search className="pointer-events-none absolute top-1/2 left-4 z-10 size-5 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary sm:left-5" />
      <Input
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={flush}
        onFocus={() => {
          if (results.length > 0) setOpen(true);
        }}
        // With suggestions showing, Escape closes them, not the editor.
        data-own-escape={open && results.length > 0 ? '' : undefined}
        onKeyDown={(e) => {
          if (!open || results.length === 0) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHighlight((h) => Math.min(h + 1, results.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
          } else if (e.key === 'Enter') {
            e.preventDefault();
            const r = results[highlight];
            if (r) pick(r);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        autoFocus={autoFocus}
        placeholder={placeholder}
        required
        aria-required="true"
        className="h-14 w-full rounded-full border-0 bg-[hsl(var(--surface-container-highest))] pr-12 pl-12 font-serif text-lg font-medium tracking-tight transition-[background-color,box-shadow] duration-200 ease-[cubic-bezier(0.2,0,0,1)] outline-none placeholder:text-muted-foreground/55 focus:shadow-[inset_0_0_0_2px_hsl(var(--primary))] sm:pr-14 sm:pl-14"
      />
      {loading && (
        <span className="absolute top-1/2 right-4 -translate-y-1/2 sm:right-5">
          <M3CookieLoader size="sm" tone="primary" />
        </span>
      )}
      {source && !loading && (
        <span className="chip chip-sage absolute top-1/2 right-3 h-7 -translate-y-1/2 px-2.5 text-xs sm:right-4">
          {source.startsWith('tmdb') ? 'TMDB' : 'Open Library'}
        </span>
      )}
      <AnimatePresence initial={false}>
        {open && results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, transform: 'translateY(-4px) scale(0.98)' }}
            animate={{ opacity: 1, transform: 'translateY(0) scale(1)' }}
            exit={{ opacity: 0, transform: 'translateY(-4px) scale(0.98)' }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            className="absolute top-[calc(100%+10px)] right-0 left-0 z-30 max-h-[min(55vh,26rem)] origin-top overflow-y-auto overscroll-contain rounded-[28px] bg-[hsl(var(--surface-container-high))] p-2 shadow-[var(--m3-elev-3)]"
          >
            {results.map((r, i) => {
              const kind = tmdbKindLabel(r.external_id);
              return (
                <button
                  key={r.external_id + i}
                  type="button"
                  className={cn(
                    'flex w-full items-start gap-3 rounded-2xl p-3 text-left transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.99]',
                    highlight === i
                      ? 'bg-[hsl(var(--secondary-container))] text-[hsl(var(--on-secondary-container))]'
                      : 'hover:bg-[hsl(var(--on-surface)/0.06)]',
                  )}
                  onMouseEnter={() => setHighlight(i)}
                  onClick={() => pick(r)}
                >
                  <div className="aspect-[2/3] w-11 shrink-0 overflow-hidden rounded-lg bg-[hsl(var(--surface-container-highest))]">
                    {r.poster_url ? (
                      <img
                        draggable={false}
                        src={r.poster_url}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                        <ImageIcon className="size-4" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{r.title}</div>
                    <div className="mt-0.5 flex items-center gap-2">
                      {kind && (
                        <span className="label-kicker inline-flex h-5 shrink-0 items-center gap-1 rounded-md border border-current px-1.5 text-xs font-medium opacity-60">
                          {kind === 'Show' ? <Tv className="size-2.5" /> : <Film className="size-2.5" />}
                          {kind}
                        </span>
                      )}
                      {r.year && <span className="font-mono text-xs opacity-70">{r.year}</span>}
                      {r.release_state === 'upcoming' && (
                        <span className="chip chip-upcoming label-kicker h-5 px-1.5 text-xs">
                          Upcoming{r.release_date ? ` ${formatReleaseDate(r.release_date)}` : ''}
                        </span>
                      )}
                    </div>
                    {r.overview && <div className="mt-0.5 line-clamp-2 text-xs opacity-75">{r.overview}</div>}
                  </div>
                </button>
              );
            })}
            {/* Keyboard hint — pointless on touch, so hover-capable devices only. */}
            <div className="mono label-kicker mt-1 hidden border-t border-[hsl(var(--outline-variant))] px-3 pt-2.5 pb-1 text-xs text-muted-foreground [@media(hover:hover)]:block">
              Enter to pick, Esc to close
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface FormState {
  title: string;
  type: MediaKind;
  status: MediaStatus;
  rating: number;
  notes: string;
  platform: string;
  poster_url: string;
  year: number | null;
  release_date: string;
  genre: string;
  external_id: string;
  // Cumulative episodes watched across all seasons. Derived from
  // current_season + current_episode + season_episodes when the show
  // came from TMDB, or set directly via the input fallback.
  episodes_watched: number;
  episodes_total: number;
  seasons_watched: number;
  seasons_total: number;
  // Per-season episode counts from TMDB (e.g. [10, 12, 8]). When this
  // is non-empty the dialog shows the Microsoft-Todo-style season
  // selector instead of the 4 raw number inputs.
  season_episodes: number[];
  /** Like "tmdb:collection:1234" — empty when the movie has no series. */
  collection_id: string;
  collection_name: string;
}

function mediaFormOf(item: MediaEntry): FormState {
  return {
    title: item.title,
    type: item.type,
    status: item.status,
    rating: item.rating || 0,
    notes: item.notes,
    platform: item.platform,
    poster_url: item.poster_url,
    year: item.year || null,
    release_date: item.release_date || '',
    genre: item.genre,
    external_id: item.external_id,
    episodes_watched: item.episodes_watched,
    episodes_total: item.episodes_total,
    seasons_watched: item.seasons_watched,
    seasons_total: item.seasons_total,
    season_episodes: item.season_episodes || [],
    collection_id: item.collection_id || '',
    collection_name: item.collection_name || '',
  };
}

// The PUT/POST body. Upcoming follows the release date; marking complete
// snaps progress to the end (last season, last episode) so the S?E? label
// and bar read 100% instead of wherever the user stopped.
function mediaPayload(form: FormState): MediaPatch {
  const upcoming = hasFutureRelease(form.type, form.release_date);
  const payload: MediaPatch = {
    ...form,
    status: upcoming ? 'upcoming' : form.status === 'upcoming' ? 'pending' : form.status,
    rating: form.rating || null,
  };
  if (form.status === 'complete') {
    const totalEps =
      form.season_episodes.length > 0 ? form.season_episodes.reduce((s, n) => s + n, 0) : form.episodes_total;
    if (totalEps > 0) payload.episodes_watched = totalEps;
    if (form.type === 'show') {
      const totalSeasons = form.season_episodes.length > 0 ? form.season_episodes.length : form.seasons_total;
      if (totalSeasons > 0) payload.seasons_watched = totalSeasons;
    }
  }
  return payload;
}

/** A series in release order (undated last), then by title. */
function byYearThenTitle(a: MediaEntry, b: MediaEntry) {
  return (a.year || 9999) - (b.year || 9999) || a.title.localeCompare(b.title);
}

export default function MediaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeType, setActiveType] = useState(() => TAB_TO_TYPE[searchParams.get('tab') ?? ''] || 'movie');
  const isBookmarkTab = BOOKMARK_TYPES.has(activeType);
  // Page-level Add button → bookmark panel's dialog (see BookmarksPanel).
  const [bookmarkAddSignal, setBookmarkAddSignal] = useState(0);
  // Multi-select: empty set = "All". Filtering is client-side so several
  // statuses can be lit at once (e.g. In progress + Pending together).
  const [statusFilters, setStatusFilters] = useState<Set<MediaStatus>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const isMobileMedia = useIsMobile();
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const stored = readLocal(MEDIA_VIEW_KEY) as ViewMode;
    return VIEW_MODES.some((v) => v.value === stored) ? stored : 'list';
  });
  const [sortBy, setSortBy] = useState<SortKey>(() => (readLocal(MEDIA_SORT_KEY) as SortKey) || 'updated_desc');
  // Series grouping is only meaningful for movies — TMDB collection
  // metadata only attaches to those. We default it on for the movie tab.
  const [seriesDialog, setSeriesDialog] = useState<SeriesRow | null>(null);
  useEffect(() => writeLocal(MEDIA_VIEW_KEY, viewMode), [viewMode]);
  useEffect(() => writeLocal(MEDIA_SORT_KEY, sortBy), [sortBy]);

  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<MediaEntry | null>(null);
  // An existing item opens as itself (MediaDetailView); its form is behind
  // "Edit details". A new one opens straight to the form.
  const [detailsForm, setDetailsForm] = useState(false);
  const [saving, setSaving] = useState(false);
  // On phones the form is a full-height bottom Sheet; track the visual
  // viewport so the sticky footer + focused field stay above the keyboard.
  const vvBox = useVisualViewportBox(showForm && isMobileMedia);

  const blankForm = useCallback(
    (): FormState => ({
      title: '',
      type: mediaKind(activeType),
      status: 'pending',
      rating: 0,
      notes: '',
      platform: '',
      poster_url: '',
      year: null as number | null,
      release_date: '',
      genre: '',
      external_id: '',
      episodes_watched: 0,
      episodes_total: 0,
      seasons_watched: 0,
      seasons_total: 0,
      season_episodes: [],
      collection_id: '',
      collection_name: '',
    }),
    [activeType],
  );

  const [form, setForm] = useState<FormState>(blankForm());
  const formIsUpcoming = hasFutureRelease(form.type, form.release_date);

  // Cached library. keepPreviousData (in useMedia) holds the current shelf
  // visible while a tab switch refetches; bookmark tabs load their own data
  // so the media query is disabled there. Status filtering happens client-
  // side (multi-select) so chip counts stay honest while filters are lit.
  const mediaParams = useMemo(() => ({ type: activeType }), [activeType]);
  const { data: items = [], isLoading: loading } = useMedia(mediaParams, !isBookmarkTab) as {
    data: MediaEntry[];
    isLoading: boolean;
  };
  const createMedia = useCreateMedia();
  const writeMedia = useSaveMedia();
  const deleteMedia = useDeleteMedia();

  // Deep-links (`/media?tab=videos` from the share flow) can land while
  // the page is already mounted — follow the param.
  useOnChange([searchParams], () => {
    const t = TAB_TO_TYPE[searchParams.get('tab') ?? ''];
    if (t && t !== activeType) setActiveType(t);
  });

  const switchType = useCallback(
    (key: string) => {
      setActiveType(key);
      setStatusFilters(new Set());
      setSearchQuery('');
      setSearchParams(key === 'movie' ? {} : { tab: TYPE_TO_TAB[key] }, { replace: true });
    },
    [setSearchParams],
  );

  const toggleStatusFilter = useCallback((status: MediaStatus) => {
    setStatusFilters((prev) => {
      const next = new Set(prev);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let matched = statusFilters.size > 0 ? items.filter((i) => statusFilters.has(i.status)) : items;
    if (q) {
      matched = matched.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.genre.toLowerCase().includes(q) ||
          i.platform.toLowerCase().includes(q),
      );
    }
    return sortMedia(matched, sortBy);
  }, [items, statusFilters, searchQuery, sortBy]);

  // What we render, in the chosen order: single titles, and movies that share
  // a TMDB collection together as one series (two or more of them).
  const rows = useMemo<LibraryRow[]>(() => {
    const out: LibraryRow[] = [];
    const done = new Set<string>();
    for (const item of filteredItems) {
      const id = activeType === 'movie' ? item.collection_id : '';
      const matched = id ? filteredItems.filter((i) => i.collection_id === id) : [item];
      if (matched.length < 2) {
        out.push({ kind: 'single', item });
      } else if (!done.has(id)) {
        done.add(id);
        out.push({
          kind: 'series',
          collectionId: id,
          collectionName: item.collection_name || 'Movie series',
          members: items.filter((i) => i.collection_id === id).sort(byYearThenTitle),
          matched,
        });
      }
    }
    return out;
  }, [items, filteredItems, activeType]);

  const counts = useMemo(() => {
    const byStatus: Record<string, number> = { all: items.length };
    for (const it of items) byStatus[it.status] = (byStatus[it.status] || 0) + 1;
    return byStatus;
  }, [items]);

  // Throws the user-facing reason when `candidate` would duplicate a library
  // entry. `items` is the full (status-unfiltered) shelf for the active type,
  // so it doubles as the duplicate pool whenever types match.
  const assertNotDuplicate = async (candidate: FormState, selfId?: number) => {
    const pool = candidate.type === activeType ? items : await mediaApi.list({ type: candidate.type });
    const duplicate = findDuplicateMedia(pool, candidate, selfId);
    if (duplicate) {
      throw new Error(
        `${TYPE_META[candidate.type]?.label || 'Item'} already in library: ${duplicateMediaDescription(duplicate)}`,
      );
    }
  };

  // Nothing saves until Save (or Add to library); closing with changes asks twice.
  const editor = useEditorDraft({
    open: showForm,
    editing: !!(showForm && editItem),
    value: form,
    invalid: form.title.trim() ? null : 'an entry needs a title.',
    save: async (v) => {
      if (!editItem) return;
      await assertNotDuplicate(v, editItem.id);
      await writeMedia(editItem.id, mediaPayload(v));
    },
  });
  const loadDraft = editor.load;
  const closeForm = () => editor.close(() => setShowForm(false));

  const openForm = useCallback(
    (item?: MediaEntry) => {
      setDetailsForm(false);
      if (item) {
        const loaded = mediaFormOf(item);
        setEditItem(item);
        setForm(loaded);
        loadDraft(loaded);
      } else {
        const blank = blankForm();
        setEditItem(null);
        setForm(blank);
        loadDraft(blank);
      }
      setShowForm(true);
    },
    [blankForm, loadDraft],
  );

  // `?id=` (from a tag reference) opens that entry once its shelf loads.
  const deepLinkId = Number(searchParams.get('id')) || null;
  const [linkHandled, setLinkHandled] = useState<number | null>(null);
  if (deepLinkId && !loading && linkHandled !== deepLinkId) {
    setLinkHandled(deepLinkId);
    const item = items.find((m) => m.id === deepLinkId);
    if (item) openForm(item);
  }
  useEffect(() => {
    if (!deepLinkId || loading) return;
    const next = new URLSearchParams(searchParams);
    next.delete('id');
    setSearchParams(next, { replace: true });
  }, [deepLinkId, loading, searchParams, setSearchParams]);

  const mediaAddLabel = `Add ${(TYPE_META[activeType]?.label || 'entry').toLowerCase()}`;
  const handleAdd = useCallback(() => {
    if (isBookmarkTab) setBookmarkAddSignal((s) => s + 1);
    else openForm();
  }, [isBookmarkTab, openForm]);

  const handleExternalSelect = async (r: MediaSearchResult) => {
    // Combined movie+show search: the picked row's kind (carried in its
    // external_id) sets the form type, so picking a show from the movie
    // tab flips to 'show' and reveals the show-progress section. Books
    // keep their type (Open Library ids carry no tmdb kind).
    const kind = tmdbKindLabel(r.external_id);
    const selectedType = kind === 'Show' ? 'show' : kind === 'Movie' ? 'movie' : form.type;
    const isUpcoming = hasFutureRelease(selectedType, r.release_date);
    // Optimistic prefill from the search row.
    setForm((f) => ({
      ...f,
      title: r.title,
      type: selectedType,
      status: isUpcoming ? 'upcoming' : 'pending',
      poster_url: r.poster_url,
      year: r.year ? parseInt(r.year) : null,
      release_date: r.release_date || '',
      genre: r.genre,
      external_id: r.external_id,
    }));
    // For TMDB sources we have a details endpoint; book results from
    // Open Library don't support it (and we'd need a different shape).
    if (!r.external_id.startsWith('tmdb:')) return;
    try {
      const d = await mediaApi.details(r.external_id);
      const detailedType = d.type;
      setForm((f) => {
        const releaseDate = d.release_date || f.release_date;
        return {
          ...f,
          // Don't clobber the title if the user already started typing.
          title: f.title || d.title,
          type: detailedType,
          status: hasFutureRelease(detailedType, releaseDate)
            ? 'upcoming'
            : f.status === 'upcoming'
              ? 'pending'
              : f.status,
          poster_url: f.poster_url || d.poster_url,
          year: f.year || (d.year ? parseInt(d.year) : null),
          release_date: releaseDate,
          genre: f.genre || d.genre,
          seasons_total: d.seasons_total || f.seasons_total,
          episodes_total: d.episodes_total || f.episodes_total,
          season_episodes: d.season_episodes && d.season_episodes.length > 0 ? d.season_episodes : f.season_episodes,
          collection_id: d.collection_id || f.collection_id,
          collection_name: d.collection_name || f.collection_name,
        };
      });
    } catch {
      // Detail fetch is a best-effort enrichment — the search row is
      // already in the form; silently fall back if TMDB hiccups.
    }
  };

  const handleSave = async () => {
    if (editItem) {
      await editor.save(() => setShowForm(false));
      return;
    }
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await assertNotDuplicate(form);
    } catch (err) {
      toast.error(failureText(err, 'Could not check for duplicates. Try again in a moment.'));
      setSaving(false);
      return;
    }
    await createMedia.mutateAsync(mediaPayload(form)).finally(() => setSaving(false));
    setShowForm(false);
  };

  const handleDelete = async (id: number) => {
    editor.cancel();
    await deleteMedia.mutateAsync(id);
    setShowForm(false);
  };

  const TypeIcon = TYPE_META[activeType]?.icon || Film;

  // The open item as the library has it now (quick changes refetch it).
  const liveItem = editItem ? (items.find((m) => m.id === editItem.id) ?? editItem) : null;
  const showDetail = !!liveItem && !detailsForm;
  const openDetailsForm = () => {
    if (!liveItem) return;
    const loaded = mediaFormOf(liveItem);
    setEditItem(liveItem);
    setForm(loaded);
    loadDraft(loaded);
    setDetailsForm(true);
  };
  const detailView = liveItem ? (
    <MediaDetailView
      item={liveItem}
      library={items}
      onClose={closeForm}
      onEdit={openDetailsForm}
      onOpen={openForm}
      save={writeMedia}
      create={(patch) => createMedia.mutateAsync(patch)}
    />
  ) : null;

  // Memoize shelf rendering so typing in the dialog never rerenders it. Filtering
  // and sorting answer at once; only a change to the titles themselves (a new
  // status) moves the cards, gliding to their new places.
  const gridEl = useMemo(() => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center gap-4 py-20">
          <M3CookieLoader size="lg" tone="primary" />
          <span className="mono label-kicker text-xs tracking-[0.22em] text-muted-foreground">opening library…</span>
        </div>
      );
    }
    if (filteredItems.length === 0) {
      return (
        <EmptyState
          type={activeType}
          hasFilter={statusFilters.size > 0 || !!searchQuery}
          onAdd={() => openForm()}
          onClear={() => {
            setStatusFilters(new Set());
            setSearchQuery('');
          }}
        />
      );
    }
    if (viewMode === 'table') {
      return (
        <Reshuffle when={items}>
          <MediaTable items={filteredItems} showPlatform={activeType === 'movie'} onPick={openForm} />
        </Reshuffle>
      );
    }

    // Up next: what you're in the middle of. With nothing started (and no
    // search or filter), the first three waiting to be picked up.
    const singles = rows.flatMap((row) => (row.kind === 'single' ? [row.item] : []));
    const started = singles.filter((i) => i.status === 'in_progress' || i.status === 'new_season');
    const upNext =
      started.length > 0 || statusFilters.size > 0 || searchQuery
        ? started
        : singles.filter((i) => i.status === 'pending' && i.poster_url).slice(0, 3);

    // The rest by status, in lifecycle order; a series sits with its most active movie.
    const rest = rows.filter((row) => row.kind === 'series' || !upNext.includes(row.item));
    const sections = STATUS_OPTIONS.map(({ value, label }) => ({
      label,
      rows: rest.filter((row) => rowStatus(row) === value),
    })).filter((section) => section.rows.length > 0);

    const Body = viewMode === 'grid' ? PosterWall : LibraryList;
    return (
      <Reshuffle when={items} className="flex flex-col gap-9">
        <UpNext items={upNext} onOpen={openForm} />
        <Body sections={sections} onOpen={openForm} onOpenSeries={setSeriesDialog} />
      </Reshuffle>
    );
  }, [loading, items, filteredItems, rows, viewMode, statusFilters, searchQuery, activeType, openForm]);

  // ---- Add/Edit form: shared title + body + footer, hosted in a centered
  // Dialog on desktop and a full-height, keyboard-safe bottom Sheet on phones.
  const mediaFormTitle = (
    <>
      <TypeIcon className="size-5 text-muted-foreground" />
      {editItem ? 'Edit' : 'Add'} {TYPE_META[form.type]?.label || 'Entry'}
    </>
  );
  const mediaFormSubtitle = editItem ? null : 'Search a database or fill it in manually';

  // Grids collapse to one column on narrow screens so nothing shrinks
  // below a usable size; the poster shrinks 120→96px on phones.
  const mediaFormFields = (
    <>
      {/* Phones: full-width title row; the poster preview lives in the sheet
          header backdrop instead of a column (restore grid-cols-[96px_1fr]
          to bring the mobile column back). Desktop keeps the 120px poster
          column exactly as before. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[120px_1fr] sm:gap-5">
        {/* Poster preview — desktop column */}
        <div className="hidden aspect-[2/3] w-full items-center justify-center overflow-hidden rounded-2xl border border-[hsl(var(--outline-variant))] bg-[hsl(var(--surface-container))] text-muted-foreground sm:flex">
          {form.poster_url ? (
            <img draggable={false} src={form.poster_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImageIcon className="size-8 opacity-30" />
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label className="label-kicker font-mono text-xs text-muted-foreground">
              Title <span className="text-destructive">*</span>
            </Label>
            <TitleAutocomplete
              value={form.title}
              type={form.type}
              autoFocus={!editItem}
              source={form.external_id}
              onChange={(v) =>
                setForm((f) => {
                  const changedExternalTitle = !!f.external_id && v !== f.title;
                  return {
                    ...f,
                    title: v,
                    external_id: changedExternalTitle ? '' : f.external_id,
                    release_date: changedExternalTitle ? '' : f.release_date,
                    status:
                      changedExternalTitle && (f.status === 'upcoming' || f.status === 'new_season')
                        ? 'pending'
                        : f.status,
                  };
                })
              }
              onSelect={handleExternalSelect}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FieldSimple label="Year">
              <YearField value={form.year} onChange={(y) => setForm({ ...form, year: y })} />
            </FieldSimple>
            <FieldSimple label="Genre">
              <Input
                value={form.genre}
                onChange={(e) => setForm({ ...form, genre: e.target.value })}
                placeholder="Action, Drama"
              />
            </FieldSimple>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="label-kicker font-mono text-xs text-muted-foreground">Rating</Label>
            <StarRating value={form.rating} interactive size="md" onChange={(v) => setForm({ ...form, rating: v })} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <FieldSelect
          label="Type"
          value={form.type}
          onChange={(v) => {
            const type = mediaKind(v || 'movie');
            setForm({
              ...form,
              type,
              status: hasFutureRelease(type, form.release_date)
                ? 'upcoming'
                : form.status === 'upcoming' || form.status === 'new_season'
                  ? 'pending'
                  : form.status,
            });
          }}
          options={Object.entries(TYPE_META).map(([k, v]) => ({ value: k, label: v.label }))}
        />
        <FieldSelect
          label={formIsUpcoming ? 'Status (automatic)' : 'Status'}
          value={form.status}
          onChange={(v) => setForm({ ...form, status: (v as MediaStatus) || 'pending' })}
          options={EDITABLE_STATUS_OPTIONS.map((s) => ({ value: s.value, label: s.label }))}
          disabled={formIsUpcoming}
          renderValue={(value) => {
            const look = STATUS_LOOK[value as MediaStatus];
            const Glyph = look?.icon;
            return (
              <span className="flex items-center gap-2">
                {Glyph && <Glyph className="size-4" style={{ color: look.hue }} />}
                {statusMeta(value as MediaStatus)?.label ?? value}
              </span>
            );
          }}
          renderOption={(o) => {
            const look = STATUS_LOOK[o.value as MediaStatus];
            const Glyph = look?.icon;
            return (
              <span className="flex items-center gap-2">
                {Glyph && <Glyph className="size-4" style={{ color: look.hue }} />}
                {o.label}
              </span>
            );
          }}
        />
        <FieldSelect
          label="Platform"
          value={form.platform || 'none'}
          onChange={(v) => setForm({ ...form, platform: !v || v === 'none' ? '' : v })}
          options={[{ value: 'none', label: 'Not specified' }, ...PLATFORM_OPTIONS]}
          renderValue={(v) =>
            v && v !== 'none' ? (
              <PlatformLogo platform={v} />
            ) : (
              <span className="text-muted-foreground">Not specified</span>
            )
          }
          renderOption={(o) =>
            o.value === 'none' ? (
              <span className="text-muted-foreground">Not specified</span>
            ) : (
              <PlatformLogo platform={o.value} />
            )
          }
        />
      </div>

      {form.type === 'show' && <ShowProgressSection form={form} setForm={setForm} />}

      {form.type === 'book' && (
        <Section title="Reading progress">
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="Pages read"
              value={form.episodes_watched}
              onChange={(n) => setForm({ ...form, episodes_watched: n })}
            />
            <NumberField
              label="Total pages"
              value={form.episodes_total}
              onChange={(n) => setForm({ ...form, episodes_total: n })}
            />
          </div>
          {form.episodes_total > 0 && (
            <ProgressBar
              watched={form.episodes_watched}
              total={form.episodes_total}
              label="Pages"
              itemStatus={form.status}
            />
          )}
        </Section>
      )}

      {/* Movie collection callout — when TMDB tells us the movie is
          part of a series (e.g. "Mission: Impossible Collection"). */}
      {form.type === 'movie' && form.collection_id && (
        <CollectionBadge
          collectionId={form.collection_id}
          collectionName={form.collection_name}
          currentExternalID={form.external_id}
        />
      )}

      <FieldSimple label="Poster URL">
        <Input
          value={form.poster_url}
          onChange={(e) => setForm({ ...form, poster_url: e.target.value })}
          placeholder="https://…"
        />
      </FieldSimple>

      <FieldSimple label="Notes">
        <Textarea
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          rows={3}
          placeholder="Your thoughts…"
        />
      </FieldSimple>

      {editItem && <ActivityTimeline mediaId={editItem.id} type={editItem.type} />}
    </>
  );

  const mediaFormFooter = (
    <>
      {editItem && (
        <Button variant="destructive-quiet" size="lg" onClick={() => handleDelete(editItem.id)} className="gap-1.5">
          <Trash2 className="size-4" /> Delete
        </Button>
      )}
      <EditActions
        headed
        draft={editor}
        onCancel={() => setShowForm(false)}
        onSave={() => void handleSave()}
        saveLabel={editItem ? 'Save' : saving ? 'Adding…' : 'Add to library'}
        disabled={saving || !form.title.trim()}
      />
    </>
  );

  return (
    <PageShell
      title="Library"
      hideScrollbar
      actions={
        !isMobileMedia ? (
          <span className="inline-flex rounded-full">
            <Button type="button" size="sm" onClick={handleAdd} className="gap-1.5">
              <Plus className="size-3.5" /> {mediaAddLabel}
            </Button>
          </span>
        ) : undefined
      }
      navigation={
        <PageShellTabs
          bare
          ariaLabel="Media sections"
          value={activeType}
          options={Object.entries(TYPE_META).map(([key, meta]) => ({
            value: key,
            label: meta.plural,
            icon: meta.icon,
          }))}
          onChange={switchType}
        />
      }
    >
      {isBookmarkTab ? (
        <BookmarksPanel kind={activeType as 'video' | 'site'} addSignal={bookmarkAddSignal} />
      ) : (
        <div className="relative flex min-w-0 flex-col gap-5">
          <LibraryToolbar
            // A new tab starts with the search closed.
            key={activeType}
            filters={STATUS_OPTIONS.map((s) => ({ ...s, count: counts[s.value] || 0 })).filter(
              (s) => s.count > 0 || statusFilters.has(s.value),
            )}
            total={items.length}
            chosen={statusFilters}
            onToggle={toggleStatusFilter}
            onClearFilters={() => setStatusFilters(new Set())}
            query={searchQuery}
            onQuery={setSearchQuery}
            sorts={SORT_OPTIONS}
            sort={sortBy}
            onSort={setSortBy}
            views={VIEW_MODES}
            view={viewMode}
            onView={setViewMode}
          />

          {/* Grid / list (memoized — see gridEl above) */}
          <div className="relative">{gridEl}</div>
        </div>
      )}

      {isMobileMedia ? (
        /* Phones: full-height bottom Sheet pinned to the visual viewport so
           the focused field + sticky footer stay above the keyboard. */
        <Sheet
          open={showForm}
          onOpenChange={(open) => (open ? setShowForm(true) : closeForm())}
          onOpenChangeComplete={(open) => {
            if (!open) setEditItem(null);
          }}
        >
          <SheetContent
            side="bottom"
            showCloseButton={false}
            style={vvBox ? { height: vvBox.height, top: vvBox.top, bottom: 'auto' } : { height: '100dvh' }}
            className="max-w-full gap-0 rounded-t-[28px] p-0"
          >
            {showDetail ? (
              <>
                <SheetTitle className="sr-only">{liveItem?.title}</SheetTitle>
                <SheetDescription className="sr-only">Media details</SheetDescription>
                {detailView}
              </>
            ) : (
              <>
                {/* EXPERIMENTAL poster header: when the entry has art, the title
                bar shows it full-bleed under a gradient scrim that resolves
                into the sheet surface — image + solid scrim, no blur/glass.
                No poster → plain header, exactly the old look. */}
                <div className="relative shrink-0 overflow-hidden">
                  {form.poster_url && (
                    <>
                      <img
                        draggable={false}
                        src={form.poster_url}
                        alt=""
                        aria-hidden
                        className="absolute inset-0 h-full w-full object-cover object-[center_22%]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[hsl(var(--surface-container-high))] via-[hsl(var(--surface-container-high)/0.72)] to-[hsl(var(--surface-container-high)/0.18)]" />
                    </>
                  )}
                  <SheetTitle className="sr-only">{mediaFormTitle}</SheetTitle>
                  <SheetDescription className="sr-only">{mediaFormSubtitle}</SheetDescription>
                  <div className={cn('relative px-5 pb-3', form.poster_url ? 'pt-20' : 'pt-5')}>
                    <DialogSheetHeader
                      plain
                      title={mediaFormTitle}
                      description={mediaFormSubtitle}
                      onClose={closeForm}
                      warning={editor.warning}
                    />
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-5">{mediaFormFields}</div>

                <div className="flex shrink-0 items-center gap-2 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                  {mediaFormFooter}
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>
      ) : (
        <PanelDialog
          open={showForm}
          onClose={closeForm}
          onCloseComplete={() => setEditItem(null)}
          ariaLabel={typeof mediaFormTitle === 'string' ? mediaFormTitle : 'Edit media'}
          className="top-[6vh] right-0 left-0 mx-auto max-h-[88vh] w-[min(48rem,92vw)]"
        >
          {showDetail ? (
            detailView
          ) : (
            <>
              <div className="shrink-0 px-6 pt-6 pb-2">
                <DialogSheetHeader
                  plain
                  title={mediaFormTitle}
                  description={mediaFormSubtitle}
                  onClose={closeForm}
                  warning={editor.warning}
                />
              </div>

              <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">{mediaFormFields}</div>

              <div className="flex shrink-0 items-center gap-2 px-6 py-4">{mediaFormFooter}</div>
            </>
          )}
        </PanelDialog>
      )}
      <SeriesDialog row={seriesDialog} onClose={() => setSeriesDialog(null)} onPickItem={openForm} />

      {isMobileMedia && (
        <Button
          type="button"
          size="fab"
          onClick={handleAdd}
          aria-label={mediaAddLabel}
          className="fixed right-4 z-40 bg-[hsl(var(--primary-container))] text-[hsl(var(--on-primary-container))] hover:bg-[hsl(var(--primary-container))] hover:brightness-[0.97] md:hidden"
          style={{
            bottom: 'calc(env(safe-area-inset-bottom) + 84px)',
          }}
        >
          <Plus className="size-6" />
        </Button>
      )}
    </PageShell>
  );
}

/* ---------------- Helpers ---------------- */

function FieldSimple({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label className="label-kicker font-mono text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function FieldSelect({
  label,
  value,
  onChange,
  options,
  renderValue,
  renderOption,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  renderValue?: (v: string) => React.ReactNode;
  renderOption?: (o: { value: string; label: string }) => React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label className="label-kicker font-mono text-xs text-muted-foreground">{label}</Label>
      <Select value={value} onValueChange={(v) => onChange(v ?? '')} disabled={disabled}>
        <SelectTrigger className="h-9 text-sm" aria-label={disabled ? `${label}: ${value}` : undefined}>
          <SelectValue>{renderValue ? renderValue(value) : options.find((o) => o.value === value)?.label}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {renderOption ? renderOption(o) : o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-card p-3">
      <h4 className="label-kicker font-mono text-xs text-muted-foreground">{title}</h4>
      {children}
    </div>
  );
}

function EmptyState({
  type,
  hasFilter,
  onAdd,
  onClear,
}: {
  type: string;
  hasFilter: boolean;
  onAdd: () => void;
  onClear: () => void;
}) {
  const meta = TYPE_META[type];
  const Icon = meta?.icon || Film;
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-20 text-center">
      <Icon className="mb-3 size-10 text-muted-foreground/40" />
      <p className="text-sm text-muted-foreground">
        {hasFilter
          ? `No ${meta?.plural.toLowerCase()} match the current filter.`
          : `No ${meta?.plural.toLowerCase()} tracked yet.`}
      </p>
      <div className="mt-4 flex gap-2">
        {hasFilter && (
          <Button variant="ghost" size="sm" onClick={onClear}>
            <X className="size-3.5" /> Clear filter
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={onAdd}>
          <Plus className="size-3.5" /> Add {meta?.label?.toLowerCase()}
        </Button>
      </div>
    </div>
  );
}

// MediaThumb — small thumbnail used in the design's list view. Uses the
// real poster when available, otherwise an index-derived colour panel
// matching the redesign aesthetic.
function MediaThumb({
  item,
  index,
  variant = 'sm',
  className,
}: {
  item: MediaEntry;
  index: number;
  variant?: 'sm' | 'card';
  className?: string;
}) {
  const sizeClass = variant === 'card' ? 'w-[52px] h-[76px] rounded-xl' : 'w-12 h-[66px] rounded-lg';
  const classes = cn(sizeClass, 'shrink-0 object-cover ring-1 ring-border/60', className);
  if (item.poster_url) {
    return <img src={item.poster_url} alt="" loading="lazy" className={classes} />;
  }
  return (
    <div
      className={cn(sizeClass, 'shrink-0 ring-1 ring-border/60', className)}
      style={{ background: `hsl(var(--m${(index % 5) + 1}))` }}
    />
  );
}

// sortMedia — pure sort against the loaded items. Handles missing
// values (empty rating / no completion timestamp) by treating them as
// the "lowest priority" — they sink to the end so the sort stays
// honest. We always return a fresh array so the parent useMemo's
// equality check fires.
function sortMedia(items: MediaEntry[], by: SortKey): MediaEntry[] {
  const cmpStr = (a: string, b: string) => a.localeCompare(b);
  // Helper: descending date — empty pushes to end.
  const byDateDesc = (key: 'created_at' | 'updated_at' | 'last_completed_at') => (a: MediaEntry, b: MediaEntry) => {
    const ax = a[key] || '';
    const bx = b[key] || '';
    if (!ax && !bx) return 0;
    if (!ax) return 1;
    if (!bx) return -1;
    return bx.localeCompare(ax);
  };
  // Helper: ascending date — empty pushes to end.
  const byDateAsc = (key: 'created_at' | 'updated_at' | 'last_completed_at') => (a: MediaEntry, b: MediaEntry) => {
    const ax = a[key] || '';
    const bx = b[key] || '';
    if (!ax && !bx) return 0;
    if (!ax) return 1;
    if (!bx) return -1;
    return ax.localeCompare(bx);
  };
  const out = [...items];
  switch (by) {
    case 'updated_desc':
      out.sort(byDateDesc('updated_at'));
      break;
    case 'added_desc':
      out.sort(byDateDesc('created_at'));
      break;
    case 'added_asc':
      out.sort(byDateAsc('created_at'));
      break;
    case 'completed_desc':
      out.sort(byDateDesc('last_completed_at'));
      break;
    case 'rating_desc':
      out.sort((a, b) => (b.rating || 0) - (a.rating || 0) || byDateDesc('updated_at')(a, b));
      break;
    case 'year_desc':
      out.sort((a, b) => (b.year || 0) - (a.year || 0) || cmpStr(a.title, b.title));
      break;
    case 'year_asc':
      out.sort((a, b) => (a.year || 9999) - (b.year || 9999) || cmpStr(a.title, b.title));
      break;
    case 'title_asc':
      out.sort((a, b) => cmpStr(a.title, b.title));
      break;
    case 'status':
      out.sort((a, b) => (STATUS_ORDER[a.status] ?? 99) - (STATUS_ORDER[b.status] ?? 99) || cmpStr(a.title, b.title));
      break;
  }
  return out;
}

// watchAgeLabel — short relative-time label shown next to title in the
// list view. Prefers "completed" once the user has finished, else
// falls back to "added" so brand-new items still have provenance.
function watchAgeLabel(item: MediaEntry): string {
  if (item.last_completed_at) {
    return 'Completed ' + relativeShort(item.last_completed_at);
  }
  if (item.created_at) {
    return 'Added ' + relativeShort(item.created_at);
  }
  return '';
}

function relativeShort(iso: string): string {
  try {
    return formatDistanceToNow(parseISO(iso), { addSuffix: true });
  } catch {
    return iso;
  }
}

function relativeTiny(iso: string): string {
  let long: string;
  try {
    long = formatDistanceToNow(parseISO(iso), { addSuffix: true });
  } catch {
    return iso;
  }
  return long
    .replace(/^less than a minute ago$/, 'now')
    .replace(/^about /, '')
    .replace(/^over /, '')
    .replace(/^almost /, '')
    .replace(/ minutes? ago$/, 'm ago')
    .replace(/ hours? ago$/, 'h ago')
    .replace(/ days? ago$/, 'd ago')
    .replace(/ weeks? ago$/, 'w ago')
    .replace(/ months? ago$/, 'mo ago')
    .replace(/ years? ago$/, 'y ago');
}

function chipClassFor(status: MediaStatus): string {
  switch (status) {
    case 'in_progress':
      return 'chip-amber';
    case 'new_season':
      return 'chip-sky';
    case 'complete':
      return 'chip-olive'; // green — done
    case 'waiting':
      return 'chip-sky'; // slate — on hold
    case 'dropped':
    case 'scratched':
      return 'chip-rose';
    case 'upcoming':
      return 'chip-upcoming';
    default:
      return '';
  }
}

/** A series counts as its most active matched movie. */
function rowStatus(row: LibraryRow): MediaStatus {
  if (row.kind === 'single') return row.item.status;
  return STATUS_OPTIONS.find((s) => row.matched.some((m) => m.status === s.value))?.value ?? 'pending';
}

// ─── Table view — maximum density ────────────────────────────────────────
// Sorting stays in the toolbar's sort control; the table is a flat readout.
function MediaTable({
  items,
  showPlatform,
  onPick,
}: {
  items: MediaEntry[];
  showPlatform: boolean;
  onPick: (item: MediaEntry) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-[20px] bg-card">
      <table className="w-full min-w-[560px] border-collapse text-sm">
        <thead>
          <tr className="mono label-kicker text-left text-xs text-muted-foreground">
            <th className="px-4 py-3 font-medium">Title</th>
            <th className="w-16 px-3 py-3 font-medium">Year</th>
            <th className="w-32 px-3 py-3 font-medium">Status</th>
            <th className="w-24 px-3 py-3 font-medium">Rating</th>
            <th className={cn('px-3 py-3 font-medium', showPlatform ? 'w-36' : 'w-44')}>
              {showPlatform ? 'Platform' : 'Progress'}
            </th>
            <th className="w-28 px-3 py-3 pr-4 text-right font-medium">Updated</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => {
            const statusDisplay = mediaStatusDisplay(item);
            return (
              <tr
                key={item.id}
                data-shuffle={`item-${item.id}`}
                onClick={() => onPick(item)}
                className="group cursor-pointer border-t border-[hsl(var(--outline-variant))] transition-colors hover:bg-[hsl(var(--surface-container))]"
              >
                <td className="relative px-4 py-2">
                  {/* Ambient art — same poster bleed as the list rows,
                      scoped to the title cell (tr can't anchor absolutes). */}
                  {item.poster_url && (
                    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                      <img
                        draggable={false}
                        src={item.poster_url}
                        alt=""
                        loading="lazy"
                        className="h-full w-full scale-125 object-cover opacity-[0.26] blur-lg saturate-150 transition-opacity duration-300 group-hover:opacity-[0.4] dark:opacity-[0.36] dark:group-hover:opacity-[0.5]"
                        style={{
                          maskImage: 'linear-gradient(to right, black 40%, transparent 98%)',
                          WebkitMaskImage: 'linear-gradient(to right, black 40%, transparent 98%)',
                        }}
                      />
                    </span>
                  )}
                  <span className="relative flex min-w-0 items-center gap-2.5">
                    <MediaThumb item={item} index={idx} variant="sm" className="!h-10 !w-7 !rounded" />
                    <span className="serif max-w-[18rem] truncate font-medium">{item.title || 'Untitled'}</span>
                  </span>
                </td>
                <td className="mono px-3 py-2 text-xs text-muted-foreground tabular-nums">{item.year || ''}</td>
                <td className="px-3 py-2">
                  <MediaStatusBadge
                    status={isUpcomingRelease(item) ? 'upcoming' : item.status}
                    label={statusDisplay.shortLabel}
                    title={statusDisplay.label}
                  />
                </td>
                <td className="px-3 py-2">
                  <Stars value={item.rating} />
                </td>
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {showPlatform ? (
                    item.platform && <PlatformLogo platform={item.platform} iconClassName="size-[15px]" />
                  ) : (
                    <span className="tabular-nums">{progressLabel(item)}</span>
                  )}
                </td>
                <td className="mono px-3 py-2 pr-4 text-right text-xs whitespace-nowrap text-muted-foreground">
                  {item.updated_at && relativeTiny(item.updated_at)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SeriesDialog({
  row,
  onClose,
  onPickItem,
}: {
  row: SeriesRow | null;
  onClose: () => void;
  onPickItem: (m: MediaEntry) => void;
}) {
  if (!row) return null;
  const cover = row.members[0];
  const watched = row.members.filter((m) => m.status === 'complete').length;
  const upcoming = nextUpcomingMember(row.members);
  const upcomingDate = upcoming ? formatReleaseDate(upcoming.release_date) : '';
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="flex max-h-[85vh] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="flex shrink-0 flex-row items-center gap-4 p-5">
          {cover.poster_url ? (
            <img
              draggable={false}
              src={cover.poster_url}
              alt=""
              className="h-[68px] w-12 shrink-0 rounded object-cover ring-1 ring-border/60"
            />
          ) : (
            <div className="h-[68px] w-12 shrink-0 rounded bg-muted" />
          )}
          <div className="min-w-0 flex-1 text-left">
            <DialogTitle className="serif truncate text-lg font-medium">{seriesName(row.collectionName)}</DialogTitle>
            <div className="mono mt-0.5 text-xs text-muted-foreground">
              {seriesProgress(row.members)}
              {upcomingDate ? `, upcoming ${upcomingDate}` : ''}
            </div>
            <div className="mt-2 w-48">
              <SegmentedBar
                watched={watched}
                total={row.members.length}
                status={watched === row.members.length ? 'complete' : 'in_progress'}
                units={row.members.length}
                boxH={5}
              />
            </div>
          </div>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto">
          {row.members.map((m, mi) => {
            const statusDisplay = mediaStatusDisplay(m);
            return (
              <button
                key={m.id}
                onClick={() => {
                  onPickItem(m);
                  onClose();
                }}
                className={`m3-state flex w-full items-center gap-3 px-5 py-3 text-left transition-colors ${mi === 0 ? '' : 'border-t border-border/40'}`}
              >
                <span className="mono w-5 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                  {mi + 1}
                </span>
                <MediaThumb item={m} index={mi} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <div className="truncate text-[14px] font-medium">{m.title}</div>
                    {m.year ? <span className="mono text-xs text-muted-foreground">{m.year}</span> : null}
                  </div>
                  <div className="mono mt-0.5 truncate text-xs text-muted-foreground">{watchAgeLabel(m)}</div>
                </div>
                <MediaStatusBadge
                  status={isUpcomingRelease(m) ? 'upcoming' : m.status}
                  label={statusDisplay.label}
                  title={statusDisplay.label}
                  className="max-w-[11rem] shrink-0"
                />
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ActivityTimeline — watch-history rendered as a vertical list with a
// dot rail. Lazily fetches the events for the open dialog only.
function ActivityTimeline({ mediaId, type }: { mediaId: number; type: MediaKind }) {
  const [events, setEvents] = useState<MediaEventRow[] | null>(null);
  const [loading, setLoading] = useState(true);

  // A new load starts out loading.
  useOnChange([mediaId], () => setLoading(true));
  useEffect(() => {
    let cancel = false;
    mediaApi
      .events(mediaId)
      .then((rows) => {
        if (!cancel) setEvents(rows);
      })
      .catch(() => {
        if (!cancel) setEvents([]);
      })
      .finally(() => {
        if (!cancel) setLoading(false);
      });
    return () => {
      cancel = true;
    };
  }, [mediaId]);

  return (
    <Section title="Activity">
      {loading && (
        <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <M3CookieLoader size="sm" tone="secondary" /> Loading…
        </div>
      )}
      {!loading && events && events.length === 0 && (
        <div className="text-xs text-muted-foreground">No events yet. They're recorded as you update progress.</div>
      )}
      {!loading && events && events.length > 0 && (
        <ol className="relative ml-2 flex flex-col gap-3 border-l border-border/60 pl-4 text-sm">
          {events.map((e) => (
            <li key={e.id} className="relative">
              <span
                className="absolute top-[6px] -left-[21px] size-2 rounded-full"
                style={{ background: dotColorFor(e.kind) }}
              />
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-medium">{eventLabel(e, type)}</span>
                  {eventSublabel(e) && (
                    <span className="mono ml-1.5 text-xs text-muted-foreground">{eventSublabel(e)}</span>
                  )}
                </div>
                <span className="mono text-xs text-muted-foreground" title={e.created_at}>
                  {formatTimelineDate(e.created_at)}
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}

function dotColorFor(kind: MediaEventRow['kind']): string {
  switch (kind) {
    case 'completed':
      return 'hsl(var(--primary))';
    case 'started':
      return 'hsl(var(--secondary))';
    case 'progress':
      return 'hsl(var(--secondary) / 0.6)';
    case 'released':
      return 'hsl(var(--tertiary))';
    case 'new_season':
      return 'hsl(var(--secondary))';
    case 'dropped':
      return 'hsl(var(--destructive))';
    case 'rating':
      return 'hsl(var(--secondary))';
    default:
      return 'hsl(var(--muted-foreground) / 0.6)';
  }
}

function eventLabel(e: MediaEventRow, type: MediaKind): string {
  const verb = type === 'book' ? 'reading' : 'watching';
  switch (e.kind) {
    case 'added':
      return 'Added to library';
    case 'started':
      return `Started ${verb}`;
    case 'progress': {
      const n = watchedInRun(e);
      return type === 'show' && n > 0 ? `Watched ${n} episode${n === 1 ? '' : 's'}` : 'Progress';
    }
    case 'released':
      return 'Released, moved to Pending';
    case 'new_season':
      return 'New season detected';
    case 'completed':
      return 'Completed';
    case 'dropped':
      return 'Dropped';
    case 'rating':
      return `Rated ${e.meta.rating ?? '?'}/5`;
    default:
      return e.kind;
  }
}

/** Episodes a merged progress entry covers, when it records where it started. */
function watchedInRun(e: MediaEventRow): number {
  const { from_episodes_watched: from, episodes_watched: at } = e.meta || {};
  return typeof from === 'number' && typeof at === 'number' ? at - from : 0;
}

function eventSublabel(e: MediaEventRow): string {
  // For shows: "S2 · E6 (16/100 episodes)". For books: "p. 184/280".
  const m = e.meta || {};
  const parts: string[] = [];
  if (e.kind === 'new_season' && typeof m.old_seasons === 'number' && typeof m.new_seasons === 'number') {
    parts.push(`${m.old_seasons} → ${m.new_seasons} seasons`);
  }
  if (typeof m.season === 'number' && m.season > 0) {
    const at = `S${m.season}` + (typeof m.episode === 'number' && m.episode > 0 ? ` E${m.episode}` : '');
    const from = m.from_season && m.from_episode ? `S${m.from_season} E${m.from_episode}` : null;
    parts.push(from && from !== at ? `${from} → ${at}` : at);
  }
  if (typeof m.episodes_watched === 'number' && typeof m.episodes_total === 'number' && m.episodes_total > 0) {
    parts.push(`${m.episodes_watched}/${m.episodes_total} eps`);
  }
  return parts.join(', ');
}

function formatTimelineDate(iso: string): string {
  try {
    const d = parseISO(iso);
    const ageDays = (Date.now() - d.getTime()) / 86400000;
    return ageDays < 7 ? formatDistanceToNow(d, { addSuffix: true }) : format(d, 'MMM d, yyyy');
  } catch {
    return iso;
  }
}

function NumberField({
  label,
  value,
  min = 0,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
}) {
  return (
    <FieldSimple label={label}>
      <IntInput min={min} max={max} value={value || 0} onChange={onChange} />
    </FieldSimple>
  );
}

function YearField({ value, onChange }: { value: number | null; onChange: (y: number | null) => void }) {
  const [draft, setDraft] = useState(value ? String(value) : '');
  useOnChange([value], () => setDraft(value ? String(value) : ''));
  return (
    <Input
      type="number"
      inputMode="numeric"
      value={draft}
      placeholder="2024"
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        if (next === '') {
          onChange(null);
          return;
        }
        const n = parseInt(next, 10);
        if (!Number.isNaN(n)) onChange(n);
      }}
    />
  );
}

// ShowProgressSection — Microsoft-Todo-style progress capture for shows.
// When TMDB has given us per-season episode counts, we ask only for the
// current season and the current episode within it, then derive the
// cumulative `episodes_watched`. This makes the progress bar accurate
// even on the final season — being "on season 12 episode 5" of a
// 100-episode show is 95%, not 100%.
function ShowProgressSection({ form, setForm }: { form: FormState; setForm: (next: FormState) => void }) {
  const knownSeasons = form.season_episodes.length > 0;
  const totalSeasons = knownSeasons ? form.season_episodes.length : form.seasons_total;
  const totalEpisodes = knownSeasons ? form.season_episodes.reduce((s, n) => s + n, 0) : form.episodes_total;

  // Current position. `seasons_watched` is the canonical "I'm on
  // season N" value — we derive only when it's missing (legacy rows
  // imported before we tracked it). Using the explicit field keeps
  // backspacing the in-season episode to 0 from snapping the dropdown
  // back to the previous season at the cumulative-count boundary.
  const { currentSeason, episodesBefore, episodesInSeason } = useMemo(() => {
    if (!knownSeasons) {
      return {
        currentSeason: form.seasons_watched || 0,
        episodesBefore: 0,
        episodesInSeason: form.episodes_total,
      };
    }
    let s = form.seasons_watched;
    if (s < 1 || s > form.season_episodes.length) {
      // Derive from cumulative episodes only when seasons_watched is
      // empty / out of range. Walk until cumulative count would
      // overshoot — i.e. land in the season we're partway through.
      s = 1;
      let acc = 0;
      while (s <= form.season_episodes.length) {
        const len = form.season_episodes[s - 1];
        if (acc + len > form.episodes_watched) break;
        acc += len;
        s++;
      }
      if (s > form.season_episodes.length) s = form.season_episodes.length;
    }
    let before = 0;
    for (let i = 0; i < s - 1; i++) before += form.season_episodes[i] || 0;
    return {
      currentSeason: s,
      episodesBefore: before,
      episodesInSeason: form.season_episodes[s - 1] || 0,
    };
  }, [knownSeasons, form.season_episodes, form.episodes_watched, form.seasons_watched, form.episodes_total]);

  const currentEpisode = knownSeasons ? Math.max(0, form.episodes_watched - episodesBefore) : form.episodes_watched;

  const setSeason = (s: number) => {
    if (!knownSeasons) {
      setForm({ ...form, seasons_watched: s });
      return;
    }
    // Switching seasons: keep episode 1 of the new season as a fresh
    // anchor, but if we land on the same season, leave episodes_watched
    // alone so the user doesn't lose progress.
    if (s === currentSeason) return;
    let before = 0;
    for (let i = 0; i < s - 1; i++) before += form.season_episodes[i] || 0;
    setForm({
      ...form,
      seasons_watched: s,
      episodes_watched: before, // entering the new season at episode 0
    });
  };

  const setEpisodeInSeason = (ep: number) => {
    if (!knownSeasons) {
      setForm({ ...form, episodes_watched: ep });
      return;
    }
    // Clamp to [0..episodesInSeason]. Pinning seasons_watched here
    // keeps the dropdown stable when the user clears the input down to
    // 0 (otherwise the cumulative count lands on a season boundary
    // and the derivation above would flip back to the prior season).
    const clamped = Math.max(0, Math.min(episodesInSeason, ep));
    setForm({
      ...form,
      seasons_watched: currentSeason,
      episodes_watched: episodesBefore + clamped,
    });
  };

  return (
    <Section title="Watch progress">
      {knownSeasons ? (
        <>
          <div className="label-kicker font-mono text-xs text-muted-foreground">
            {totalSeasons} {totalSeasons === 1 ? 'season' : 'seasons'}, {totalEpisodes} total episodes
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FieldSelect
              label="Current season"
              value={String(currentSeason || 1)}
              onChange={(v) => setSeason(parseInt(v) || 1)}
              options={form.season_episodes.map((eps, i) => ({
                value: String(i + 1),
                label: `Season ${i + 1} (${eps} ep${eps === 1 ? '' : 's'})`,
              }))}
            />
            <NumberField
              label={`Current episode (1–${episodesInSeason || '?'})`}
              value={currentEpisode}
              min={0}
              max={episodesInSeason || undefined}
              onChange={setEpisodeInSeason}
            />
          </div>
          <div className="text-xs text-muted-foreground">
            {form.episodes_watched} of {totalEpisodes} episodes watched
          </div>
          {totalEpisodes > 0 && (
            <ProgressBar
              watched={form.episodes_watched}
              total={totalEpisodes}
              label="Episodes"
              itemStatus={form.status}
            />
          )}
        </>
      ) : (
        <>
          <div className="text-xs text-muted-foreground">
            Per-season counts weren't returned. Enter totals manually, or re-pick the show from search to fetch them.
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="Current season"
              value={form.seasons_watched}
              onChange={(n) => setForm({ ...form, seasons_watched: n })}
            />
            <NumberField
              label="Total seasons"
              value={form.seasons_total}
              onChange={(n) => setForm({ ...form, seasons_total: n })}
            />
            <NumberField
              label="Episodes watched"
              value={form.episodes_watched}
              onChange={(n) => setForm({ ...form, episodes_watched: n })}
            />
            <NumberField
              label="Total episodes"
              value={form.episodes_total}
              onChange={(n) => setForm({ ...form, episodes_total: n })}
            />
          </div>
          {form.episodes_total > 0 && (
            <ProgressBar
              watched={form.episodes_watched}
              total={form.episodes_total}
              label="Episodes"
              itemStatus={form.status}
            />
          )}
        </>
      )}
    </Section>
  );
}

// CollectionBadge — surfaces "this movie is part of <series>" once
// TMDB tells us about a `belongs_to_collection`. Lazily fetches the
// full collection and shows how many of its parts the user has already
// added. Click expands to show the part list with year + poster.
function CollectionBadge({
  collectionId,
  collectionName,
  currentExternalID,
}: {
  collectionId: string;
  collectionName: string;
  currentExternalID: string;
}) {
  const [open, setOpen] = useState(false);
  const [parts, setParts] = useState<CollectionPart[] | null>(null);
  const [mine, setMine] = useState<MediaEntry[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useOnChange([open, parts], () => {
    if (!open || parts !== null) return;
    setLoading(true);
    setError('');
  });
  useEffect(() => {
    if (!open || parts !== null) return;
    let cancel = false;
    (async () => {
      try {
        const [c, owned] = await Promise.all([
          mediaApi.collection(collectionId),
          mediaApi.list({ collection_id: collectionId }),
        ]);
        if (cancel) return;
        setParts(c.parts);
        setMine(owned);
      } catch (err) {
        if (cancel) return;
        const text = msg(err, 'Could not load collection parts');
        setError(text);
        toast.error('Could not load collection parts', { description: text });
      }
      if (!cancel) setLoading(false);
    })();
    return () => {
      cancel = true;
    };
  }, [open, collectionId, parts]);

  return (
    <Section title="Series">
      <div className="flex flex-wrap items-center gap-2">
        <span className="chip chip-sage">
          <Film className="size-3" /> {collectionName || 'Movie series'}
        </span>
        <button type="button" onClick={() => setOpen((v) => !v)} className="text-xs text-primary hover:underline">
          {open ? 'Hide' : 'Show'} parts
        </button>
      </div>
      {open && (
        <div className="mt-2 rounded-md border border-border/60 bg-background/40">
          {loading && (
            <div className="inline-flex items-center gap-2 p-3 text-xs text-muted-foreground">
              <M3CookieLoader size="sm" tone="secondary" /> Loading collection…
            </div>
          )}
          {!loading && error && <div className="p-3 text-xs text-destructive">{error}</div>}
          {!loading && parts && parts.length === 0 && (
            <div className="p-3 text-xs text-muted-foreground">No additional parts found.</div>
          )}
          {!loading && parts && parts.length > 0 && (
            <div className="flex flex-col">
              {parts.map((p, i) => {
                const owned = mine?.find((m) => m.external_id === p.external_id);
                const isCurrent = p.external_id === currentExternalID;
                const upcoming = isUpcomingCollectionPart(p);
                const releaseLabel = formatReleaseDate(p.release_date);
                return (
                  <div
                    key={p.external_id}
                    className={`flex items-center gap-3 px-3 py-2 text-sm ${i === 0 ? '' : 'border-t border-border/40'}`}
                  >
                    <span className="mono w-5 text-right text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                    {p.poster_url ? (
                      <img
                        draggable={false}
                        src={p.poster_url}
                        alt=""
                        className="h-10 w-7 shrink-0 rounded object-cover"
                      />
                    ) : (
                      <div className="h-10 w-7 shrink-0 rounded bg-muted" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className={`truncate ${isCurrent ? 'font-medium' : ''}`}>{p.title}</div>
                      <div className="font-mono text-xs text-muted-foreground">{releaseLabel || p.year}</div>
                    </div>
                    {upcoming && (
                      <span
                        className="chip chip-upcoming text-xs"
                        title={releaseLabel ? `Upcoming ${releaseLabel}` : 'Upcoming'}
                      >
                        Upcoming
                      </span>
                    )}
                    {isCurrent && <span className="chip chip-amber text-xs">This movie</span>}
                    {!isCurrent && owned && <span className="chip chip-sage text-xs">In library</span>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      {mine && parts && (
        <div className="mt-1 text-xs text-muted-foreground">
          {mine.length} of {parts.length} in your library
        </div>
      )}
    </Section>
  );
}

// ─── An item, opened ─────────────────────────────────────────────────────
// The cover hero, then what changes most (the next episode, status, stars,
// where you watch), the story, the series and notes. Taps save at once
// (status offers Undo); title, year, genre and poster sit behind Edit
// details (the form). Coloured with the title's own tones. Same as Android.
const MAIN_STATUSES: MediaStatus[] = ['pending', 'in_progress', 'complete'];

function MediaDetailView({
  item,
  library,
  onClose,
  onEdit,
  onOpen,
  save,
  create,
}: {
  item: MediaEntry;
  library: MediaEntry[];
  onClose: () => void;
  onEdit: () => void;
  onOpen: (item: MediaEntry) => void;
  save: (id: number, patch: MediaPatch) => Promise<void>;
  create: (patch: MediaPatch) => Promise<unknown>;
}) {
  // Taps show at once; the server's copy replaces them when it lands.
  const [over, setOver] = useState<MediaPatch>({});
  const [seenAt, setSeenAt] = useState(item.updated_at);
  if (seenAt !== item.updated_at) {
    setSeenAt(item.updated_at);
    setOver({});
  }
  const shown = { ...item, ...over } as MediaEntry;
  const [preview, setPreview] = useState<CollectionPart | null>(null);
  const details = useQuery({
    queryKey: ['media-details', item.external_id],
    queryFn: () => mediaApi.details(item.external_id),
    enabled: item.external_id.startsWith('tmdb:'),
    staleTime: 60 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: false,
  });
  const collection = useQuery({
    queryKey: ['media-collection', item.collection_id],
    queryFn: () => mediaApi.collection(item.collection_id),
    enabled: !!item.collection_id,
    staleTime: 60 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: false,
  });

  const apply = (patch: MediaPatch) => {
    setOver((o) => ({ ...o, ...patch }));
    save(item.id, patch).catch((err) => {
      setOver({});
      toast.error(failureText(err, 'Could not save'));
    });
  };
  const setStatus = (next: MediaStatus) => {
    const before = shown.status;
    if (next === before) return;
    apply({ status: next });
    toast(`Marked ${statusMeta(next)?.label ?? next}`, {
      id: 'media-status',
      action: { label: 'Undo', onClick: () => apply({ status: before }) },
    });
  };

  if (preview) {
    return (
      <SeriesPartPreview
        part={preview}
        seriesName={item.collection_name}
        onBack={() => setPreview(null)}
        onAdd={async (status) => {
          const d = await mediaApi.details(preview.external_id).catch(() => null);
          await create({
            title: preview.title,
            type: 'movie',
            status,
            poster_url: preview.poster_url || d?.poster_url || '',
            year: preview.year ? parseInt(preview.year) : null,
            release_date: preview.release_date || d?.release_date || '',
            genre: d?.genre ?? '',
            external_id: preview.external_id,
            collection_id: item.collection_id,
            collection_name: item.collection_name,
          });
          toast.success(`Added ${preview.title}`);
          setPreview(null);
        }}
      />
    );
  }

  const total = totalEpisodes(shown);
  const step = nextEpisodeStep(shown);
  const next = nextEpisode(shown);
  const upcoming = hasFutureRelease(shown.type, shown.release_date);
  const parts = collection.data?.parts;
  const meta = [shown.year ? String(shown.year) : '', shown.genre].filter(Boolean).join(', ');

  const seasons = shown.season_episodes ?? [];
  const facts: [string, string][] = [
    ['Type', TYPE_META[shown.type]?.label ?? shown.type],
    ['Released', shown.release_date ? formatReleaseDate(shown.release_date) : shown.year ? String(shown.year) : ''],
    ['Genre', shown.genre],
    [
      'Length',
      shown.type === 'show' && total > 0
        ? `${seasons.length || shown.seasons_total} ${(seasons.length || shown.seasons_total) === 1 ? 'season' : 'seasons'}, ${total} episodes`
        : '',
    ],
    ['Added', shown.created_at ? format(parseISO(shown.created_at), 'd MMM yyyy') : ''],
  ];

  // Desktop: two columns that fill the dialog, as the transaction dialog
  // does: the cover and your controls on the left, a tonal side panel with
  // the story, the series and the facts on the right. Phones: one column.
  return (
    <div
      className="flex min-h-0 flex-1 flex-col overflow-y-auto md:grid md:h-[min(40rem,88vh)] md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:overflow-hidden"
      style={titleToneVars(item.poster_color)}
    >
      <div className="flex min-w-0 flex-col md:min-h-0 md:overflow-y-auto">
        <MediaHero
          posterUrl={shown.poster_url}
          title={shown.title}
          lines={[
            meta,
            upcoming && shown.release_date ? `Releases ${formatReleaseDate(shown.release_date)}` : '',
            shown.type === 'book' ? (progressLabel(shown) ?? '') : '',
          ]}
          leading={<HeroButton label="Close" onClick={onClose} icon={<X className="size-4" />} />}
          trailing={<HeroButton label="Edit details" onClick={onEdit} icon={<Pencil className="size-4" />} />}
        />
        <div className="reveal flex flex-col gap-3 px-4 pb-5 md:px-6">
          {shown.type === 'show' && total > 0 && (
            <div className={cn('rounded-[24px] p-4', tt.container, tt.onContainer)}>
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="serif text-2xl font-semibold">{next ? `Next: ${next}` : 'All watched'}</div>
                  <div className="text-[13px] tabular-nums">{progressLabel(shown)}</div>
                </div>
                {step && (
                  <button
                    type="button"
                    onClick={() =>
                      apply({
                        episodes_watched: step.watched,
                        seasons_watched: step.season,
                        ...(step.complete ? { status: 'complete' as const } : {}),
                      })
                    }
                    className={cn(
                      'h-12 shrink-0 rounded-[18px] px-4 text-sm font-semibold transition-transform outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95 motion-reduce:transition-none',
                      tt.accentBg,
                      tt.onAccent,
                    )}
                  >
                    +1 episode
                  </button>
                )}
              </div>
              <SeasonBar watched={shown.episodes_watched} seasons={seasons} total={total} />
            </div>
          )}

          {upcoming ? (
            <div className="rounded-[20px] bg-[hsl(var(--tertiary-container))] p-4 text-sm text-[hsl(var(--on-tertiary-container))]">
              Upcoming. It moves to Pending on its release day.
            </div>
          ) : (
            <StatusButtons status={shown.status} onStatus={setStatus} />
          )}

          {/* Your stars and where you watch it: two rows in one card. */}
          <div className="divide-y divide-[hsl(var(--outline-variant)/0.5)] rounded-[20px] bg-[hsl(var(--surface-container-lowest))]">
            <div className="flex h-14 items-center justify-between px-4">
              <span className="text-sm text-muted-foreground">Your rating</span>
              <StarRating
                value={shown.rating || 0}
                interactive
                size="md"
                onChange={(v) => apply({ rating: v || null })}
              />
            </div>
            {shown.type !== 'book' && (
              <div className="flex h-14 items-center justify-between gap-3 px-4">
                <span className="text-sm text-muted-foreground">Where</span>
                <Select
                  value={shown.platform || 'none'}
                  onValueChange={(v) => apply({ platform: !v || v === 'none' ? '' : v })}
                >
                  <SelectTrigger
                    aria-label="Where you watch it"
                    className="h-10 w-auto min-w-40 rounded-full border-0 bg-[hsl(var(--surface-container-high))] pr-3 pl-1.5"
                  >
                    {shown.platform ? (
                      <span className="flex items-center gap-2">
                        <PlatformTile platform={shown.platform} />
                        {platformLabel(shown.platform)}
                      </span>
                    ) : (
                      <span className="pl-2 text-muted-foreground">Not set</span>
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Not set</SelectItem>
                    {PLATFORM_OPTIONS.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        <span className="flex items-center gap-2">
                          <PlatformTile platform={p.value} />
                          {p.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </div>
      </div>

      <aside className="reveal flex min-w-0 flex-col gap-4 px-4 pb-6 md:min-h-0 md:overflow-y-auto md:rounded-l-[24px] md:bg-[hsl(var(--surface-container-low))] md:px-5 md:pt-6">
        {/* Both arrive a moment later; their places are held from the start. */}
        {item.external_id.startsWith('tmdb:') && (
          <AboutCard key={item.external_id} text={details.data?.overview ?? ''} loading={details.isLoading} />
        )}
        {(collection.isLoading || (parts && parts.length > 1)) && (
          <SeriesShelf
            name={collection.data?.name || item.collection_name}
            parts={parts}
            current={shown}
            library={library}
            onOpen={onOpen}
            onPreview={setPreview}
          />
        )}
        {shown.notes && (
          <button
            type="button"
            onClick={onEdit}
            className="rounded-[20px] bg-[hsl(var(--surface-container-lowest))] p-4 text-left"
          >
            <div className="mb-1 text-sm text-muted-foreground">Notes</div>
            <div className="text-sm whitespace-pre-wrap">{shown.notes}</div>
          </button>
        )}
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 rounded-[20px] bg-[hsl(var(--surface-container-lowest))] p-4 text-sm">
          {facts
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <Fragment key={k}>
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="truncate">{v}</dd>
              </Fragment>
            ))}
        </dl>
        <button
          type="button"
          onClick={onEdit}
          className="mt-auto flex w-full items-center gap-2 rounded-[20px] bg-[hsl(var(--surface-container-lowest))] px-4 py-3.5 text-left hover:bg-[hsl(var(--surface-container-highest))]"
        >
          <span className="flex-1 whitespace-nowrap">Edit details</span>
          <span className="truncate text-xs text-muted-foreground">Title, year, genre, poster, notes</span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </button>
      </aside>
    </div>
  );
}

// One bar per season, each as long as its episode count: seen seasons full,
// the current one filled to where you are, the rest faint.
function SeasonBar({ watched, seasons, total }: { watched: number; seasons: number[]; total: number }) {
  const lengths = seasons.length > 0 ? seasons : [total];
  const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((t, n) => t + n, 0));
  return (
    <div className="mt-3 flex gap-1" aria-label={`${watched} of ${total} episodes watched`}>
      {lengths.map((n, i) => {
        const seen = Math.min(n, Math.max(0, watched - starts[i]));
        return (
          <div
            key={i}
            title={lengths.length > 1 ? `Season ${i + 1}, ${seen} of ${n}` : undefined}
            className="h-2 min-w-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/12"
            style={{ flex: `${Math.max(1, n)} 1 0` }}
          >
            <div className={cn('h-full rounded-full', tt.accentBg)} style={{ width: `${n ? (seen / n) * 100 : 0}%` }} />
          </div>
        );
      })}
    </div>
  );
}

// A platform's mark on its brand colour; the ring keeps dark brands visible on dark themes.
function PlatformTile({ platform }: { platform: string }) {
  const brand = PLATFORM_BRAND[platform];
  const glyph = (PLATFORM_PIXEL[platform] || PLATFORM_PIXEL.other).glyph;
  return (
    <span
      className="grid size-7 shrink-0 place-items-center rounded-lg ring-1 ring-[hsl(var(--outline-variant))]"
      style={{
        background: brand?.bg ?? 'hsl(var(--secondary-container))',
        color: brand?.fg ?? 'hsl(var(--on-secondary-container))',
      }}
    >
      <PixelIcon glyph={glyph} className="size-4" />
    </span>
  );
}

function HeroButton({ label, onClick, icon }: { label: string; onClick: () => void; icon: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-10 place-items-center rounded-full bg-white/20 text-white backdrop-blur-sm transition-colors hover:bg-white/30"
    >
      {icon}
    </button>
  );
}

// The cover hero: the poster blurred behind, the poster itself, the title in white.
function MediaHero({
  posterUrl,
  title,
  lines,
  leading,
  trailing,
}: {
  posterUrl: string;
  title: string;
  lines: string[];
  leading: React.ReactNode;
  trailing: React.ReactNode;
}) {
  const fade = 'linear-gradient(to bottom, black 78%, transparent)';
  return (
    <div className="relative h-[250px] shrink-0 overflow-hidden text-white">
      <div className="absolute inset-0" style={{ maskImage: fade, WebkitMaskImage: fade }}>
        {posterUrl ? (
          <img
            draggable={false}
            src={posterAt(posterUrl, 'w185')}
            alt=""
            className="h-full w-full scale-125 object-cover blur-2xl saturate-150"
          />
        ) : (
          <div className="h-full w-full bg-[hsl(var(--inverse-surface))]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/45 to-black/60" />
      </div>
      <div className="absolute inset-x-3 top-3 flex justify-between">
        {leading}
        {trailing}
      </div>
      <div className="absolute inset-x-5 bottom-7 flex items-end gap-4 md:inset-x-6">
        {/* The small cover, already loaded by the page behind, shows until the sharp one is in. */}
        <div
          className="h-[168px] w-[112px] shrink-0 overflow-hidden rounded-[14px] bg-black/20 bg-cover bg-center shadow-2xl"
          style={posterUrl ? { backgroundImage: `url("${posterAt(posterUrl, 'w185')}")` } : undefined}
        >
          {posterUrl && (
            <img draggable={false} src={posterAt(posterUrl, 'w342')} alt="" className="h-full w-full object-cover" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="serif line-clamp-3 text-2xl leading-tight font-semibold drop-shadow md:text-[28px]">
            {title}
          </div>
          {lines.filter(Boolean).map((l) => (
            <div key={l} className="mt-0.5 truncate text-xs text-white/85">
              {l}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Pending, In progress, Complete as one connected row; the rest under More.
function StatusButtons({ status, onStatus }: { status: MediaStatus; onStatus: (s: MediaStatus) => void }) {
  const inMore = !MAIN_STATUSES.includes(status);
  const others = EDITABLE_STATUS_OPTIONS.filter((s) => !MAIN_STATUSES.includes(s.value));
  const look = (s: MediaStatus, on: boolean) => ({
    className: cn(segment(on, true), 'h-9 px-1 text-sm max-[380px]:text-[13px]', on && 'font-semibold'),
    style: on ? { background: STATUS_SOLID[s].bg, color: STATUS_SOLID[s].fg } : undefined,
  });
  return (
    <div className={cn(segmentTrack, 'flex')} role="group" aria-label="Status">
      {MAIN_STATUSES.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={status === s}
          onClick={() => onStatus(s)}
          {...look(s, status === s)}
        >
          <span className="truncate">{statusMeta(s)?.label}</span>
        </button>
      ))}
      <Select value={inMore ? status : ''} onValueChange={(v) => v && onStatus(v as MediaStatus)}>
        <SelectTrigger
          aria-label="More statuses"
          className={cn(look(status, inMore).className, 'w-auto border-0 bg-transparent data-[size=default]:h-9')}
          style={{ borderRadius: 9, ...look(status, inMore).style }}
        >
          <span className="truncate">{inMore ? statusMeta(status)?.label : 'More'}</span>
        </SelectTrigger>
        <SelectContent>
          {others.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** The story. Always four lines tall, so nothing under it moves when it lands. */
function AboutCard({ text, loading = false }: { text: string; loading?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      disabled={loading || !text}
      aria-busy={loading}
      onClick={() => setOpen((o) => !o)}
      className="rounded-[20px] bg-[hsl(var(--surface-container-lowest))] p-4 text-left"
    >
      <span className="mb-1 flex items-baseline justify-between text-sm text-muted-foreground">
        About
        {text.length > 160 && <span className={cn('font-semibold', tt.accentText)}>{open ? 'Less' : 'More'}</span>}
      </span>
      {loading ? (
        <span className="flex h-[4lh] flex-col justify-around text-sm leading-relaxed">
          {['w-full', 'w-[94%]', 'w-[97%]', 'w-3/5'].map((w) => (
            <Skeleton key={w} className={cn('h-2.5 rounded-full', w)} />
          ))}
        </span>
      ) : (
        <span className={cn('text-reveal block min-h-[4lh] text-sm leading-relaxed', !open && 'line-clamp-4')}>
          {text || <span className="text-muted-foreground">No description yet.</span>}
        </span>
      )}
    </button>
  );
}

// The other parts of this movie's series: one you have opens it; one you
// don't opens a preview you can add from.
function SeriesShelf({
  name,
  parts,
  current,
  library,
  onOpen,
  onPreview,
}: {
  name: string;
  /** Undefined while they load: three tiles hold their place. */
  parts: CollectionPart[] | undefined;
  current: MediaEntry;
  library: MediaEntry[];
  onOpen: (item: MediaEntry) => void;
  onPreview: (part: CollectionPart) => void;
}) {
  const owned = new Map(
    (parts ?? []).map((p) => [p.external_id, library.find((m) => m.external_id === p.external_id)]),
  );
  const watched = [...owned.values()].filter((m) => m?.status === 'complete').length;
  return (
    <div className="rounded-[20px] bg-[hsl(var(--surface-container-lowest))] py-4">
      <div className="mb-2.5 flex items-baseline gap-2 px-4">
        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{name || 'In this series'}</span>
        <span className="shrink-0 text-xs text-muted-foreground">
          {parts && `${watched} of ${parts.length} watched`}
        </span>
      </div>
      <div className="no-scrollbar -my-1.5 flex gap-2.5 overflow-x-auto px-4 py-1.5">
        {!parts &&
          [0, 1, 2].map((i) => (
            <div key={i} className="w-[92px] shrink-0">
              <Skeleton className="h-[138px] rounded-[14px]" />
              <div className="mt-1.5 flex h-[2lh] flex-col justify-around text-xs leading-tight">
                <Skeleton className="h-2 rounded-full" />
                <Skeleton className="h-2 w-2/3 rounded-full" />
              </div>
              <div className="h-[1lh] text-[11px]" />
            </div>
          ))}
        {parts?.map((p) => {
          const mine = owned.get(p.external_id);
          const here = p.external_id === current.external_id;
          return (
            <button
              key={p.external_id}
              type="button"
              disabled={here}
              onClick={() => (mine ? onOpen(mine) : onPreview(p))}
              className="text-reveal w-[92px] shrink-0 text-left disabled:cursor-default"
            >
              <div
                className={cn(
                  'relative h-[138px] w-[92px] overflow-hidden rounded-[14px] bg-[hsl(var(--surface-container-high))]',
                  here &&
                    cn(
                      'ring-[3px] ring-offset-2 ring-offset-[hsl(var(--surface-container-lowest))]',
                      'ring-[var(--tt-accent)] dark:ring-[var(--tt-accent-d)]',
                    ),
                )}
              >
                {p.poster_url && (
                  <img
                    draggable={false}
                    src={p.poster_url}
                    alt=""
                    loading="lazy"
                    className={cn('h-full w-full object-cover', !mine && 'opacity-60 saturate-50')}
                  />
                )}
                {mine ? (
                  <MediaStatusBadge status={mine.status} className="absolute top-1.5 left-1.5 h-5 px-1.5 text-[10px]" />
                ) : (
                  <span className="absolute right-1.5 bottom-1.5 grid size-8 place-items-center rounded-xl bg-background text-foreground shadow">
                    <Plus className="size-4" />
                  </span>
                )}
              </div>
              <div className="mt-1.5 min-h-[calc(30px+1lh)] text-[11px] text-muted-foreground">
                <div className="line-clamp-2 text-xs leading-tight font-semibold text-foreground">{p.title}</div>
                {here
                  ? 'This one'
                  : mine
                    ? p.year
                    : p.release_state === 'upcoming'
                      ? 'Upcoming'
                      : p.year
                        ? `${p.year}, not added`
                        : 'Not added'}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// A series part not in the library: its hero and story, and Add.
function SeriesPartPreview({
  part,
  seriesName,
  onBack,
  onAdd,
}: {
  part: CollectionPart;
  seriesName: string;
  onBack: () => void;
  onAdd: (status: MediaStatus) => Promise<void>;
}) {
  const [adding, setAdding] = useState(false);
  const upcoming = part.release_state === 'upcoming' || hasFutureRelease('movie', part.release_date);
  const add = async (status: MediaStatus) => {
    setAdding(true);
    try {
      await onAdd(status);
    } catch (err) {
      toast.error(failureText(err, `Could not add ${part.title}`));
    }
    setAdding(false);
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <MediaHero
        posterUrl={part.poster_url}
        title={part.title}
        lines={[
          part.year,
          seriesName,
          upcoming && part.release_date ? `Releases ${formatReleaseDate(part.release_date)}` : '',
        ]}
        leading={<HeroButton label="Back" onClick={onBack} icon={<ArrowLeft className="size-4" />} />}
        trailing={<span />}
      />
      <div className="flex flex-col gap-3 px-4 pb-6 md:px-6">
        {part.overview && <AboutCard text={part.overview} />}
        <div className="px-1 text-sm text-muted-foreground">Add to your library as</div>
        <div className="flex gap-2.5">
          {!upcoming && (
            <Button variant="tonal" disabled={adding} onClick={() => void add('complete')} className="h-12 flex-1">
              Complete
            </Button>
          )}
          <Button disabled={adding} onClick={() => void add(upcoming ? 'upcoming' : 'pending')} className="h-12 flex-1">
            {adding ? 'Adding…' : upcoming ? 'Upcoming' : 'Pending'}
          </Button>
        </div>
      </div>
    </div>
  );
}
