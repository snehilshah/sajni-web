import { useRef } from 'react';

import { useEdgeFade } from '@/hooks/use-edge-fade';
import { softPick } from '@/components/ui/filter-tabs';
import { HuePill } from '@/components/ui/hue-pill';
import {
  ListChecks,
  Sun,
  Star,
  CalendarDays,
  CalendarRange,
  Calendar,
  AlarmClock,
  Ban,
  CalendarClock,
  Inbox,
  type LucideIcon,
} from '@/components/ui/icons';

import type { TaskList, SmartList } from '@/types';
import { cn } from '@/lib/utils';
import { SMART_LISTS, SMART_LIST_HUES, type Selection } from './helpers';
import ListPicker from './ListPicker';

interface Props {
  lists: TaskList[];
  selection: Selection;
  onSelect: (sel: Selection) => void;
  onCreate: (name: string) => Promise<void>;
  onRename?: (id: number, name: string) => Promise<void>;
  onDelete?: (id: number) => Promise<void>;
  /** Live counts for smart pills (only Missed renders one today). */
  smartCounts?: Partial<Record<SmartList, number>>;
}

const SMART_ICONS: Record<SmartList, LucideIcon> = {
  all: ListChecks,
  my_day: Sun,
  important: Star,
  planned: CalendarDays,
  week: CalendarRange,
  month: Calendar,
  scheduled: AlarmClock,
  blocked: Ban,
  missed: CalendarClock,
  inbox: Inbox,
};

// PillScroller — the list picker chip pinned on the leading edge (Inbox and
// every user list, searchable, never scrolled out of reach), then the smart lists as a
// horizontal swipeable row that hides its scrollbar and forwards vertical
// wheel scroll to horizontal so trackpad/mouse users can still pan.
export default function PillScroller({ lists, selection, onSelect, onCreate, onRename, onDelete, smartCounts }: Props) {
  const row = useRef<HTMLDivElement>(null);
  const fade = useEdgeFade(row);
  return (
    <div className="flex min-w-0 items-center gap-2">
      <ListPicker
        lists={lists}
        selectedId={selection.kind === 'list' ? selection.id : null}
        inboxSelected={selection.kind === 'smart' && selection.smart === 'inbox'}
        onSelect={(id) => onSelect({ kind: 'list', id })}
        onSelectInbox={() => onSelect({ kind: 'smart', smart: 'inbox' })}
        onCreate={onCreate}
        onRename={onRename}
        onDelete={onDelete}
      />
      <div
        ref={row}
        style={fade}
        className="flex min-w-0 flex-1 [scrollbar-width:none] items-center gap-0.5 overflow-x-auto overflow-y-hidden py-1 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        onWheel={(e) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            (e.currentTarget as HTMLElement).scrollLeft += e.deltaY;
          }
        }}
      >
        {SMART_LISTS.map((s) => {
          const active = selection.kind === 'smart' && selection.smart === s.smart;
          const count = smartCounts?.[s.smart] ?? 0;
          const Icon = SMART_ICONS[s.smart];
          const hue =
            SMART_LIST_HUES[s.smart] ?? (s.smart === 'missed' ? 'hsl(var(--destructive))' : 'hsl(var(--primary))');
          return (
            <HuePill
              key={s.smart}
              icon={Icon}
              hue={hue}
              selected={active}
              count={count}
              title={s.description}
              onClick={() => onSelect({ kind: 'smart', smart: s.smart })}
              className={cn('rounded-[11px] border-transparent bg-transparent pr-3 pl-2.5', softPick(active))}
            >
              {s.label}
            </HuePill>
          );
        })}
      </div>
    </div>
  );
}
