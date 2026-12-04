// Central query-key factory. One source of truth for every cached resource,
// shared by the per-resource hook modules and the InvalidateBridge.
//
// Convention: the first element is the resource root (e.g. 'tasks'). Calling
// `queryClient.invalidateQueries({ queryKey: qk.tasks.all })` matches every
// sub-key by prefix, so invalidating a root refreshes its lists, details,
// and derived queries in one shot.

export const qk = {
  planner: {
    all: ['planner'] as const,
    range: (from: string, to: string) => ['planner', 'range', from, to] as const,
  },
  tasks: {
    all: ['tasks'] as const,
    list: (params?: unknown) => ['tasks', 'list', params ?? {}] as const,
    detail: (id: number) => ['tasks', 'detail', id] as const,
    subtasks: (id: number) => ['tasks', 'subtasks', id] as const,
    missed: (date: string) => ['tasks', 'missed', date] as const,
    /** The Archive of one list (id) or of every task ('all'). */
    archiveCount: (scope: number | 'all') => ['tasks', 'archive', 'count', scope] as const,
    archive: (scope: number | 'all') => ['tasks', 'archive', 'pages', scope] as const,
    history: (id: number) => ['tasks', 'history', id] as const,
    events: (id: number) => ['tasks', 'events', id] as const,
    reminders: (id: number) => ['tasks', 'reminders', id] as const,
    attachments: (id: number) => ['tasks', 'attachments', id] as const,
  },
  // Under 'tasks' on purpose: a day's plans embed their tasks, so every
  // task invalidation refreshes them too.
  plans: {
    all: ['tasks', 'plans'] as const,
    list: () => ['tasks', 'plans', 'list'] as const,
    day: (date: string) => ['tasks', 'plans', 'day', date] as const,
    candidates: (id: number, date: string) => ['tasks', 'plans', 'candidates', id, date] as const,
  },
  reminders: {
    all: ['reminders'] as const,
    list: (params?: unknown) => ['reminders', 'list', params ?? {}] as const,
    detail: (id: number) => ['reminders', 'detail', id] as const,
    recent: (limit = 30, offset = 0) => ['reminders', 'recent', limit, offset] as const,
  },
  taskLists: {
    all: ['taskLists'] as const,
    list: () => ['taskLists', 'list'] as const,
  },
  habits: {
    all: ['habits'] as const,
    list: () => ['habits', 'list'] as const,
    status: (date: string) => ['habits', 'status', date] as const,
    periodStatus: (date: string) => ['habits', 'periodStatus', date] as const,
    recentLogs: (days: number) => ['habits', 'recentLogs', days] as const,
    logRange: (from: string, to: string) => ['habits', 'logRange', from, to] as const,
    logs: (id: number, days: number) => ['habits', 'logs', id, days] as const,
  },
  events: {
    all: ['events'] as const,
    list: (params?: unknown) => ['events', 'list', params ?? {}] as const,
    detail: (id: number) => ['events', 'detail', id] as const,
    entries: (id: number, params?: unknown) => ['events', 'entries', id, params ?? {}] as const,
    trends: (id: number) => ['events', 'trends', id] as const,
    day: (date: string) => ['events', 'day', date] as const,
  },
  memos: {
    all: ['memos'] as const,
    list: (params?: unknown) => ['memos', 'list', params ?? {}] as const,
  },
  notes: {
    all: ['notes'] as const,
    list: (params?: unknown) => ['notes', 'list', params ?? {}] as const,
    detail: (id: number) => ['notes', 'detail', id] as const,
    folders: () => ['notes', 'folders'] as const,
  },
  thinking: {
    all: ['thinking'] as const,
    projects: () => ['thinking', 'projects'] as const,
    project: (id: number) => ['thinking', 'project', id] as const,
    events: (id: number) => ['thinking', 'card-events', id] as const,
  },
  journal: {
    all: ['journal'] as const,
    list: () => ['journal', 'list'] as const,
    entry: (date: string) => ['journal', 'entry', date] as const,
    weeks: () => ['journal', 'weeks'] as const,
    week: (year: number, week: number) => ['journal', 'week', year, week] as const,
    weekSummary: (year: number, week: number) => ['journal', 'weekSummary', year, week] as const,
  },
  media: {
    all: ['media'] as const,
    list: (params?: unknown) => ['media', 'list', params ?? {}] as const,
    events: (id: number) => ['media', 'events', id] as const,
  },
  bookmarks: {
    all: ['bookmarks'] as const,
    list: (params?: unknown) => ['bookmarks', 'list', params ?? {}] as const,
  },
  tags: {
    all: ['tags'] as const,
    list: () => ['tags', 'list'] as const,
    detail: (tag: string) => ['tags', 'detail', tag] as const,
  },
  analytics: {
    all: ['analytics'] as const,
    get: () => ['analytics', 'get'] as const,
  },
  finance: {
    all: ['finance'] as const,
    accounts: () => ['finance', 'accounts'] as const,
    categories: (kind?: string) => ['finance', 'categories', kind ?? 'all'] as const,
    transactions: (params?: unknown) => ['finance', 'transactions', params ?? {}] as const,
    lends: () => ['finance', 'lends'] as const,
    // Under the lends prefix so invalidating lends refreshes people + pickers too.
    lendPeople: () => ['finance', 'lends', 'people'] as const,
    lendCandidates: (kind: string, q: string, accountId: number) =>
      ['finance', 'lends', 'candidates', kind, q, accountId] as const,
    budgets: () => ['finance', 'budgets'] as const,
    slates: () => ['finance', 'slates'] as const,
    investments: () => ['finance', 'investments'] as const,
    savings: (accountId?: number) => ['finance', 'savings', accountId ?? 'all'] as const,
    cardBills: () => ['finance', 'cardBills'] as const,
    billers: (includeArchived?: boolean) => ['finance', 'billers', !!includeArchived] as const,
    billerPayments: (id: number) => ['finance', 'billerPayments', id] as const,
    billerAlerts: (unseenOnly?: boolean) => ['finance', 'billerAlerts', !!unseenOnly] as const,
    overview: () => ['finance', 'overview'] as const,
    // Under the overview prefix: whatever refreshes the overview refreshes it.
    analytics: (month: string) => ['finance', 'overview', 'analytics', month] as const,
    analyticsCategory: (month: string, id: number) =>
      ['finance', 'overview', 'analytics', month, 'category', id] as const,
    networthHistory: () => ['finance', 'networthHistory'] as const,
  },
  insights: {
    all: ['insights'] as const,
    list: (window?: string) => ['insights', 'list', window ?? 'all'] as const,
  },
  connectedApps: {
    all: ['connected-apps'] as const,
    groups: ['connected-apps', 'groups'] as const,
    activity: (id: string, all: boolean) => ['connected-apps', 'activity', id, all ? 'all' : 'changes'] as const,
  },
  themes: {
    all: ['themes'] as const,
    list: () => ['themes', 'list'] as const,
    active: () => ['themes', 'active'] as const,
  },
  ai: {
    all: ['ai'] as const,
    status: () => ['ai', 'status'] as const,
    sessions: () => ['ai', 'sessions'] as const,
    session: (id: number) => ['ai', 'session', id] as const,
  },
} as const;

// Resource roots used by the InvalidateBridge for prefix matching.
export type ResourceRoot = keyof typeof qk;
