import { useState } from 'react';

import { ArrowRight, Loader2, X } from '@/components/ui/icons';
import { missedAge, moveLabel, useMissedActions } from '@/components/tasks/missed';
import { TaskRing } from '@/components/tasks/TaskRing';
import { useToggleTaskStatus } from '@/queries/tasks';
import type { Task } from '@/types';

const SHOWN = 4;
const ACTION =
  'inline-flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-[hsl(var(--on-surface)/0.07)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';

function late(task: Task): string {
  const age = missedAge(task);
  return age ? `${age.n} ${age.unit}${age.n === 1 ? '' : 's'} late` : '';
}

/** Older tasks still open, as plain rows: done, open, move forward, scratch. */
export function WaitingForYou({ tasks, onOpen }: { tasks: Task[]; onOpen: (id: number) => void }) {
  const [all, setAll] = useState(false);
  const toggle = useToggleTaskStatus();
  const { move, scratch, busy, moving, scratching } = useMissedActions();
  const shown = all ? tasks : tasks.slice(0, SHOWN);

  return (
    <div>
      <ul className="divide-y divide-border">
        {shown.map((t) => (
          <li key={t.id} className="flex min-h-13 items-center gap-1 max-sm:min-h-15">
            <button
              type="button"
              onClick={() => toggle.mutate({ id: t.id, status: 'done' })}
              aria-label={`Mark ${t.title} done`}
              className="-ml-2.5 shrink-0 rounded-full p-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <TaskRing status={t.status} priority={t.priority} color={t.color} size={22} />
            </button>
            <button
              type="button"
              onClick={() => onOpen(t.id)}
              className="flex min-h-13 min-w-0 flex-1 items-center gap-3 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {/* Phones put the age under the title, so the title keeps its room. */}
              <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-3">
                <span className="truncate [font-family:var(--font-text)] text-[15px] sm:flex-1">{t.title}</span>
                <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">{late(t)}</span>
              </span>
            </button>
            <span className="-mr-2.5 flex shrink-0">
              <button
                type="button"
                onClick={() => move(t)}
                disabled={busy}
                title={moveLabel(t)}
                aria-label={moveLabel(t)}
                className={ACTION}
              >
                {moving(t.id) ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
              </button>
              <button
                type="button"
                onClick={() => scratch(t.id)}
                disabled={busy}
                title="Scratch (abandon) this task"
                aria-label="Scratch this task"
                className={ACTION}
              >
                {scratching(t.id) ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}
              </button>
            </span>
          </li>
        ))}
      </ul>
      {tasks.length > SHOWN && (
        <button
          type="button"
          onClick={() => setAll(!all)}
          aria-expanded={all}
          className="min-h-10 text-[13px] font-medium text-muted-foreground hover:text-foreground"
        >
          {all ? 'Show fewer' : `Show all ${tasks.length}`}
        </button>
      )}
    </div>
  );
}
