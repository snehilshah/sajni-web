import { DateBadge } from '@/components/ui/state-chip';
import { TaskRing } from '@/components/tasks/TaskRing';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { differenceInCalendarDays, format, formatDistanceToNow, isPast, isToday, parseISO } from 'date-fns';
import { inkOn } from '@/lib/ink';
import { ArrowUp, ArrowRight, Clock, Quote, Bell, CornerDownRight } from '@/components/ui/icons';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { journal as journalApi } from '@/api';
import type { JournalEntry as JournalFull } from '@/types';
import { useMissedTasks, useTasks, useToggleTaskStatus, useCreateTask } from '@/queries/tasks';
import { useHabits, useHabitRecentLogs, useToggleHabitPeriod } from '@/queries/habits';
import { useDayPlans } from '@/queries/plans';
import { PlanCard } from '@/components/plans/PlansPanel';
import { formatClock } from '@/components/plans/PlansManager';
import { dateKey, habitPeriodForDate } from '@/lib/habit-periods';
import { useMemos, useCreateMemo } from '@/queries/memos';
import { useJournalList, useSaveJournal } from '@/queries/journal';
import { M3CookieLoader } from '@/components/ui/shapes';
import { Composer } from '@/components/ui/composer';
import { Button } from '@/components/ui/button';
import { useTaskDetail } from '@/components/tasks/TaskDetailProvider';
import { Greeting } from '@/components/today/Greeting';
import { WaitingForYou } from '@/components/today/WaitingForYou';
import { useToday } from '@/hooks/use-today';
import { useQueryClient } from '@tanstack/react-query';
import { qk } from '@/queries/keys';

interface Memo {
  id: number;
  content: string;
  pinned: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}
interface JournalMeta {
  id: number;
  date: string;
  tags?: string[];
  updated_at: string;
}
interface HabitDayStatus {
  id: number;
  name: string;
  color: string;
  frequency: 'daily' | 'weekly' | 'fortnightly' | 'monthly';
  logged: boolean;
}

type CaptureKind = 'memo' | 'task' | 'journal';

// Today is the contextual home. It surfaces what's on deck, what you've
// been thinking, today's habits, and a journal prompt — instead of
// dropping into a search-driven feed.
/** The day's journal with `text` appended, or just `text` when the day has none yet. */
async function appendedJournal(date: string, text: string): Promise<string> {
  const existing = await journalApi.get(date).catch((): JournalFull | null => null);
  return existing?.content ? `${existing.content}\n\n${text}` : text;
}

