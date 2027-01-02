import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { FilterTabs, type FilterTab } from '@/components/ui/filter-tabs';
import { Search, X } from '@/components/ui/icons';
import { Input } from '@/components/ui/input';
import { ViewMenu, type ViewLayout } from '@/components/ui/view-menu';
import { cn } from '@/lib/utils';

/** One quiet line above the library: which statuses to show, search, and View
 *  (the layout and the order). */
export function LibraryToolbar<F extends string, S extends string, V extends string>({
  filters,
  total,
  chosen,
  onToggle,
  onClearFilters,
  query,
  onQuery,
  sorts,
  sort,
  onSort,
  views,
  view,
  onView,
}: {
  filters: FilterTab<F>[];
  total: number;
  chosen: ReadonlySet<F>;
  onToggle: (value: F) => void;
  onClearFilters: () => void;
  query: string;
  onQuery: (value: string) => void;
  sorts: { value: S; label: string }[];
  sort: S;
  onSort: (value: S) => void;
  views: ViewLayout<V>[];
  view: V;
  onView: (value: V) => void;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const searching = searchOpen || !!query;
  const closeSearch = () => {
    onQuery('');
    setSearchOpen(false);
  };
  return (
    <section aria-label="Library controls" className="flex h-11 min-w-0 items-center gap-1">
      <FilterTabs
        aria-label="Status"
        filters={filters}
        total={total}
        chosen={chosen}
        onToggle={onToggle}
        onClear={onClearFilters}
        // Phones: the open search takes the whole line.
        className={cn('flex-1', searching && 'max-md:hidden')}
      />

      {searching ? (
        <div className="relative w-full shrink-0 max-md:min-w-0 max-md:flex-1 md:w-60">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            // Opened by the button just pressed.
            autoFocus
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') closeSearch();
            }}
            onBlur={() => {
              if (!query) setSearchOpen(false);
            }}
            aria-label="Search the library"
            placeholder="Title, genre, platform"
            className="h-10 w-full rounded-full pr-10 pl-10"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={closeSearch}
            aria-label="Close search"
            className="absolute top-1/2 right-1.5 size-8 -translate-y-1/2 text-muted-foreground"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setSearchOpen(true)}
          aria-label="Search the library"
          className="size-9 shrink-0 rounded-[11px] text-muted-foreground hover:text-foreground"
        >
          <Search className="size-4" />
        </Button>
      )}

      <ViewMenu
        layouts={views}
        layout={view}
        onLayout={onView}
        choices={[{ label: 'Sort by', value: sort, options: sorts, onChange: (v) => onSort(v as S) }]}
      />
    </section>
  );
}
