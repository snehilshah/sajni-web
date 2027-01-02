import { authFetch, requestJSON, API_BASE } from './auth/client';
import type {
  Analytics,
  Bookmark,
  Habit,
  HabitPatch,
  HabitStatus,
  JournalEntry,
  Json,
  MediaEntry,
  MediaPatch,
  MediaSearchResult,
  Memo,
  Note,
  NoteFolder,
  Reminder,
  ReminderHistoryItem,
  ReminderInput,
  ReminderRecurrence,
  PlannerResponse,
  DayPlan,
  Plan,
  PlanCandidateGroup,
  PlanInput,
  SmartList,
  TagEntities,
  Task,
  TaskArchivePage,
  TaskList,
  TaskPatch,
  TaskStep,
  TrackedEvent,
  TrackedEventDayEntry,
  TrackedEventEntry,
  TrackedEventPatch,
  TrackedEventTrends,
  TrackedEventVariable,
} from './types';

const request = requestJSON;

// --- Memos ---
export const memos = {
  list: (params?: { search?: string; pinned?: boolean; tag?: string }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.pinned) q.set('pinned', 'true');
    if (params?.tag) q.set('tag', params.tag);
    const qs = q.toString();
    return request<Memo[]>(`/memos${qs ? '?' + qs : ''}`);
  },
  create: (content: string, pinned = false) =>
    request<{ id: number }>('/memos', { method: 'POST', body: JSON.stringify({ content, pinned }) }),
  update: (id: number, data: { content?: string; pinned?: boolean }) =>
    request('/memos/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => request('/memos/' + id, { method: 'DELETE' }),
};

// --- Thinking (typed thought-cards inside a project) ---
export interface ThinkingProject {
  id: number;
  title: string;
  description: string;
  thesis: string;
  gap_questions: string[];
  synthesized_at: string;
  card_count: number;
  created_at: string;
  updated_at: string;
  context_updated_at: string;
  needs_synthesis: boolean;
}

export type ThinkingKind =
  | 'note'
  | 'entity'
  | 'question'
  | 'idea'
  | 'reflection'
  | 'claim'
  | 'fact'
  | 'hypothesis'
  | 'evidence'
  | 'contradiction'
  | 'decision'
  | 'todo';

export type ThinkingRelation =
  | 'supports'
  | 'contradicts'
  | 'extends'
  | 'depends_on'
  | 'refines'
  | 'fixes'
  | 'refs'
  | 'points'
  | 'questions'
  | 'exemplifies'
  | 'generalizes'
  | 'related';

export interface ThinkingConnection {
  card_id: number;
  relation: ThinkingRelation;
}

export interface ThinkingEnrichment {
  summary?: string;
  implications?: string[];
  questions_raised?: string[];
  connections?: ThinkingConnection[];
  confidence?: number;
}

export interface ThinkingCard {
  id: number;
  project_id: number;
  kind: ThinkingKind;
  content: string;
  ai_enrichment: ThinkingEnrichment;
  enriched_at: string;
  created_at: string;
  updated_at: string;
  status: 'open' | 'closed';
  closed_at: string;
  thread_count: number;
}

export interface ThinkingCardEvent {
  id: number;
  card_id: number;
  kind: 'comment' | 'closed' | 'reopened';
  body: string;
  created_at: string;
}