export default function TodayPage() {
  const navigate = useNavigate();
  const { openTask } = useTaskDetail();

  const [hour, setHour] = useState(() => new Date().getHours());
  const [capture, setCapture] = useState('');
  const [captureKind, setCaptureKind] = useState<CaptureKind>('memo');
  const [saving, setSaving] = useState(false);

  // Turns over at midnight or on return to the tab. Lists that mean "today"
  // without a date in their key (My Day, habit periods) refetch with it.
  const today = useToday();
  const queryClient = useQueryClient();
  const shownDay = useRef(today);
  useEffect(() => {
    if (shownDay.current === today) return;
    shownDay.current = today;
    queryClient.invalidateQueries({ queryKey: qk.tasks.all });
    queryClient.invalidateQueries({ queryKey: qk.habits.all });
  }, [today, queryClient]);

  // Tick the hour so the greeting stays fresh.
  useEffect(() => {
    const t = setInterval(() => setHour(new Date().getHours()), 60_000);
    return () => clearInterval(t);
  }, []);

  // Cached reads — refetch automatically when their roots are invalidated
  // (post-mutation here, or via the AI InvalidateBridge).
  const { data: dueToday = [], isPending: duePending } = useTasks({ smart: 'my_day' });
  const { data: missed = [], isPending: missedPending } = useMissedTasks();
  const { data: todayPlans = [] } = useDayPlans(today);
  const { data: habitsList = [], isPending: habitsPending } = useHabits();
  const { data: recentLogsMap = {} } = useHabitRecentLogs(14);
  const { data: memosData = [] } = useMemos();
  const { data: journalData = [] } = useJournalList();

  const recentMemos = (memosData as Memo[]).slice(0, 3);
  const recentJournal = (journalData as JournalMeta[]).slice(0, 4);

  // /habits carries completion for each habit's current cadence period.
  const habitStatus: HabitDayStatus[] = habitsList.map((h) => ({
    id: h.id,
    name: h.name,
    color: h.color,
    frequency: h.frequency,
    logged: h.logged_current_period ?? h.logged_today,
  }));

  const toggleTask = useToggleTaskStatus();
  const toggleHabit = useToggleHabitPeriod();
  const createMemo = useCreateMemo();
  const createTask = useCreateTask();
  const saveJournal = useSaveJournal();

  // Derive the per-habit completion for the current calendar week (Mon..Sun),
  // so today sits in its real weekday slot rather than always at the end.
  // The React Compiler memoises this; a manual useMemo can't keep its deps.
  const habitWeek = (() => {
    const week: Record<number, boolean[]> = {};
    if (habitsList.length === 0) return week;
    const todayDate = parseISO(today);
    const monday = new Date(todayDate);
    monday.setDate(monday.getDate() - ((todayDate.getDay() + 6) % 7));
    const dayKeys: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      dayKeys.push(format(d, 'yyyy-MM-dd'));
    }
    for (const h of habitsList) {
      const set = new Set(recentLogsMap[String(h.id)] ?? []);
      week[h.id] = dayKeys.map((k) => set.has(k));
    }
    return week;
  })();

  const habitsLeft = habitStatus.filter((h) => !h.logged).length;
  const totalHabitsToday = habitStatus.length;
  // A plan's tasks show under the plan, not again in On deck.
  const planIds = new Set(todayPlans.map((p) => p.id));
  const dueOpen = dueToday.filter(
    (t) => t.status !== 'done' && t.status !== 'scratched' && !(t.plan_id != null && planIds.has(t.plan_id)),
  );

  // Server order (last updated first) — the same order as every task view.
  const dueOpenSorted = dueOpen;

  // The task lists come in together, so nothing below them jumps.
  const tasksReady = !duePending && !missedPending;

  // The "echo" — a memo from 3+ days ago we surface.
  const echo = useMemo(() => {
    if (recentMemos.length === 0) return null;
    const cutoff = parseISO(today).getTime() - 3 * 24 * 60 * 60 * 1000;
    return [...recentMemos].reverse().find((m) => new Date(m.created_at).getTime() < cutoff) || null;
  }, [recentMemos, today]);

  // Journal prompt: picks the thread up from the last entry, by its real date.
  const lastEntry = recentJournal.find((j) => j.date < today);
  const wroteYesterday = !!lastEntry && differenceInCalendarDays(parseISO(today), parseISO(lastEntry.date)) === 1;
  const journalPrompt = !lastEntry
    ? "What's one thing you noticed today that you want to remember in a year?"
    : wroteYesterday
      ? "What's one paragraph you can put down now to keep the thread going?"
      : `You last wrote on ${format(parseISO(lastEntry.date), 'MMMM d')}. What's one thing since then you'd want to remember?`;

  const handleCapture = async () => {
    const text = capture.trim();
    if (!text || saving) return;
    setSaving(true);
    try {
      if (captureKind === 'memo') {
        await createMemo.mutateAsync({ content: text });
      } else if (captureKind === 'task') {
        await createTask.mutateAsync({ title: text, due_date: today });
      } else if (captureKind === 'journal') {
        await saveJournal.mutateAsync({ date: today, content: await appendedJournal(today, text) });
      }
      setCapture('');
    } catch (err) {
      setSaving(false);
      throw err;
    }
    setSaving(false);
  };

  const onCaptureKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      void handleCapture();
    }
  };

  const dateLabel = format(parseISO(today), 'EEEE, MMMM d');

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="stable-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain pt-[env(safe-area-inset-top,0px)]">
        <div className="page-fade-in mx-auto w-full max-w-6xl px-5 pt-6 pb-28 md:px-14 md:pt-12 md:pb-24">
          <Greeting
            hour={hour}
            date={dateLabel}
            day={
              tasksReady && !habitsPending ? { due: dueOpen.length, missed: missed.length, habits: habitsLeft } : null
            }
          />

          {/* Capture: the kit composer (as on Memos): a pill at rest, a card
              with Memo / Task / Journal and send once focused. */}
          <Composer
            className="mt-8"
            value={capture}
            onChange={setCapture}
            onKeyDown={onCaptureKey}
            placeholder="A thought, a task, a #tag…"
            title="⌘ + Enter to save"
            tools={
              <div className="flex gap-1.5">
                <CaptureChip kind="memo" current={captureKind} onPick={setCaptureKind} label="Memo" />
                <CaptureChip kind="task" current={captureKind} onPick={setCaptureKind} label="Task" />
                <CaptureChip kind="journal" current={captureKind} onPick={setCaptureKind} label="Journal" />
              </div>
            }
            send={
              <Button
                onClick={handleCapture}
                disabled={!capture.trim() || saving}
                size="icon-sm"
                title="Save (⌘ + Enter)"
                aria-label={`Save as ${captureKind}`}
              >
                {saving ? (
                  <M3CookieLoader size="sm" tone="primary" className="!text-primary-foreground" />
                ) : (
                  <ArrowUp className="size-4" />
                )}
              </Button>
            }
          />

          {/* Two columns of plain lists: a heading, rows, hairlines. No boxes. */}
          <div className="mt-12 grid grid-cols-1 gap-x-16 gap-y-10 lg:grid-cols-[1.35fr_1fr]">
            <div className="flex min-w-0 flex-col gap-10">
              {/* Today's plans ("Office start · 9:00 AM"), each with what's
							    planned and the ways to add to it. Hidden with none today. */}
              {todayPlans.length > 0 && (
                <Section
                  title={todayPlans.length === 1 ? todayPlans[0].name : 'Plans'}
                  hint={todayPlans.length === 1 ? formatClock(todayPlans[0].start_time) : `${todayPlans.length} today`}
                  action={
                    <Link
                      to={`/journal?date=${today}`}
                      className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground"
                    >
                      Journal <ArrowRight className="size-3" />
                    </Link>
                  }
                >
                  <div className="flex flex-col gap-3">
                    {todayPlans.map((p) => (
                      <PlanCard key={p.id} plan={p} showName={todayPlans.length > 1} />
                    ))}
                  </div>
                </Section>
              )}

              {/* On deck: only when something is; the greeting says when nothing is. */}
              {tasksReady && dueOpen.length > 0 && (
                <Section
                  title="On deck"
                  hint={`${dueOpen.length} due today`}
                  action={
                    <Link
                      to="/tasks"
                      className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground"
                    >
                      Open Tasks <ArrowRight className="size-3" />
                    </Link>
                  }
                >
                  <div className="divide-y divide-border">
                    {dueOpenSorted.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => openTask(t.id)}
                        role="button"
                        tabIndex={0}
                        className="flex w-full cursor-pointer items-center gap-3.5 py-3 text-left"
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleTask.mutate({ id: t.id, status: 'done' });
                          }}
                          aria-label="Mark done"
                          className="-m-2.5 shrink-0 rounded-full p-2.5"
                        >
                          {/* The ring, as on the task row: status by shape, priority by colour. */}
                          <TaskRing status={t.status} priority={t.priority} color={t.color} size={22} />
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="truncate [font-family:var(--font-text)] text-[15px] text-foreground">
                            {t.title}
                          </div>
                          <div className="mt-1 flex gap-2 text-xs text-muted-foreground">
                            {t.parent_task_id != null && (
                              <span
                                className="inline-flex max-w-[12rem] min-w-0 items-center gap-1"
                                title={`Subtask of ${t.parent_task_title || 'another task'}`}
                              >
                                <CornerDownRight className="size-3 shrink-0" aria-hidden />
                                <span className="truncate">{t.parent_task_title || 'Subtask'}</span>
                              </span>
                            )}
                            {t.scheduled_at ? (
                              <span
                                className={`mono inline-flex items-center gap-1 rounded-full py-0.5 pr-2 pl-1.5 leading-none ${
                                  t.remind
                                    ? 'bg-[hsl(var(--primary-container))] text-[hsl(var(--on-primary-container))]'
                                    : 'bg-[hsl(var(--tertiary-container))] text-[hsl(var(--on-tertiary-container))]'
                                }`}
                                title={t.remind ? 'Reminder set' : 'Scheduled'}
                              >
                                {t.remind ? <Bell className="size-2.5 fill-current" /> : <Clock className="size-2.5" />}
                                {format(parseISO(t.scheduled_at), 'h:mm a')}
                              </span>
                            ) : t.due_date ? (
                              <DateBadge
                                tone={
                                  isToday(parseISO(t.due_date))
                                    ? 'accent'
                                    : isPast(parseISO(t.due_date))
                                      ? 'alert'
                                      : 'neutral'
                                }
                              >
                                {isToday(parseISO(t.due_date)) ? 'Today' : format(parseISO(t.due_date), 'MMM d')}
                              </DateBadge>
                            ) : null}
                            {t.tags?.slice(0, 3).map((tag) => (
                              <span key={tag} className="text-primary/80">
                                #{tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Section>
              )}

              {tasksReady && missed.length > 0 && (
                <Section title="Waiting for you" hint={`${missed.length} ${missed.length === 1 ? 'task' : 'tasks'}`}>
                  <WaitingForYou tasks={missed} onOpen={openTask} />
                </Section>
              )}

              {/* Recent thinking */}
              <Section
                title="Recent thinking"
                action={
                  <Link
                    to="/memos"
                    className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground"
                  >
                    All memos <ArrowRight className="size-3" />
                  </Link>
                }
              >
                <div className="divide-y divide-border">
                  {recentMemos.length === 0 ? (
                    <div className="py-3 text-sm text-muted-foreground">Nothing captured yet. Try the box above.</div>
                  ) : (
                    recentMemos.map((m) => (
                      <div key={m.id} className="py-3.5">
                        <div className="prose-sajni line-clamp-3 text-[15px] leading-[1.55] [&_p]:my-0!">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[13px]">
                          <span className="mono text-muted-foreground">
                            {formatDistanceToNow(parseISO(m.created_at), {
                              addSuffix: true,
                            })}
                          </span>
                          {m.tags?.map((t) => (
                            <span key={t} className="chip chip-sage">
                              #{t}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Section>

              {/* Echo from earlier */}
              {echo && (
                <Section title="Echo from Earlier" hint="surfaced from a few days ago">
                  <div className="pt-2">
                    <Quote className="mb-2.5 size-4 text-secondary" />
                    <p className="serif mb-3 text-[17px] leading-[1.55] text-foreground/85">
                      {echo.content
                        .replace(/\*\*/g, '')
                        .replace(/\[\[|\]\]/g, '')
                        .slice(0, 220)}
                    </p>
                    <div className="mono label-kicker text-xs text-muted-foreground">
                      YOU, {formatDistanceToNow(parseISO(echo.created_at), { addSuffix: true })}
                    </div>
                  </div>
                </Section>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-10">
              {/* Current habit periods */}
              <Section
                title="Habits"
                hint={totalHabitsToday > 0 ? (habitsLeft > 0 ? `${habitsLeft} left` : 'All done') : undefined}
              >
                <div className="divide-y divide-border">
                  {habitStatus.length === 0 ? (
                    <div className="py-3 text-sm text-muted-foreground">No habits yet.</div>
                  ) : (
                    habitStatus.map((h) => {
                      const week = habitWeek[h.id] || [];
                      const todayIdx = (new Date().getDay() + 6) % 7; // Mon=0 … Sun=6
                      const habit = habitsList.find((x) => x.id === h.id);
                      return (
                        <div key={h.id} className="flex min-h-14 items-center gap-3">
                          <button
                            onClick={() => {
                              if (!habit) return;
                              const period = habitPeriodForDate(new Date(), habit.frequency);
                              toggleHabit.mutate({
                                id: h.id,
                                periodStart: period.key,
                                periodEnd: dateKey(period.end),
                                isCurrent: true,
                              });
                            }}
                            className="-ml-[7px] flex size-11 shrink-0 items-center justify-center rounded-[16px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            title={h.logged ? 'Unmark' : 'Mark done'}
                            aria-label={`${h.logged ? 'Unmark' : 'Mark'} ${h.name}`}
                          >
                            <span
                              className="flex size-[30px] items-center justify-center rounded-[10px] border-2 transition-colors"
                              // Ink chosen for contrast, as on the habit's name pill.
                              style={{
                                borderColor: h.color,
                                background: h.logged ? h.color : 'transparent',
                                color: inkOn(h.color),
                              }}
                            >
                              {h.logged && (
                                <svg
                                  viewBox="0 0 12 12"
                                  className="size-3.5"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                >
                                  <path d="M2 6.5L5 9L10 3" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              )}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/habits?focus=${h.id}`)}
                            className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span className="min-w-0 flex-1 truncate [font-family:var(--font-text)] text-[15px]">
                              {h.name}
                            </span>
                            {habit?.frequency === 'daily' ? (
                              // This week, Monday first; today is outlined.
                              <span className="flex shrink-0 gap-[5px]">
                                {Array.from({ length: 7 }, (_, idx) => (
                                  <span
                                    key={idx}
                                    className="size-[13px] rounded-[4px]"
                                    style={{
                                      background: week[idx]
                                        ? h.color
                                        : `hsl(var(--on-surface) / ${idx > todayIdx ? 0.06 : 0.14})`,
                                      boxShadow:
                                        idx === todayIdx
                                          ? `0 0 0 2px hsl(var(--surface)), 0 0 0 3.5px ${h.color}`
                                          : undefined,
                                    }}
                                  />
                                ))}
                              </span>
                            ) : habit ? (
                              <span className="shrink-0 text-[13px] text-muted-foreground">
                                {habitPeriodForDate(new Date(), habit.frequency).label}{' '}
                                {habit.frequency === 'fortnightly' ? 'two-week period' : habit.frequency}
                              </span>
                            ) : null}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </Section>

              {/* Journal prompt */}
              <Section title="Today's Prompt">
                <div className="pt-2">
                  {wroteYesterday && (
                    <div className="mb-2 text-[13px] text-muted-foreground">Continued from yesterday</div>
                  )}
                  <p className="serif mb-3.5 text-[18px] leading-[1.45] text-foreground">{journalPrompt}</p>
                  <Button variant="tonal" className="w-full" onClick={() => navigate('/journal')}>
                    Write today's entry
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              </Section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-1.5 flex items-baseline gap-4">
        <h2 className="serif min-w-0 flex-1 text-[19px] leading-tight font-semibold tracking-[-0.01em]">{title}</h2>
        {hint && <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">{hint}</span>}
        {action}
      </div>
      {children}
    </section>
  );
}

function CaptureChip({
  kind,
  current,
  onPick,
  label,
}: {
  kind: CaptureKind;
  current: CaptureKind;
  onPick: (k: CaptureKind) => void;
  label: string;
}) {
  const active = current === kind;
  return (
    // Selection = secondary-container; label only (the icon repeated it).
    <button
      onClick={() => onPick(kind)}
      aria-pressed={active}
      className={`chip transition-colors ${active ? 'chip-selected' : ''}`}
    >
      {label}
    </button>
  );
}
