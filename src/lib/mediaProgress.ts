import { format, parseISO } from 'date-fns';

import type { MediaEntry, MediaStatus } from '@/types';

/** A show's episode count (seasons summed when known); a book's pages. */
export function totalEpisodes(item: MediaEntry): number {
  return item.season_episodes?.length ? item.season_episodes.reduce((a, b) => a + b, 0) : item.episodes_total;
}

/** The season (1-based) holding episode number `episode` (1-based). */
function seasonOfEpisode(seasons: number[], episode: number): number {
  let seen = 0;
  for (let i = 0; i < seasons.length; i++) {
    seen += seasons[i];
    if (episode <= seen) return i + 1;
  }
  return Math.max(1, seasons.length);
}

/** How far in, the one way every view says it: "76 of 121 episodes", and
 *  "121 episodes" once all are watched (pages for a book). Null for a movie,
 *  or when the total isn't known. */
export function progressLabel(item: MediaEntry): string | null {
  const total = totalEpisodes(item);
  if (item.type === 'movie' || total <= 0) return null;
  const unit = `${item.type === 'book' ? 'page' : 'episode'}${total === 1 ? '' : 's'}`;
  return item.episodes_watched >= total ? `${total} ${unit}` : `${item.episodes_watched} of ${total} ${unit}`;
}

/** "S5 E13", or "Episode 89" when the seasons aren't known; null when there is none. */
export function nextEpisode(item: MediaEntry): string | null {
  const total = totalEpisodes(item);
  if (item.type !== 'show' || total <= 0 || item.episodes_watched >= total) return null;
  const next = item.episodes_watched + 1;
  if (!item.season_episodes?.length) return `Episode ${next}`;
  const season = seasonOfEpisode(item.season_episodes, next);
  const before = item.season_episodes.slice(0, season - 1).reduce((a, b) => a + b, 0);
  return `S${season} E${next - before}`;
}

/** The +1 step: episodes watched after it, its season, and whether that finishes the show. */
export function nextEpisodeStep(item: MediaEntry): { watched: number; season: number; complete: boolean } | null {
  const total = totalEpisodes(item);
  if (item.type !== 'show' || total <= 0 || item.episodes_watched >= total) return null;
  const next = item.episodes_watched + 1;
  const season = item.season_episodes?.length ? seasonOfEpisode(item.season_episodes, next) : item.seasons_watched;
  return { watched: next, season, complete: next >= total };
}

/** A series in one line: "1 of 2 watched". */
export function seriesProgress(members: { status: MediaStatus }[]): string {
  return `${members.filter((m) => m.status === 'complete').length} of ${members.length} watched`;
}

/** A TMDB poster at the size it's shown (w185, w342, w780); other images as they are. */
export function posterAt(url: string, size: 'w185' | 'w342' | 'w780'): string {
  return url.replace(/(image\.tmdb\.org\/t\/p\/)[^/]+\//, `$1${size}/`);
}

/** "Mar 12, 2027"; '' without a date. */
export function formatReleaseDate(value?: string | null): string {
  const day = value?.slice(0, 10);
  if (!day) return '';
  try {
    return format(parseISO(day), 'MMM d, yyyy');
  } catch {
    return day;
  }
}

/** Where you stand with a title: its release date while it's upcoming, then
 *  how far in. Null when there's nothing to say. */
export function standingLine(item: MediaEntry): string | null {
  return item.status === 'upcoming' && item.release_date
    ? `Releases ${formatReleaseDate(item.release_date)}`
    : progressLabel(item);
}

/** "2014, Romance, Drama". */
export function mediaMeta(item: MediaEntry): string {
  const genres = item.genre
    .split(',')
    .map((g) => g.trim())
    .filter(Boolean)
    .slice(0, 2);
  return [item.year, ...genres].filter(Boolean).join(', ');
}