export const thinking = {
  listProjects: () => request<ThinkingProject[]>('/thinking/projects'),
  createProject: (data: { title: string; description?: string }) =>
    request<{ id: number }>('/thinking/projects', { method: 'POST', body: JSON.stringify(data) }),
  getProject: (id: number) => request<{ project: ThinkingProject; cards: ThinkingCard[] }>('/thinking/projects/' + id),
  updateProject: (id: number, data: { title?: string; description?: string }) =>
    request('/thinking/projects/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProject: (id: number) => request('/thinking/projects/' + id, { method: 'DELETE' }),
  synthesize: (id: number) =>
    request<{ thesis: string; gap_questions: string[] }>('/thinking/projects/' + id + '/synthesize', {
      method: 'POST',
    }),
  addCard: (projectId: number, data: { kind: ThinkingKind; content: string }) =>
    request<{ id: number }>('/thinking/projects/' + projectId + '/cards', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateCard: (id: number, data: { kind?: ThinkingKind; content?: string }) =>
    request('/thinking/cards/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCard: (id: number) => request('/thinking/cards/' + id, { method: 'DELETE' }),
  enrichCard: (id: number) => request('/thinking/cards/' + id + '/enrich', { method: 'POST' }),
  saveEnrichment: (id: number, enrichment: ThinkingEnrichment) =>
    request('/thinking/cards/' + id + '/enrichment', { method: 'PUT', body: JSON.stringify(enrichment) }),
  cardEvents: (id: number) => request<ThinkingCardEvent[]>('/thinking/cards/' + id + '/events'),
  commentOnCard: (id: number, comment: string) =>
    request('/thinking/cards/' + id + '/events', { method: 'POST', body: JSON.stringify({ comment }) }),
  updateCardComment: (cardId: number, eventId: number, comment: string) =>
    request('/thinking/cards/' + cardId + '/events/' + eventId, { method: 'PUT', body: JSON.stringify({ comment }) }),
  deleteCardComment: (cardId: number, eventId: number) =>
    request('/thinking/cards/' + cardId + '/events/' + eventId, { method: 'DELETE' }),
  setCardState: (id: number, closed: boolean, comment = '') =>
    request('/thinking/cards/' + id + '/state', { method: 'PUT', body: JSON.stringify({ closed, comment }) }),
  classify: (content: string) =>
    request<{ kind: ThinkingKind }>('/thinking/classify', { method: 'POST', body: JSON.stringify({ content }) }),
};

export const tasks = {
  list: (params?: {
    status?: string;
    due_date?: string;
    week_of?: string;
    month_of?: string;
    /** Tasks done on that day (Journal). */
    done_date?: string;
    list?: number | 'none';
    parent?: number | 'null';
    smart?: SmartList;
    /** Tasks screen: Done holds the last 7 days in every view (open-only
     *  ones too); older done tasks are in the Archive (tasks.archive). */
    done?: 'recent';
  }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.due_date) q.set('due_date', params.due_date);
    if (params?.week_of) q.set('week_of', params.week_of);
    if (params?.month_of) q.set('month_of', params.month_of);
    if (params?.done_date) q.set('done_date', params.done_date);
    if (params?.list !== undefined) q.set('list', String(params.list));
    if (params?.parent !== undefined) q.set('parent', String(params.parent));
    if (params?.smart) q.set('smart', params.smart);
    if (params?.done) q.set('done', params.done);
    const qs = q.toString();
    return request<Task[]>('/tasks' + (qs ? '?' + qs : ''));
  },
  /** The Archive: tasks done more than 7 days ago, newest done first. One
   *  list's (top-level) or, without list, every task. limit 0 = count only. */
  archive: (params: { list?: number; limit?: number; cursor?: string | null }) => {
    const q = new URLSearchParams();
    if (params.list !== undefined) q.set('list', String(params.list));
    if (params.limit !== undefined) q.set('limit', String(params.limit));
    if (params.cursor) q.set('cursor', params.cursor);
    return request<TaskArchivePage>('/tasks/archive?' + q.toString());
  },
  create: (data: {
    title: string;
    description?: string;
    priority?: string;
    color?: Task['color'];
    status?: string;
    due_date?: string;
    week_of?: string;
    month_of?: string;
    scheduled_at?: string;
    remind?: boolean;
    notify_emails?: string[];
    blocked_by_task_id?: number;
    list_id?: number | null;
    parent_task_id?: number | null;
    important?: boolean;
    steps?: TaskStep[];
    /** Puts it in a plan on due_date (or the plan's next occurrence). */
    plan_id?: number;
    recurrence?: ReminderRecurrence;
  }) => request<{ id: number }>('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  get: (id: number) => request<Task>('/tasks/' + id),
  update: (id: number, data: TaskPatch) => request('/tasks/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => request('/tasks/' + id, { method: 'DELETE' }),
  // Scratch = abandon-but-keep (reversible). Distinct from delete.
  scratch: (id: number) => request('/tasks/' + id, { method: 'PUT', body: JSON.stringify({ status: 'scratched' }) }),
  /** Repeating task: move past its current date without a miss. */
  skip: (id: number) => request<{ id: number; from: string; to: string }>(`/tasks/${id}/skip`, { method: 'POST' }),
  unscratch: (id: number) => request('/tasks/' + id, { method: 'PUT', body: JSON.stringify({ status: 'todo' }) }),
  // Reschedule a (usually overdue) task. Server records the move off a past
  // day as a 'rescheduled' lifecycle entry, not a miss.
  reschedule: (
    id: number,
    data: { target_date: string; schedule_mode?: 'preserve' | 'set' | 'clear'; scheduled_at?: string },
  ) =>
    request<{ id: number; due_date: string; scheduled_at: string | null }>('/tasks/' + id + '/reschedule', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  reorder: (ids: number[]) => request('/tasks/reorder', { method: 'PUT', body: JSON.stringify({ ids }) }),
  subtasks: (id: number) => request<Task[]>('/tasks/' + id + '/subtasks'),
  missed: (date: string) => request<MissedTask[]>('/tasks/missed?date=' + encodeURIComponent(date)),
  history: (id: number) => request<TaskHistoryEntry[]>('/tasks/' + id + '/history'),
  events: (id: number) => request<TaskEvent[]>('/tasks/' + id + '/events'),
  // Multiple reminders: arbitrary instants, independent of the task's time.
  reminders: (id: number) => request<TaskReminder[]>('/tasks/' + id + '/reminders'),
  addReminder: (id: number, remind_at: string) =>
    request<{ id: number }>('/tasks/' + id + '/reminders', { method: 'POST', body: JSON.stringify({ remind_at }) }),
  deleteReminder: (id: number, rid: number) => request('/tasks/' + id + '/reminders/' + rid, { method: 'DELETE' }),
  // Images attached to the task (the API takes images only).
  attachments: (id: number) => request<TaskAttachment[]>('/tasks/' + id + '/attachments'),
  attach: async (id: number, file: File): Promise<TaskAttachment> => {
    const form = new FormData();
    form.append('file', file);
    const res = await authFetch('/tasks/' + id + '/attachments', { method: 'POST', body: form });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error || "Couldn't attach the image");
    }
    return res.json();
  },
  removeAttachment: (id: number, aid: number) => request('/tasks/' + id + '/attachments/' + aid, { method: 'DELETE' }),
};

export const planner = {
  range: (from: string, to: string) =>
    request<PlannerResponse>(`/planner?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
};

export const reminders = {
  list: (params?: { search?: string; all?: boolean; limit?: number }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.all) q.set('all', 'true');
    if (params?.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return request<Reminder[]>('/reminders' + (qs ? `?${qs}` : ''));
  },
  recent: (limit = 30, offset = 0) =>
    request<ReminderHistoryItem[]>(`/reminders/recent?limit=${limit}&offset=${offset}`),
  get: (id: number) => request<Reminder>(`/reminders/${id}`),
  create: (data: ReminderInput) => request<Reminder>('/reminders', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: ReminderInput) =>
    request<Reminder>(`/reminders/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => request(`/reminders/${id}`, { method: 'DELETE' }),
  deleteRecent: (occurrenceId: number) => request(`/reminders/recent/${occurrenceId}`, { method: 'DELETE' }),
  snooze: (id: number, data: { occurrence_id?: number; minutes?: number; fire_at?: string }) =>
    request<Reminder>(`/reminders/${id}/snooze`, { method: 'POST', body: JSON.stringify(data) }),
  skip: (id: number, occurrence_id?: number) =>
    request<Reminder>(`/reminders/${id}/skip`, { method: 'POST', body: JSON.stringify({ occurrence_id }) }),
};

export const plans = {
  list: () => request<Plan[]>('/plans'),
  day: (date: string) => request<DayPlan[]>(`/plans/day?date=${encodeURIComponent(date)}`),
  candidates: (id: number, date: string) =>
    request<PlanCandidateGroup[]>(`/plans/${id}/candidates?date=${encodeURIComponent(date)}`),
  /** Pulls an existing task into the plan's occurrence on date. */
  addTask: (id: number, taskId: number, date: string) =>
    request<{ date: string }>(`/plans/${id}/tasks`, {
      method: 'POST',
      body: JSON.stringify({ task_id: taskId, date }),
    }),
  create: (data: PlanInput) => request<Plan>('/plans', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: PlanInput) => request<Plan>(`/plans/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => request(`/plans/${id}`, { method: 'DELETE' }),
};

export interface TaskEvent {
  kind: 'created' | 'status' | 'title' | 'list' | 'rescheduled' | 'repeated' | 'missed' | 'skipped' | 'planned';
  from: string;
  to: string;
  created_at: string;
}

export interface TaskAttachment {
  id: number;
  url: string;
  filename: string;
  content_type: string;
  created_at: string;
}

export interface TaskReminder {
  id: number;
  remind_at: string;
  sent_at: string | null;
}

// --- Task lists (groups) ---
export const taskLists = {
  list: () => request<TaskList[]>('/task-lists'),
  create: (data: { name: string; color?: string; icon?: string }) =>
    request<{ id: number }>('/task-lists', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: { name?: string; color?: string; icon?: string }) =>
    request('/task-lists/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => request('/task-lists/' + id, { method: 'DELETE' }),
  reorder: (ids: number[]) => request('/task-lists/reorder', { method: 'PUT', body: JSON.stringify({ ids }) }),
};

export interface MissedTask {
  id: number;
  title: string;
  status: string;
  priority: string;
  missed_date: string;
  current_due_date: string | null;
  source: 'rescheduled' | 'overdue';
}

export interface TaskHistoryEntry {
  due_date: string;
  outcome: string;
  recorded_at: string;
}

// --- Habits ---
export const habits = {
  list: () => request<Habit[]>('/habits'),
  create: (data: { name: string; frequency?: string; color?: string }) =>
    request<{ id: number }>('/habits', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: HabitPatch) => request('/habits/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => request('/habits/' + id, { method: 'DELETE' }),
  toggleLog: (id: number) => request<{ logged: boolean }>('/habits/' + id + '/log', { method: 'POST' }),
  toggleLogForDate: (id: number, date: string) =>
    request<{ logged: boolean }>('/habits/' + id + '/log/' + date, { method: 'POST' }),
  togglePeriod: (id: number, date: string) =>
    request<{ logged: boolean; period_start: string; period_end: string }>('/habits/' + id + '/period/' + date, {
      method: 'POST',
    }),
  statusForDate: (date: string) => request<HabitStatus[]>('/habits/status?date=' + date),
  periodStatusForDate: (date: string) => request<HabitStatus[]>('/habits/period-status?date=' + date),
  getLogs: (id: number, days = 30) => request<string[]>('/habits/' + id + '/logs?days=' + days),
  // All habits' logged dates in one call, keyed by habit id. Avoids the
  // per-habit N+1 on the Today page.
  recentLogs: (days = 30) => request<Record<string, string[]>>('/habits/logs?days=' + days),
  recentLogsRange: (from: string, to: string) =>
    request<Record<string, string[]>>(`/habits/logs?from=${from}&to=${to}`),
};

// --- Events ---
export interface EventEntryInput {
  occurred_at: string;
  note: string;
  values: Array<{ variable_id: number; value: number }>;
}

export const events = {
  list: (params?: { archived?: boolean; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.archived) q.set('archived', 'true');
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return request<TrackedEvent[]>(`/events${qs ? `?${qs}` : ''}`);
  },
  get: (id: number) => request<TrackedEvent>(`/events/${id}`),
  create: (data: {
    name: string;
    description?: string;
    color?: string;
    icon?: string;
    variables?: Array<{ name: string; unit: string }>;
  }) => request<TrackedEvent>('/events', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: TrackedEventPatch) =>
    request<TrackedEvent>(`/events/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => request(`/events/${id}`, { method: 'DELETE' }),
  addVariable: (eventId: number, data: { name: string; unit: string }) =>
    request<TrackedEventVariable>(`/events/${eventId}/variables`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateVariable: (eventId: number, variableId: number, data: { name?: string; unit?: string; sort_order?: number }) =>
    request<TrackedEventVariable>(`/events/${eventId}/variables/${variableId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteVariable: (eventId: number, variableId: number) =>
    request(`/events/${eventId}/variables/${variableId}`, { method: 'DELETE' }),
  entries: (
    eventId: number,
    params?: { search?: string; from?: string; to?: string; before?: string; limit?: number },
  ) => {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.from) q.set('from', params.from);
    if (params?.to) q.set('to', params.to);
    if (params?.before) q.set('before', params.before);
    if (params?.limit) q.set('limit', String(params.limit));
    const qs = q.toString();
    return request<{ entries: TrackedEventEntry[]; next_cursor: string }>(
      `/events/${eventId}/entries${qs ? `?${qs}` : ''}`,
    );
  },
  createEntry: (eventId: number, data: EventEntryInput) =>
    request<TrackedEventEntry>(`/events/${eventId}/entries`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateEntry: (eventId: number, entryId: number, data: Partial<EventEntryInput>) =>
    request<TrackedEventEntry>(`/events/${eventId}/entries/${entryId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteEntry: (eventId: number, entryId: number) =>
    request(`/events/${eventId}/entries/${entryId}`, { method: 'DELETE' }),
  trends: (eventId: number) => request<TrackedEventTrends>(`/events/${eventId}/trends`),
  entriesForDate: (date: string) => request<TrackedEventDayEntry[]>(`/events/entries?date=${encodeURIComponent(date)}`),
};

// --- Media ---
export interface MediaDetails {
  external_id: string;
  type: 'show' | 'movie';
  title: string;
  year: string;
  release_date?: string;
  release_state?: 'released' | 'upcoming' | 'unknown';
  poster_url: string;
  genre: string;
  overview: string;
  seasons_total: number;
  episodes_total: number;
  season_episodes: number[];
  collection_id: string;
  collection_name: string;
}

export interface CollectionPart {
  external_id: string;
  title: string;
  year: string;
  release_date?: string;
  release_state?: 'released' | 'upcoming' | 'unknown';
  poster_url: string;
  overview: string;
}

export interface CollectionPayload {
  id: string;
  name: string;
  parts: CollectionPart[];
}

export interface MediaRefreshResult {
  checked: number;
  changed: number;
  titles: string[];
}

export const media = {
  list: (params?: { type?: string; status?: string; collection_id?: string }) => {
    const q = new URLSearchParams();
    if (params?.type) q.set('type', params.type);
    if (params?.status) q.set('status', params.status);
    if (params?.collection_id) q.set('collection_id', params.collection_id);
    const qs = q.toString();
    return request<MediaEntry[]>('/media' + (qs ? '?' + qs : ''));
  },
  create: (data: MediaPatch) => request<{ id: number }>('/media', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: MediaPatch) => request('/media/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => request('/media/' + id, { method: 'DELETE' }),
  refresh: () => request<MediaRefreshResult>('/media/refresh', { method: 'POST' }),
  search: (query: string, type: string, signal?: AbortSignal) => {
    const q = new URLSearchParams({ q: query, type });
    return request<MediaSearchResult[]>('/media/search?' + q.toString(), { signal });
  },
  details: (externalId: string) =>
    request<MediaDetails>('/media/details?external_id=' + encodeURIComponent(externalId)),
  collection: (id: string) => request<CollectionPayload>('/media/collection?id=' + encodeURIComponent(id)),
  events: (id: number) => request<MediaEventRow[]>('/media/' + id + '/events'),
};

// --- Bookmarks ---
export const bookmarks = {
  list: (params?: { kind?: 'video' | 'site'; unread?: boolean; archived?: boolean; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.kind) q.set('kind', params.kind);
    if (params?.unread !== undefined) q.set('unread', String(params.unread));
    if (params?.archived) q.set('archived', 'true');
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return request<Bookmark[]>('/bookmarks' + (qs ? '?' + qs : ''));
  },
  create: (data: { url: string; title?: string; note?: string }) =>
    request<Bookmark>('/bookmarks', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: { title?: string; note?: string; unread?: boolean; archived?: boolean }) =>
    request<Bookmark>('/bookmarks/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => request('/bookmarks/' + id, { method: 'DELETE' }),
};

export type MediaEventKind =
  | 'added'
  | 'started'
  | 'progress'
  | 'completed'
  | 'dropped'
  | 'released'
  | 'new_season'
  | 'rating';

export interface MediaEventMeta {
  title?: string;
  type?: string;
  status?: string;
  season?: number;
  episode?: number;
  episodes_watched?: number;
  episodes_total?: number;
  seasons_watched?: number;
  /** Progress entries: where this run started (taps within 30 minutes merge). */
  from_episodes_watched?: number;
  from_season?: number;
  from_episode?: number;
  old_seasons?: number;
  new_seasons?: number;
  release_date?: string;
  rating?: number;
}

export interface MediaEventRow {
  id: number;
  media_id: number;
  kind: MediaEventKind;
  meta: MediaEventMeta;
  created_at: string;
}

// --- Journal ---
export interface JournalLocation {
  label: string;
  lat?: number | null;
  lon?: number | null;
}

export interface WeeklyEntry {
  id: number;
  iso_year: number;
  iso_week: number;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface WeeklySummary {
  iso_year: number;
  iso_week: number;
  start_date: string;
  end_date: string;
  days: Array<{
    date: string;
    tasks_done: number;
    tasks_due: number;
    tasks_missed: number;
    has_entry: boolean;
  }>;
  habits: Array<{
    id: number;
    name: string;
    frequency: Habit['frequency'];
    color: string;
    logged_days: string[];
    period_start: string;
    period_end: string;
    period_logged: boolean;
  }>;
  expense_total: number;
  expense_top_category: { id: number; name: string; amount: number } | null;
  expense_currency: string;
}

export interface MonthlyEntry {
  id: number;
  year: number;
  month: number;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface MonthlySummary {
  year: number;
  month: number;
  start_date: string;
  end_date: string;
  days_in_month: number;
  weeks: Array<{
    iso_year: number;
    iso_week: number;
    start_date: string;
    end_date: string;
    tasks_done: number;
    tasks_due: number;
    tasks_missed: number;
  }>;
  total_done: number;
  total_due: number;
  total_missed: number;
  entries_written: number;
  expense_total: number;
  expense_top_category: { id: number; name: string; amount: number } | null;
  expense_currency: string;
}

export const journal = {
  list: () => request<JournalEntry[]>('/journal'),
  get: (date: string) => request<JournalEntry>('/journal/' + date),
  save: (date: string, content: string, location?: JournalLocation | null) =>
    request('/journal/' + date, {
      method: 'PUT',
      body: JSON.stringify({
        content,
        location_label: location?.label ?? '',
        location_lat: location?.lat ?? null,
        location_lon: location?.lon ?? null,
      }),
    }),
  delete: (date: string) => request('/journal/' + date, { method: 'DELETE' }),

  // --- Weekly entry. Same shape as daily but keyed by ISO year + week. ---
  week: {
    list: () => request<WeeklyEntry[]>('/journal/weeks'),
    get: (year: number, week: number) => request<WeeklyEntry>(`/journal/week/${year}/${week}`),
    save: (year: number, week: number, content: string) =>
      request(`/journal/week/${year}/${week}`, {
        method: 'PUT',
        body: JSON.stringify({ content }),
      }),
    delete: (year: number, week: number) => request(`/journal/week/${year}/${week}`, { method: 'DELETE' }),
    summary: (year: number, week: number) => request<WeeklySummary>(`/journal/week/${year}/${week}/summary`),
  },

  // --- Monthly entry. Same shape as weekly but keyed by calendar year + month. ---
  month: {
    list: () => request<MonthlyEntry[]>('/journal/months'),
    get: (year: number, month: number) => request<MonthlyEntry>(`/journal/month/${year}/${month}`),
    save: (year: number, month: number, content: string) =>
      request(`/journal/month/${year}/${month}`, {
        method: 'PUT',
        body: JSON.stringify({ content }),
      }),
    delete: (year: number, month: number) => request(`/journal/month/${year}/${month}`, { method: 'DELETE' }),
    summary: (year: number, month: number) => request<MonthlySummary>(`/journal/month/${year}/${month}/summary`),
  },
};

// --- Notes ---
export const notes = {
  list: (params?: { search?: string; tag?: string; folder?: string }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.tag) q.set('tag', params.tag);
    if (params?.folder) q.set('folder', params.folder);
    const qs = q.toString();
    return request<Note[]>('/notes' + (qs ? '?' + qs : ''));
  },
  get: (id: number) => request<Note>('/notes/' + id),
  create: (title: string, content: string, folder?: string, description?: string) =>
    request<{ id: number; folder: string; title: string; tags: string[]; created_at: string; updated_at: string }>(
      '/notes',
      {
        method: 'POST',
        body: JSON.stringify({ title, content, folder: folder || '', description: description || '' }),
      },
    ),
  /** `tags` comes back only when the content was sent. */
  update: (
    id: number,
    data: { title?: string; content?: string; folder?: string; description?: string; pinned?: boolean },
  ) =>
    request<{ folder: string; title: string; updated_at?: string; tags?: string[] }>('/notes/' + id, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  delete: (id: number) => request('/notes/' + id, { method: 'DELETE' }),
  // Folders
  listFolders: () => request<NoteFolder[]>('/notes/folders'),
  createFolder: (path: string) =>
    request<{ path: string }>('/notes/folders', { method: 'POST', body: JSON.stringify({ path }) }),
  deleteFolder: (path: string) => request('/notes/folders', { method: 'DELETE', body: JSON.stringify({ path }) }),
  renameFolder: (from: string, to: string) =>
    request('/notes/folders/rename', { method: 'POST', body: JSON.stringify({ from, to }) }),
  pinFolder: (path: string, pinned: boolean) =>
    request<{ path: string; pinned: boolean }>('/notes/folders/pin', {
      method: 'POST',
      body: JSON.stringify({ path, pinned }),
    }),
};

// --- Uploads ---
export const uploads = {
  upload: async (file: File | Blob): Promise<{ url: string; filename: string }> => {
    const form = new FormData();
    form.append('file', file);
    const res = await authFetch('/uploads', { method: 'POST', body: form });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error || "Couldn't upload the image");
    }
    return res.json();
  },
  // Build a fully-qualified URL for an upload — the relative form `/api/uploads/foo`
  // works when the frontend is same-origin or behind a proxy; in cross-origin
  // production deployments callers should prepend the API base.
  resolveUrl: (relative: string): string => {
    if (relative.startsWith('http')) return relative;
    if (API_BASE === '/api') return relative;
    return API_BASE.replace(/\/api$/, '') + relative;
  },
};

// --- Connected apps: outside assistants (ChatGPT, Gemini) using Sajni over MCP ---
export interface ConnectedApp {
  id: string;
  name: string;
  /** Where the app lives (chatgpt.com), shown so a look-alike stands out. */
  host: string;
  can_write: boolean;
  /** Groups of tools it may use (ids from `AppToolset`). */
  toolsets: string[];
  created_at: string;
  last_used_at?: string;
}
/** A group of tools a connected app may use; `default` = on for a new one. */
export interface AppToolset {
  id: string;
  label: string;
  about: string;
  default: boolean;
}
/** One thing a connected app did (a change, or a refused or failed try;
 *  reads too with `all`). `label` reads "Created task", or the tool's name. */
export interface AppActivityItem {
  id: number;
  at: string;
  tool: string;
  writes: boolean;
  outcome: 'ok' | 'error' | 'refused' | 'repeated';
  label: string;
  error?: string;
  title?: string;
  /** Web route of what it changed (/tasks?focus=12). */
  route?: string;
}
export interface AppActivity {
  items: AppActivityItem[];
  has_more: boolean;
  next_cursor?: string;
  /** "Also read in the last 7 days: tasks 11 times, reminders 2." */
  reads_summary?: string;
}
/** The consent page's view of an /oauth/authorize request. A `redirect`
 *  means send the browser straight back to the app (a request it got wrong). */
export interface ConnectRequest {
  client_name?: string;
  client_host?: string;
  redirect_host?: string;
  write_requested?: boolean;
  connected?: boolean;
  connected_write?: boolean;
  /** Every group, and the ids on for this app (its current ones, or the defaults). */
  groups?: AppToolset[];
  toolsets?: string[];
  redirect?: string;
}
export const connectedApps = {
  list: () => request<ConnectedApp[]>('/connected-apps'),
  remove: (id: string) =>
    request<{ status: string }>(`/connected-apps/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  /** `query` is the authorize page's own query string, passed through as is. */
  check: (query: string) => request<ConnectRequest>(`/oauth/request${query}`),
  decide: (query: string, allow: boolean, write: boolean, toolsets: string[]) =>
    request<{ redirect: string }>('/oauth/approve', {
      method: 'POST',
      body: JSON.stringify({ query, allow, write, toolsets }),
    }),
  groups: () => request<AppToolset[]>('/connected-apps/groups'),
  update: (id: string, change: { toolsets?: string[]; can_write?: boolean }) =>
    request<{ can_write: boolean; toolsets: string[] }>(`/connected-apps/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(change),
    }),
  activity: (id: string, all: boolean, cursor?: string) =>
    request<AppActivity>(
      `/connected-apps/${encodeURIComponent(id)}/activity?${new URLSearchParams({
        ...(all ? { all: '1' } : {}),
        ...(cursor ? { cursor } : {}),
      })}`,
    ),
};

// --- Takeout (export/import all user data) + account delete ---
export const account = {
  // Downloads the user's full takeout archive (zip). Browser kicks off a
  // save dialog via an anchor with the blob URL.
  exportData: async (): Promise<void> => {
    const res = await authFetch('/takeout');
    if (!res.ok) throw new Error('Takeout failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sajni-takeout-${new Date().toISOString().slice(0, 10)}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
  importData: async (file: File): Promise<{ imported: Record<string, number> }> => {
    const form = new FormData();
    form.append('file', file);
    const res = await authFetch('/takeout/import', { method: 'POST', body: form });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || 'Import failed');
    }
    return res.json();
  },
  scheduleDelete: () =>
    request<{ status: string; purge_after: string; grace_duration: string }>('/account/delete', { method: 'POST' }),
  cancelDelete: () => request<{ status: string }>('/account/cancel-delete', { method: 'POST' }),
  deletionStatus: () =>
    request<{ scheduled: boolean; deleted_at?: string; purge_after?: string }>('/account/deletion-status'),
};

// --- Links ---
export const links = {
  // Server-side title fetch (CORS blocks the browser). Returns the page
  // title so the editor can turn a bare URL into a [title](url) link.
  preview: (url: string) =>
    request<{ url: string; title: string; host: string }>('/links/preview?url=' + encodeURIComponent(url)),
};

// --- Tags ---
export const tags = {
  list: () => request<{ tag: string; count: number }[]>('/tags'),
  get: (tag: string) => request<TagEntities>('/tags/' + encodeURIComponent(tag)),
};

// --- Analytics ---
export const analytics = {
  get: () => request<Analytics>('/analytics'),
};

// --- Finance ---
export interface FinAccount {
  id: number;
  name: string;
  type: 'savings' | 'credit_card' | 'investment' | 'cash' | 'salary';
  institution: string;
  currency: string;
  opening_balance: number;
  balance: number;
  credit_limit: number | null;
  statement_day: number | null;
  due_day: number | null;
  cashback_type: 'none' | 'percentage' | 'fixed';
  cashback_value: number;
  /** Salary accounts: expected monthly inflow + day it lands (one-tap credit). */
  salary_amount: number;
  salary_day: number | null;
  /** Comma-separated SMS identifiers (last-4 / bank) → share-target auto-match. */
  match_hints: string;
  color: string;
  archived: boolean;
  created_at: string;
}

export interface FinCategory {
  id: number;
  name: string;
  kind: 'income' | 'expense';
  color: string;
  icon: string;
  /** The kind's Unknown: where rows with no better category go; can't be deleted or renamed. */
  fallback?: boolean;
}

export interface FinTransaction {
  id: number;
  account_id: number;
  account_name: string;
  category_id: number | null;
  category_name: string | null;
  category_color: string | null;
  /** refund = money back on a purchase (nets off spending, never income);
   *  writeoff = a forgiven lend (spending, but no money moved);
   *  borrow = money in the user owes back (not income); borrow_repayment =
   *  paying it back (not spending); owed = a debt from before Sajni (no money
   *  moved, either way); netoff = two debts closed against each other. */
  type:
    | 'expense'
    | 'income'
    | 'transfer_in'
    | 'transfer_out'
    | 'lend'
    | 'lend_repayment'
    | 'refund'
    | 'writeoff'
    | 'borrow'
    | 'borrow_repayment'
    | 'owed'
    | 'netoff';
  /** On a split bill, the user's own part; the charge is amount + split.share. */
  amount: number;
  description: string;
  note: string;
  txn_at: string; // RFC3339 in IST (carries +05:30)
  transfer_pair: number | null;
  linked_account: number | null;
  /** Slate. Never null — Plain when the txn is part of normal life. */
  slate_id: number;
  slate_name: string;
  /** The lend this row is, or the lend a payment is pinned to. */
  lend_id: number | null;
  /** Person on a lend / settlement row. */
  lend_borrower: string | null;
  /** A payment back (or a forgive): who from, and the lend it counts toward. */
  settlement: FinTxnSettlement | null;
  /** A bill shared with people: each one's part, owed as a lend. `split`
   *  is the first of them. */
  split: FinTxnSplit | null;
  splits?: FinTxnSplit[];
  /** Refund: the purchase it came back for. */
  refund_of: number | null;
  /** A transfer into an investment (an RD instalment, a SIP): one row out of
   *  the account, no other leg; the investment's name stands in for the
   *  destination account. */
  investment_id: number | null;
  investment_name: string | null;
  /** Money the user owes someone (debt) or pays them back (payment). */
  owed?: FinTxnOwed | null;
  created_at: string;
  /** Where auto-capture heard of it ("bank SMS · GPay"); empty when entered by hand. */
  seen_via?: string;
}

export interface FinTxnOwed {
  id: number;
  person: string;
  kind: 'debt' | 'payment';
  due_date: string | null;
}

/** Finance → Analytics (sajni-api internal/finstats). Spending = expenses +
 *  forgives − refunds; totals count every slate, comparisons only Plain. */
export interface FinAnalytics {
  month: string;
  days_in_month: number;
  /** Days counted: today, or the whole month once it's over. */
  day: number;
  current: boolean;
  spent: number;
  slate_spent: number;
  income: number;
  saved: number;
  rate: number | null;
  daily_avg: number;
  /** Earlier months "usual" averages (0–3). */
  base_months: number;
  /** What "usual" is made of: "October", "Aug–Oct average". */
  usual_basis?: string;
  comparable: number;
  usual: number | null;
  vs_usual: number | null;
  last_month: number;
  projected: number | null;
  cumulative: {
    day: number;
    this: number | null;
    last: number;
    usual: number | null;
    /** The same running totals without recurring payments. */
    this_everyday: number | null;
    last_everyday: number;
  }[];
  categories: {
    id: number | null;
    name: string;
    color: string;
    spent: number;
    count: number;
    share: number;
    usual: number | null;
    change: number | null;
  }[];
  trend: {
    month: string;
    income: number;
    spent: number;
    saved: number;
    rate: number | null;
    recurring: number;
    everyday: number;
    salary: number;
    to_spend: number;
    left: number;
    other_income: number;
  }[];
  /** Spent split: payments linked to a Recurring item, and the rest. */
  recurring: number;
  everyday: number;
  /** Before compare_from (the 5th) of the current month: too early to compare. */
  early: boolean;
  compare_from: number;
  /** Everyday, Plain, to the same day, against usual and last month. */
  everyday_comparable: number;
  everyday_usual: number | null;
  everyday_vs_usual: number | null;
  everyday_last_month: number;
  days: FinAnalyticsDay[];
  /** "Big for you": everyday payments this size or bigger made up half of the
   *  last 90 days' everyday spending. Null without enough history. */
  big_line: number | null;
  /** Out of the ordinary, biggest first, each with a reason. */
  standouts: FinAnalyticsTxn[];
  /** Everyday spending by title this month, for "small but often". */
  places: { name: string; count: number; spent: number; avg: number; category: string; color: string }[];
  recurring_items: FinRecurringCycle[];
  /** The month from the salary down: salary − recurring = to_spend,
   *  − everyday = left. Other income never raises left. */
  flow: {
    /** False: no income item in Recurring, so salary is all income. */
    from_salary: boolean;
    /** Includes salary_to_come, a running month's expected part. */
    salary: number;
    salary_to_come: number;
    recurring: number;
    recurring_to_come: number;
    to_spend: number;
    everyday: number;
    left: number;
    other_income: number;
  };
  /** What everyday adds up to: the biggest payments, then the rest by category. */
  made_up: {
    top: FinAnalyticsTxn[];
    top_total: number;
    rest: number;
    rest_count: number;
    rest_categories: { id: number | null; name: string; color: string; spent: number; count: number }[];
  };
  /** Over the last finished months; null under two. */
  average: {
    basis: string;
    salary: number;
    recurring: number;
    to_spend: number;
    everyday: number;
    left: number;
    other_income: number;
  } | null;
}

export interface FinAnalyticsDay {
  day: number;
  spent: number;
  everyday: number;
  /** Biggest first; a refund is negative. */
  items: {
    id: number;
    title: string;
    amount: number;
    category_id: number | null;
    category: string;
    color: string;
    recurring?: boolean;
    slate?: string;
  }[];
}

/** One cycle of a Recurring item due in the month. */
export interface FinRecurringCycle {
  id: number;
  name: string;
  kind: 'subscription' | 'bill';
  amount: number;
  color: string;
  due: string;
  /** part_paid: a bill paid in parts, not marked done (paid = so far). */
  state: 'paid' | 'part_paid' | 'to_come' | 'not_recorded';
  paid_on: string | null;
  paid: number | null;
  /** The cycle before's payment, for "was ₹3,930". */
  last: number | null;
}

/** One category's panel in Finance → Analytics. */
export interface FinAnalyticsCategory {
  month: string;
  day: number;
  current: boolean;
  early: boolean;
  id: number;
  name: string;
  color: string;
  spent: number;
  count: number;
  typical: number | null;
  usual: number | null;
  usual_basis: string;
  change: number | null;
  months: { month: string; spent: number }[];
  /** Biggest change first; change = Plain to the same day minus usual. */
  places: { name: string; count: number; spent: number; usual: number | null; change: number | null }[];
  /** Newest first; a refund is negative. */
  payments: FinAnalyticsTxn[];
  for_others: number;
  for_others_count: number;
}

export interface FinAnalyticsTxn {
  id: number;
  title: string;
  amount: number;
  date: string;
  category: string;
  color: string;
  slate?: string;
  reason?: string;
  recurring?: boolean;
  /** What came back; amount is already less it (made_up only). */
  refunded?: number;
}

export interface FinTxnSettlement {
  id: number;
  borrower: string;
  /** Pinned lend; null = toward the person's overall total. */
  lend_id: number | null;
  /** The pinned lend's title. */
  toward: string | null;
}

export interface FinTxnSplit {
  lend_id: number;
  borrower: string;
  share: number;
}

/** Slate = is this normal life, or not? Every transaction carries exactly
 *  one. `Plain` (is_plain) is normal life and the default for everything;
 *  every other slate is an outlier the user named. Budgets ignore slates
 *  they do not name, which is what keeps the baseline clean. */
export interface FinSlate {
  id: number;
  name: string;
  color: string;
  /** Normal life. Exactly one per user; cannot be renamed, archived or deleted. */
  is_plain: boolean;
  archived: boolean;
  /** Lifetime count — drives the delete warning, so never a windowed figure. */
  txn_count: number;
  total_spend: number;
  month_spend: number;
}

export interface FinTitleSuggestion {
  title: string;
  account_id: number | null;
  category_id: number | null;
  amount: number;
  uses: number;
}

export interface FinSlatesResponse {
  items: FinSlate[];
}

export interface FinBudgetItem {
  id: number;
  category_id: number | null;
  amount: number;
  spent: number;
}

export interface FinBudget {
  id: number;
  name: string;
  /** Optional window. Empty = no date bound; a slate-scoped budget is
   *  defined by its slate, not by dates. Budgets never reset. */
  start_date: string;
  end_date: string;
  total_amount: number;
  spent: number;
  /** Slate lens. Empty = Plain only (normal life), which is the default. */
  slate_ids: number[];
  items: FinBudgetItem[];
}

export interface FinInvestment {
  id: number;
  name: string;
  type: 'sip' | 'rd' | 'mutual_fund' | 'fd' | 'other';
  account_id: number | null;
  invested_amount: number;
  current_value: number;
  monthly_amount: number;
  frequency: string;
  start_date: string | null;
  maturity_date: string | null;
  expected_return: number;
  notes: string;
  last_updated: string;
  /** When on, each cycle Sajni records a transfer from account_id into it. */
  auto_debit: boolean;
  next_debit_date: string | null;
  /** Money back from it so far (own money + gain). */
  returned_amount?: number;
  /** The part of returned_amount above what was put in (Interest). */
  earned_amount?: number;
  /** Set once nothing is left invested: the day the last of it came back. */
  closed_on?: string | null;
}

/** How much of a lend one pinned payment covers. */
export interface FinLendRepayment {
  id: number;
  destination_account_id: number;
  destination_account: string;
  amount: number;
  repaid_at: string;
  note: string;
  transaction_id: number;
  settled: boolean;
  /** Derived from a forgive (writeoff), not money received. */
  forgiven: boolean;
}

export interface FinLend {
  id: number;
  source_account_id: number;
  source_account: string;
  source_account_type: FinAccount['type'];
  borrower: string;
  principal: number;
  /** What payments pinned to this lend cover. */
  repaid: number;
  /** What's left of it, never more than the person's overall total. */
  outstanding: number;
  /** The transaction's title (a split share's is its bill's). */
  description: string;
  note: string;
  lent_at: string;
  due_date: string | null;
  remind: boolean;
  status: 'open' | 'settled';
  /** 'paid_for' = an existing expense marked for someone; removing it hands the expense back. */
  origin: 'lend' | 'paid_for';
  /** A share cut from a bill: title, account, date and note are the bill's. */
  split: boolean;
  repayments: FinLendRepayment[];
}

export interface FinLendSettlement {
  id: number;
  transaction_id: number;
  account_id: number;
  account: string;
  amount: number;
  applied: number;
  description: string;
  note: string;
  txn_at: string;
  /** A forgive (writeoff), not money received. */
  forgiven: boolean;
  /** Closed against what the user owes them (a net-off): no money moved. */
  netted?: boolean;
  /** Pinned lend; null = toward the person's overall total. */
  lend_id: number | null;
  toward: string | null;
  /** An adjustment's category ("Counts as"). */
  category_id: number | null;
}

/** A person's balance: outstanding = every lend minus every payment;
 *  credit = paid beyond what they owe. */
export interface FinLendPerson {
  borrower: string;
  outstanding: number;
  credit: number;
  open: number;
  last_at: string;
  settlements: FinLendSettlement[];
  /** What the user owes this person (debts minus payments back). */
  you_owe?: number;
  /** Those debts and payments, oldest first. */
  owed?: FinOwedEntry[];
}

export interface FinOwedEntry {
  id: number;
  transaction_id: number;
  kind: 'debt' | 'payment';
  type: 'borrow' | 'owed' | 'borrow_repayment' | 'netoff';
  account_id: number;
  account: string;
  amount: number;
  description: string;
  note: string;
  txn_at: string;
  due_date: string | null;
}

export interface FinLendCandidate {
  id: number;
  account_id: number;
  account: string;
  account_type: FinAccount['type'];
  category_name: string | null;
  category_color: string | null;
  amount: number;
  description: string;
  txn_at: string;
}

export interface LendDraft {
  source_account_id: number;
  borrower: string;
  amount: number;
  description?: string;
  note?: string;
  lent_at: string;
  due_date?: string | null;
  remind?: boolean;
  /** Owed from before Sajni: no money moves. */
  no_money_moved?: boolean;
}

export interface FinSaving {
  id: number;
  account_id: number;
  account_name: string;
  name: string;
  target_amount: number;
  current_amount: number;
  color: string;
  created_at: string;
}

export type BillerFrequency = 'weekly' | 'fortnightly' | 'monthly' | 'bimonthly' | 'quarterly' | 'yearly';

export type BillerKind = 'subscription' | 'bill';

export interface FinBiller {
  id: number;
  name: string;
  /** 'subscription' = fixed amount, may auto-renew (Netflix).
   *  'bill' = variable amount (electricity) — amount is an optional
   *  estimate; mark-paid records the actual. */
  kind: BillerKind;
  amount: number;
  frequency: BillerFrequency;
  next_due_date: string;
  account_id: number | null;
  account_name: string | null;
  category_id: number | null;
  category_name: string | null;
  category_color: string | null;
  auto_renew: boolean;
  /** Opt-in: cron spawns a 'Pay {name}' reminder task each cycle. */
  remind_task: boolean;
  alert_days: number;
  color: string;
  notes: string;
  archived: boolean;
  /** Money expected in (Salary), not a payment out. */
  income?: boolean;
  /** A varying bill's day of the month its bill comes (null = none). */
  bill_day?: number | null;
  /** Paid in parts: payments add up on the open bill until it's marked done. */
  in_parts?: boolean;
  /** Paid in parts: what the open bill holds so far (null = nothing yet). */
  so_far?: number | null;
  /** How the row reads (db.RecurringState): upcoming (nothing owed yet; state_date = due date), awaiting_bill (state_date = when the bill comes), due (the bill has come), paid (state_date = when) or not_recorded (its day passed). */
  state?: 'upcoming' | 'awaiting_bill' | 'due' | 'paid' | 'not_recorded';
  state_date?: string;
  last_paid_date: string | null;
  last_paid_amount: number | null;
  created_at: string;
}

export interface FinRecurringSuggestion {
  key: string;
  title: string;
  income: boolean;
  amount: number;
  account_id: number;
  account_name: string;
  category_id: number | null;
  day: number;
  /** "2026-10", oldest first. */
  months: string[];
  next_due_date: string;
}

export interface FinBillerPaymentTxn {
  id: number;
  amount: number;
  description: string;
  txn_at: string;
  account_name: string | null;
}

export interface FinBillerPayment {
  id: number;
  due_date: string;
  paid_date: string;
  amount: number;
  auto: boolean;
  /** false: a bill paid in parts, still open. */
  done?: boolean;
  txns: FinBillerPaymentTxn[];
}

export interface FinBillerAlert {
  id: number;
  biller_id: number;
  biller_name: string;
  kind: 'upcoming' | 'auto_paid' | 'auto_paid_variable';
  due_date: string;
  amount: number;
  seen: boolean;
  created_at: string;
}

/** One cycle of a credit card, worked out from its rows (GET /finance/cards/bills). */
export interface FinCardBill {
  start: string;
  end: string;
  bill_date: string;
  due_date: string;
  /** Closed bill: what the card owed at the close. Open cycle: the bill so far. */
  amount: number;
  paid: number;
  /** The part of paid that refunds after the close covered; the owner paid the rest. */
  refunded: number;
  left: number;
  paid_on?: string;
  state: 'due' | 'paid' | 'late' | 'none' | 'open';
  /** The cycle began before the card was in Sajni: amount and payment only. */
  partial: boolean;
  spends: number;
  spend_count: number;
  for_others: number;
  others_count: number;
  cashback: number;
  cashback_count: number;
  refunds: number;
  refund_count: number;
  other: number;
  /** Unpaid from the last bill (negative: credit from before). */
  carried: number;
  entries: number;
}

export interface FinCardBills {
  account_id: number;
  account: string;
  color: string;
  statement_day: number;
  due_day: number;
  owed: number;
  open: FinCardBill | null;
  /** Latest first. */
  bills: FinCardBill[];
}

export type AccountDraft = Partial<
  Pick<
    FinAccount,
    | 'name'
    | 'type'
    | 'institution'
    | 'currency'
    | 'opening_balance'
    | 'credit_limit'
    | 'statement_day'
    | 'due_day'
    | 'cashback_type'
    | 'cashback_value'
    | 'salary_amount'
    | 'salary_day'
    | 'match_hints'
    | 'color'
    | 'archived'
  >
>;

/** The three kinds the transaction sheet toggles between. A lend is an
 *  expense split with someone for all of it; a refund is income marked so. */
export type TxnKind = 'expense' | 'income' | 'transfer';

export interface TxnDraft {
  account_id: number;
  category_id?: number | null;
  type: TxnKind | 'refund';
  amount: number;
  description?: string;
  note?: string;
  txn_at: string;
  linked_account?: number;
  /** Transfer only, instead of linked_account: pay into this investment. */
  investment_id?: number;
  /** Transfer only: money back from this investment into account_id (an RD
   *  maturing). Up to what's invested is a transfer, the rest Interest. */
  from_investment_id?: number;
  /** Omit or 0 → Plain (normal life); N → that slate. */
  slate_id?: number;
  /** Refund only: the purchase it came back for. */
  refund_of?: number;
  /** Expense only: someone owes `share` of this bill. due_date omitted →
   *  card-cycle due date; '' → none. */
  split?: { borrower: string; share: number; due_date?: string; remind?: boolean };
  /** Expense only, instead of split: several people, each owing `share`.
   *  split_due_date / split_remind apply to all. */
  splits?: { borrower: string; share: number }[];
  split_due_date?: string;
  split_remind?: boolean;
  /** Income only: this is that person paying the user back, toward one
   *  of their lends (settle_lend_id) or their overall total. */
  settle_with?: string;
  settle_lend_id?: number;
  /** Income only: money the user owes this person back (not income). */
  owe_to?: string;
  owe_due_date?: string;
  /** Expense only: paying this person back (not spending). */
  pay_back_to?: string;
}

export type TxnPatch = Partial<
  Pick<FinTransaction, 'account_id' | 'category_id' | 'amount' | 'description' | 'note' | 'txn_at'>
> & {
  /** 0 → Plain; N → that slate; omitted → untouched. */
  slate_id?: number;
  /** Refund only: 0 clears. */
  refund_of?: number;
  /** A credit can switch between income and refund; nothing else retypes. */
  type?: 'income' | 'refund';
};

export interface BudgetItemDraft {
  category_id: number | null;
  amount: number;
}

export interface BudgetDraft {
  name: string;
  start_date: string;
  end_date: string;
  total_amount: number;
  slate_ids: number[];
  items: BudgetItemDraft[];
}

export type BudgetPatch = Partial<BudgetDraft>;

export type InvDraft = Partial<
  Pick<
    FinInvestment,
    | 'name'
    | 'type'
    | 'account_id'
    | 'invested_amount'
    | 'current_value'
    | 'monthly_amount'
    | 'frequency'
    | 'start_date'
    | 'maturity_date'
    | 'expected_return'
    | 'notes'
    | 'auto_debit'
    | 'next_debit_date'
  >
>;

export const finance = {
  // Accounts
  listAccounts: () => request<FinAccount[]>('/finance/accounts'),
  createAccount: (data: AccountDraft) =>
    request<{ id: number }>('/finance/accounts', { method: 'POST', body: JSON.stringify(data) }),
  updateAccount: (id: number, data: AccountDraft) =>
    request('/finance/accounts/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAccount: (id: number) => request('/finance/accounts/' + id, { method: 'DELETE' }),

  // Categories
  listCategories: (kind?: 'income' | 'expense') =>
    request<FinCategory[]>('/finance/categories' + (kind ? '?kind=' + kind : '')),
  createCategory: (data: Partial<FinCategory>) =>
    request<{ id: number }>('/finance/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id: number, data: Partial<FinCategory>) =>
    request('/finance/categories/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategory: (id: number) => request('/finance/categories/' + id, { method: 'DELETE' }),

  // Transactions
  listTransactions: (params?: {
    account_id?: number;
    category_id?: number;
    type?: string;
    from?: string;
    to?: string;
    search?: string;
    limit?: number;
    slate_id?: number;
  }) => {
    const q = new URLSearchParams();
    if (params?.account_id) q.set('account_id', String(params.account_id));
    if (params?.category_id) q.set('category_id', String(params.category_id));
    if (params?.type) q.set('type', params.type);
    if (params?.from) q.set('from', params.from);
    if (params?.to) q.set('to', params.to);
    if (params?.search) q.set('search', params.search);
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.slate_id !== undefined) q.set('slate_id', String(params.slate_id));
    const qs = q.toString();
    return request<FinTransaction[]>('/finance/transactions' + (qs ? '?' + qs : ''));
  },
  createTransaction: (data: TxnDraft) =>
    request<{ id: number }>('/finance/transactions', { method: 'POST', body: JSON.stringify(data) }),
  updateTransaction: (id: number, data: TxnPatch) =>
    request('/finance/transactions/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTransaction: (id: number) => request('/finance/transactions/' + id, { method: 'DELETE' }),
  // Titles used before that start with q (or have a word that does), most
  // used first, each with its latest account, category and amount.
  suggestTitles: (q: string, type: 'expense' | 'income', signal?: AbortSignal) =>
    request<FinTitleSuggestion[]>('/finance/titles?' + new URLSearchParams({ q, type }), { signal }),
  // A saved expense or income was money between the user's own accounts
  // (an Amazon Pay top-up, cash handed back by UPI): make it a transfer.
  makeTransfer: (id: number, accountId: number, description?: string) =>
    request<{ id: number; pair_id: number }>('/finance/transactions/' + id + '/transfer', {
      method: 'POST',
      body: JSON.stringify({ account_id: accountId, ...(description ? { description } : {}) }),
    }),

  // Lending receivables. Principal moves out of/in to real accounts while
  // outstanding principal remains a separate asset in net worth.
  listLends: () => request<FinLend[]>('/finance/lends'),
  createLend: (data: LendDraft) =>
    request<{ id: number; transaction_id: number }>('/finance/lends', { method: 'POST', body: JSON.stringify(data) }),
  updateLend: (
    id: number,
    data: Pick<FinLend, 'borrower' | 'description' | 'note' | 'remind' | 'source_account_id'> & {
      amount: number;
      lent_at: string;
      due_date: string;
    },
  ) => request('/finance/lends/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteLend: (id: number) => request('/finance/lends/' + id, { method: 'DELETE' }),
  listLendPeople: () => request<FinLendPerson[]>('/finance/lends/people'),
  /** Keyset-paged pickers: paid_for = plain expenses, settle = plain credits. */
  lendCandidates: (kind: 'paid_for' | 'settle', p: { q?: string; account_id?: number; cursor?: string }) => {
    const qs = new URLSearchParams({ kind });
    if (p.q) qs.set('q', p.q);
    if (p.account_id) qs.set('account_id', String(p.account_id));
    if (p.cursor) qs.set('cursor', p.cursor);
    return request<{ items: FinLendCandidate[]; next: string | null }>('/finance/lends/candidates?' + qs);
  },
  /** due_date omitted → card-cycle due date (cards only). */
  /** share (one transaction): their part of the bill; the rest stays the user's. */
  markPaidFor: (data: {
    borrower?: string;
    transaction_ids: number[];
    due_date?: string;
    remind?: boolean;
    share?: number;
    shares?: { borrower: string; share: number }[];
  }) => request<{ lend_ids: number[] }>('/finance/lends/paid-for', { method: 'POST', body: JSON.stringify(data) }),
  /** lend_id: the lend these were for; omitted = the person's overall total. */
  settleLends: (data: { borrower: string; transaction_ids: number[]; lend_id?: number }) =>
    request('/finance/lends/settle', { method: 'POST', body: JSON.stringify(data) }),
  /** Re-point a payment: toward a lend, or null for the overall total. */
  setSettlementLend: (id: number, lendId: number | null) =>
    request('/finance/lends/settlements/' + id, { method: 'PUT', body: JSON.stringify({ lend_id: lendId }) }),
  deleteLendSettlement: (id: number) => request('/finance/lends/settlements/' + id, { method: 'DELETE' }),
  /** Money the user owes: a new debt (borrowed into an account, or owed from
   *  before Sajni with no_money_moved). */
  createOwed: (data: {
    person: string;
    account_id: number;
    amount: number;
    description?: string;
    note?: string;
    at?: string;
    due_date?: string;
    no_money_moved?: boolean;
  }) => request<{ transaction_id: number }>('/finance/owed', { method: 'POST', body: JSON.stringify(data) }),
  /** Existing income → money owed back to person. */
  markBorrow: (data: { transaction_id: number; person: string; due_date?: string }) =>
    request('/finance/owed/borrow', { method: 'POST', body: JSON.stringify(data) }),
  /** Existing expense → paying person back. */
  markPayBack: (data: { transaction_id: number; person: string }) =>
    request('/finance/owed/payback', { method: 'POST', body: JSON.stringify(data) }),
  /** Close the smaller of what each owes the other; no money moves. */
  netOff: (person: string) =>
    request<{ amount: number }>('/finance/owed/netoff', { method: 'POST', body: JSON.stringify({ person }) }),
  setOwedDue: (id: number, dueDate: string) =>
    request('/finance/owed/' + id, { method: 'PUT', body: JSON.stringify({ due_date: dueDate }) }),
  /** Undo: a borrow → income, a payment → expense; owed rows and net-offs go. */
  deleteOwed: (id: number) => request('/finance/owed/' + id, { method: 'DELETE' }),
  /** Write off up to what a person owes: spending on that day, no money moves. */
  forgiveLends: (data: {
    borrower: string;
    amount: number;
    category_id?: number | null;
    forgiven_at?: string;
    note?: string;
    lend_id?: number;
  }) => request<{ transaction_id: number }>('/finance/lends/forgive', { method: 'POST', body: JSON.stringify(data) }),
  // AI category inference. Returns { category_id, category_name } where
  // category_id is null when no existing category matched (falls back
  // to "Others"). 429 means the user has exhausted their AI quota.
  // Parse a shared bank/UPI message into transaction fields (PWA share target).
  parseMessage: (text: string) =>
    request<{
      amount: number;
      type: 'expense' | 'income';
      description: string;
      note: string;
      txn_at: string;
      account_hint: string;
      account_id: number | null;
      category_id: number | null;
      category_name: string;
    }>('/finance/parse-message', { method: 'POST', body: JSON.stringify({ text }) }),
  categorizeTransaction: (data: { title: string; kind: 'expense' | 'income' }) =>
    request<{ category_id: number | null; category_name: string }>('/finance/categorize', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Slates
  /** Always includes archived slates. There are only ever a handful, so the
   *  extra rows cost nothing, and fetching them unconditionally means the
   *  "show archived" toggle is a local filter rather than a second cache entry
   *  — flipping it can't blank the list every other tab is reading. Callers
   *  that offer a slate to pick filter `!archived` themselves. */
  listSlates: () => request<FinSlatesResponse>('/finance/slates?include_archived=true'),
  createSlate: (data: { name: string; color?: string }) =>
    request<{ id: number }>('/finance/slates', { method: 'POST', body: JSON.stringify(data) }),
  updateSlate: (id: number, data: { name?: string; color?: string; archived?: boolean }) =>
    request('/finance/slates/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  /** Empty slates delete freely. When it still holds transactions the server
   *  returns 409 with txn_count; pass moveToPlain once the user has confirmed. */
  deleteSlate: (id: number, moveToPlain = false) =>
    request('/finance/slates/' + id + (moveToPlain ? '?move_to_plain=true' : ''), { method: 'DELETE' }),
  /** The retroactive sweep. `slateId` 0 = Plain (back to normal life). Transfer
   *  legs follow their partner, so `moved` can exceed `ids.length`. */
  moveTransactionsToSlate: (ids: number[], slateId: number) =>
    request<{ moved: number; slate_id: number; slate_name: string }>('/finance/transactions/move-slate', {
      method: 'POST',
      body: JSON.stringify({ transaction_ids: ids, slate_id: slateId }),
    }),

  // Budgets
  listBudgets: () => request<FinBudget[]>('/finance/budgets'),
  createBudget: (data: BudgetDraft) =>
    request<{ id: number }>('/finance/budgets', { method: 'POST', body: JSON.stringify(data) }),
  updateBudget: (id: number, data: BudgetPatch) =>
    request('/finance/budgets/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBudget: (id: number) => request('/finance/budgets/' + id, { method: 'DELETE' }),

  // Investments
  listInvestments: () => request<FinInvestment[]>('/finance/investments'),
  createInvestment: (data: InvDraft) =>
    request<{ id: number }>('/finance/investments', { method: 'POST', body: JSON.stringify(data) }),
  updateInvestment: (id: number, data: InvDraft) =>
    request('/finance/investments/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteInvestment: (id: number) => request('/finance/investments/' + id, { method: 'DELETE' }),

  // Virtual savings
  listSavings: (account_id?: number) =>
    request<FinSaving[]>('/finance/savings' + (account_id ? '?account_id=' + account_id : '')),
  createSaving: (data: Partial<FinSaving>) =>
    request<{ id: number }>('/finance/savings', { method: 'POST', body: JSON.stringify(data) }),
  updateSaving: (id: number, data: Partial<FinSaving>) =>
    request('/finance/savings/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSaving: (id: number) => request('/finance/savings/' + id, { method: 'DELETE' }),

  // Card bills
  cardBills: (account_id?: number) =>
    request<FinCardBills[]>('/finance/cards/bills' + (account_id ? '?account_id=' + account_id : '')),

  // Billers / subscriptions
  listBillers: (includeArchived = false) =>
    request<FinBiller[]>('/finance/billers' + (includeArchived ? '?include_archived=true' : '')),
  createBiller: (data: Partial<FinBiller>) =>
    request<{ id: number }>('/finance/billers', { method: 'POST', body: JSON.stringify(data) }),
  updateBiller: (id: number, data: Partial<FinBiller>) =>
    request('/finance/billers/' + id, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBiller: (id: number) => request('/finance/billers/' + id, { method: 'DELETE' }),
  /** Record mode (default) posts a txn; attach mode (attach_txn_ids) links
   *  existing txns and posts nothing. already_paid=true = cycle recorded before. */
  /** due_date: the cycle shown, so a second tap can't pay the next one too. */
  payBiller: (
    id: number,
    data?: { paid_date?: string; due_date?: string; amount?: number; attach_txn_ids?: number[]; done?: boolean },
  ) =>
    request<{
      status: string;
      txn_id: number;
      already_paid: boolean;
      next_due_date: string;
      in_parts?: boolean;
      done?: boolean;
      so_far?: number;
    }>('/finance/billers/' + id + '/pay', { method: 'POST', body: JSON.stringify(data || {}) }),
  listBillerPayments: (id: number) => request<FinBillerPayment[]>('/finance/billers/' + id + '/payments'),
  /** Undo one recorded cycle: it's due again; its transactions stay. With
   *  txnId, take only that payment out of a bill paid in parts. */
  unlinkBillerPayment: (id: number, paymentId: number, txnId?: number) =>
    request<{ status: string; next_due_date: string }>(
      '/finance/billers/' + id + '/payments/' + paymentId + (txnId ? '?txn_id=' + txnId : ''),
      { method: 'DELETE' },
    ),
  /** Paid in parts: finish the open bill (or due_date's) at what's in it;
   *  done=false reopens the latest bill. */
  markBillerDone: (id: number, data?: { due_date?: string; done?: boolean }) =>
    request<{ status: string; already_done?: boolean; next_due_date: string; amount?: number }>(
      '/finance/billers/' + id + '/done',
      { method: 'POST', body: JSON.stringify(data || {}) },
    ),
  /** Things paid (or received) monthly that aren't recurring items yet. */
  recurringSuggestions: () => request<FinRecurringSuggestion[]>('/finance/billers/suggestions'),
  dismissRecurringSuggestion: (key: string) =>
    request('/finance/billers/suggestions/dismiss', { method: 'POST', body: JSON.stringify({ key }) }),
  listBillerAlerts: (unseenOnly = false) =>
    request<FinBillerAlert[]>('/finance/billers/alerts' + (unseenOnly ? '?unseen=true' : '')),
  markBillerAlertSeen: (id: number) => request('/finance/billers/alerts/' + id + '/seen', { method: 'POST' }),

  // Overview
  overview: () =>
    request<{
      net_worth: number;
      total_assets: number;
      total_liabilities: number;
      investments_total: number;
      money_lent_total: number;
      month_income: number;
      month_expense: number;
      month_savings: number;
      month_recurring_invest: number;
      accounts: { account_id: number; name: string; type: string; balance: number; color: string }[];
      top_expense_categories: { id: number | null; name: string; color: string; amount: number }[];
      daily_trend: { date: string; income: number; expense: number }[];
      upcoming_bills: {
        id: number;
        name: string;
        amount: number;
        due_date: string;
        account_name: string | null;
        kind: BillerKind;
        auto_renew: boolean;
      }[];
      investments_breakdown: { type: string; amount: number }[];
      investment_assets?: { id: number; name: string; type: string; amount: number }[];
      lends_breakdown?: { id: number; borrower: string; description: string; outstanding: number }[];
      money_owed_total?: number;
      owed_breakdown?: { person: string; amount: number }[];
    }>('/finance/overview'),

  /** Finance → Analytics for a month (YYYY-MM; default this month). */
  analytics: (month?: string) => request<FinAnalytics>('/finance/analytics' + (month ? '?month=' + month : '')),
  analyticsCategory: (categoryId: number, month?: string) =>
    request<FinAnalyticsCategory>(
      '/finance/analytics/category?category_id=' + categoryId + (month ? '&month=' + month : ''),
    ),

  networthHistory: () =>
    request<{ date: string; assets: number; liabilities: number; net_worth: number }[]>('/finance/networth/history'),
  takeSnapshot: () =>
    request<{ date: string; assets: number; liabilities: number; net_worth: number }>('/finance/networth/snapshot', {
      method: 'POST',
    }),

  // Export URLs (download via authFetch + blob)
  exportUrl: (kind: 'transactions' | 'budgets' | 'networth') => '/finance/export/' + kind + '.csv',
};

// --- Themes (AI-generated M3 palettes) ---
export interface ThemeSeedsApi {
  primary: string;
  secondary: string;
  tertiary: string;
  neutral?: string;
}

export interface UserTheme {
  id: number;
  name: string;
  seeds: ThemeSeedsApi;
  prompt: string;
  is_active: boolean;
  created_at: string;
}

export const themes = {
  list: () => request<UserTheme[]>('/themes'),
  active: () => request<UserTheme | null>('/themes/active'),
  generate: (prompt: string) =>
    request<UserTheme>('/themes/generate', {
      method: 'POST',
      body: JSON.stringify({ prompt }),
    }),
  delete: (id: number) => request('/themes/' + id, { method: 'DELETE' }),
  activate: (id: number) => request<UserTheme>('/themes/' + id + '/activate', { method: 'POST' }),
  deactivate: () => request<unknown>('/themes/deactivate', { method: 'POST' }),
};

// --- Insights (cross-module correlation engine) ---
export type InsightWindow = '1w' | '2w' | '1m' | '6m' | '1y';

export interface Insight {
  id: number;
  window_key: InsightWindow;
  kind: string;
  title: string;
  body: string;
  score: number;
  evidence: Record<string, Json>;
  pinned: boolean;
  generated_at: string;
}

export const insights = {
  list: (window?: InsightWindow) => request<Insight[]>('/insights' + (window ? '?window=' + window : '')),
  run: (window: InsightWindow) =>
    request<{ window: InsightWindow; generated: number }>('/insights/run?window=' + window, { method: 'POST' }),
  pin: (id: number) => request('/insights/' + id + '/pin', { method: 'POST' }),
  unpin: (id: number) => request('/insights/' + id + '/unpin', { method: 'POST' }),
  dismiss: (id: number) => request('/insights/' + id + '/dismiss', { method: 'POST' }),
};

// --- Time-travel (semantic event lookup over user history) ---
export interface TimeTravelHit {
  type: 'journal' | 'memo' | 'note' | 'transaction' | 'media';
  id: number;
  date: string;
  title: string;
  excerpt: string;
}

// time_travel is exposed indirectly through the AI palette; this endpoint
// gives the Insights UI a direct path for the "when was the last time…?"
// search box without spinning up a chat round.
export const timeTravel = {
  search: (q: string, opts?: { types?: string[]; date_from?: string; date_to?: string; limit?: number }) => {
    const params = new URLSearchParams({ q });
    if (opts?.date_from) params.set('from', opts.date_from);
    if (opts?.date_to) params.set('to', opts.date_to);
    if (opts?.limit) params.set('limit', String(opts.limit));
    if (opts?.types?.length) params.set('types', opts.types.join(','));
    return request<{ items: TimeTravelHit[]; count: number; query: string }>('/time-travel?' + params.toString());
  },
};

// --- Universal search ---
export interface SearchHit {
  type: string;
  id: number;
  title: string;
  snippet?: string;
  subtitle?: string;
  route?: string;
}

export const search = {
  query: (q: string) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    return request<{ results: SearchHit[] }>('/search' + (params.toString() ? '?' + params.toString() : ''));
  },
};

// --- AI ---

export interface AIToolMeta {
  kind: string;
  /** Server-written past-tense line ("Deleted event entry"), for kinds the client doesn't name itself. */
  label?: string;
  id?: number;
  title?: string;
  route?: string;
}

export interface AIToolResult {
  name: string;
  ok: boolean;
  error?: string;
  meta?: AIToolMeta;
}

export interface AIContentPart {
  text?: string;
  functionCall?: Json;
  functionResponse?: Json;
}

export interface AIContent {
  role: string;
  parts: AIContentPart[];
}

export type AIEvent =
  | { type: 'delta'; data: { text?: string } }
  | { type: 'tool_call'; data: { name: string; args?: Json } }
  | { type: 'tool_result'; data: AIToolResult }
  | { type: 'error'; data: { message?: string } }
  | { type: 'done'; data: { history?: AIContent[]; text?: string; truncated?: boolean } };

export type AIEventType = AIEvent['type'];

export interface AISessionMeta {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface AISession {
  id: number;
  title: string;
  // messages is the persisted history (genai.Content shape) — opaque to UI
  // except for extracting text from each part to render the transcript.
  messages: AIContent[];
  created_at: string;
  updated_at: string;
}

export const ai = {
  status: () => request<{ enabled: boolean; model?: string }>('/ai/status'),

  listSessions: () => request<AISessionMeta[]>('/ai/sessions'),
  getSession: (id: number) => request<AISession>('/ai/sessions/' + id),
  createSession: () => request<{ id: number }>('/ai/sessions', { method: 'POST' }),
  deleteSession: (id: number) => request('/ai/sessions/' + id, { method: 'DELETE' }),

  // adoptSession promotes a one-shot palette exchange into a real
  // chat session so the user can keep talking from the sidebar with
  // full prior context (tool calls and all).
  adoptSession: (history: unknown[], title?: string) =>
    request<{ id: number }>('/ai/sessions/adopt', {
      method: 'POST',
      body: JSON.stringify({ history, title }),
    }),

  // chat opens an SSE stream against /ai/chat. onEvent fires for every
  // parsed event; the returned promise resolves when the stream ends.
  // Aborting via the AbortSignal cleanly closes the connection.
  chat: async (
    body: { session_id?: number; message: string; mode: 'palette' | 'chat' },
    onEvent: (ev: AIEvent) => void,
    signal?: AbortSignal,
  ): Promise<void> => {
    const resp = await authFetch('/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify(body),
      signal,
    });
    if (!resp.ok) {
      let detail = '';
      try {
        detail = (await resp.json()).error;
      } catch {
        /* ignore */
      }
      throw new Error(detail || `AI request failed: ${resp.status}`);
    }
    if (!resp.body) throw new Error('No stream');
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      // SSE frames are separated by a blank line (\n\n).
      let idx;
      while ((idx = buffer.indexOf('\n\n')) >= 0) {
        const frame = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        const ev = parseSSEFrame(frame);
        if (ev) onEvent(ev);
      }
    }
  },
};

function parseSSEFrame(frame: string): AIEvent | null {
  let event = 'message';
  let data = '';
  for (const line of frame.split('\n')) {
    if (line.startsWith('event: ')) event = line.slice(7).trim();
    else if (line.startsWith('data: ')) data += (data ? '\n' : '') + line.slice(6);
  }
  if (!data) return null;
  try {
    return { type: event as AIEventType, data: JSON.parse(data) };
  } catch {
    return null;
  }
}
