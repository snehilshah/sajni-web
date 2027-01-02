import { differenceInCalendarDays, differenceInCalendarMonths, parseISO } from 'date-fns';

import { useToday } from '@/hooks/use-today';
import { useRescheduleTask, useScratchTask, useUpdateTask } from '@/queries/tasks';
import type { Task } from '@/types';
import { monthFirstKey, weekMondayKey } from './helpers';

/** How long ago a missed task's day, week or month was. */
export function missedAge(task: Task): { n: number; unit: 'day' | 'week' | 'month' } | null {
  const now = new Date();
  if (task.due_date) return { n: Math.max(1, differenceInCalendarDays(now, parseISO(task.due_date))), unit: 'day' };
  if (task.month_of) return { n: Math.max(1, differenceInCalendarMonths(now, parseISO(task.month_of))), unit: 'month' };
  if (task.week_of)
    return { n: Math.max(1, Math.floor(differenceInCalendarDays(now, parseISO(task.week_of)) / 7)), unit: 'week' };
  return null;
}

/** What moving a missed task forward does: it keeps its scope. */
export function moveLabel(task: Task): string {
  if (task.month_of && !task.due_date) return 'Move to this month';
  if (task.week_of && !task.due_date) return 'Move to this week';
  return 'Move to today';
}

/** Move forward and scratch, for the missed banner (Tasks) and Today. */
export function useMissedActions() {
  const today = useToday();
  const reschedule = useRescheduleTask();
  const updateTask = useUpdateTask();
  const scratch = useScratchTask();

  const move = (task: Task) => {
    const clear = { clear_due: true, clear_scheduled: true, remind: false };
    if (task.month_of && !task.due_date) {
      updateTask.mutate({ id: task.id, data: { ...clear, month_of: monthFirstKey(), clear_week: true } });
    } else if (task.week_of && !task.due_date) {
      updateTask.mutate({ id: task.id, data: { ...clear, week_of: weekMondayKey(), clear_month: true } });
    } else {
      reschedule.mutate({ id: task.id, date: today });
    }
  };

  return {
    move,
    scratch: (id: number) => scratch.mutate(id),
    // Any change in flight locks the controls, so a row can't be acted on twice.
    busy: reschedule.isPending || updateTask.isPending || scratch.isPending,
    moving: (id: number) =>
      (reschedule.isPending && reschedule.variables?.id === id) ||
      (updateTask.isPending && updateTask.variables?.id === id),
    scratching: (id: number) => scratch.isPending && scratch.variables === id,
  };
}
