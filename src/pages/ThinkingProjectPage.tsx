import { useEffect, useLayoutEffect, useMemo, useState, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { formatDistanceToNow } from 'date-fns';
import {
  ArrowLeft,
  Plus,
  Sparkles,
  Trash2,
  RefreshCw,
  ChevronRight,
  ChevronDown,
  X,
  Check,
  MessageSquare,
  Edit3,
  Save,
  Link2,
  FileText,
  Hash,
  CircleHelp,
  Lightbulb,
  NotebookPen,
  CheckCircle2,
  Zap,
  Quote,
  AlertTriangle,
  Target,
  CheckSquare,
  type LucideIcon,
} from '@/components/ui/icons';
import { HuePill, hueVar } from '@/components/ui/hue-pill';

import PageShell from '@/components/PageShell';
import { M3CookieLoader } from '@/components/ui/shapes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQueryClient } from '@tanstack/react-query';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  thinking,
  type ThinkingCard,
  type ThinkingKind,
  type ThinkingCardEvent,
  type ThinkingConnection,
  type ThinkingRelation,
  type ThinkingEnrichment,
} from '@/api';
import { useThinkingProject } from '@/queries/thinking';
import { qk } from '@/queries/keys';
import { confirmDialog } from '@/lib/confirm';

const KINDS: ThinkingKind[] = [
  'note',
  'entity',
  'question',
  'idea',
  'reflection',
  'claim',
  'fact',
  'hypothesis',
  'evidence',
  'contradiction',
  'decision',
  'todo',
];

const RELATIONS: ThinkingRelation[] = [
  'supports',
  'contradicts',
  'extends',
  'depends_on',
  'refines',
  'fixes',
  'refs',
  'points',
  'questions',
  'exemplifies',
  'generalizes',
  'related',
];

// Kind glyph + hue (mirrors Android `kindIcon`/`kindHue`): the filter chips
// and the card's kind badge are recognised by shape and colour. null = a
// neutral kind (note, todo) that takes the theme's quiet tone.
const KIND_ICON: Record<ThinkingKind, LucideIcon> = {
  note: FileText,
  entity: Hash,
  question: CircleHelp,
  idea: Lightbulb,
  reflection: NotebookPen,
  claim: MessageSquare,
  fact: CheckCircle2,
  hypothesis: Zap,
  evidence: Quote,
  contradiction: AlertTriangle,
  decision: Target,
  todo: CheckSquare,
};
const KIND_HUE: Record<ThinkingKind, string | null> = {
  note: null,
  entity: '#7A8794',
  question: '#3F7FE0',
  idea: '#E3A21A',
  reflection: '#E0567B',
  claim: '#C7743B',
  fact: '#4C9A5B',
  hypothesis: '#8B6FD6',
  evidence: '#4C9A5B',
  contradiction: '#D9534F',
  decision: '#2E9E8F',
  todo: null,
};
// Soft tinted badge for a kind: wash of its hue, ink mixed toward on-surface.
const kindBadge =
  'bg-[color-mix(in_oklab,var(--hue)_16%,transparent)] text-[color-mix(in_oklab,var(--hue)_75%,hsl(var(--on-surface)))]';
const kindStyle = (k: ThinkingKind) => hueVar(KIND_HUE[k] ?? 'hsl(var(--on-surface-variant))');

const CARD_SURFACE = 'rounded-2xl bg-[hsl(var(--surface-container-low))]';
const THREAD_TEXTAREA_SIZE = 'max-h-[100px] overflow-y-auto overscroll-contain';

// Local cache of stale-banner dismissals so reloading doesn't keep
// nagging the user about the same un-synthesized cards.
const STALE_DISMISS_KEY = (pid: number, changedAt: string) => `sajni:thinking:stale-dismissed:${pid}:${changedAt}`;

export default function ThinkingProjectPage() {
  const { id } = useParams<{ id: string }>();
  const pid = Number(id);
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const qc = useQueryClient();
  const { data: projectData, isLoading: loading } = useThinkingProject(pid, Number.isFinite(pid));
  const project = projectData?.project ?? null;
  const cards = useMemo(() => projectData?.cards ?? [], [projectData?.cards]);
  const [draft, setDraft] = useState('');
  const [kind, setKind] = useState<ThinkingKind>('note');
  // Tracks whether the user has manually chosen the kind for the
  // current draft. If false, auto-categorize is free to silently flip
  // the Select to its latest suggestion as the user types.
  const userPickedKind = useRef(false);
  // Render-time mirror of userPickedKind (the "auto" hint reads it in JSX, and
  // the React Compiler forbids reading a ref during render). The ref stays the
  // source of truth for the async classify guards which need the live value.
  const [userPickedKindState, setUserPickedKindState] = useState(false);
  // Visible AI work: the kind classifier while typing, and server-side
  // enrichment for cards just added / re-enriched (cleared once it lands).
  const [classifying, setClassifying] = useState(false);
  const classifySeq = useRef(0);
  // The draft text the current kind was classified from.
  const classifiedFor = useRef<string | null>(null);
  const [autoPicked, setAutoPicked] = useState(false);
  const [enrichingIds, setEnrichingIds] = useState<Set<number>>(new Set());
  const [activeKinds, setActiveKinds] = useState<Set<ThinkingKind>>(new Set());
  const [adding, setAdding] = useState(false);
  const [openCardId, setOpenCardId] = useState<number | null>(null);
  const [threadJumpToken, setThreadJumpToken] = useState(0);
  const [changingCardId, setChangingCardId] = useState<number | null>(null);
  const [synthesisOpen, setSynthesisOpen] = useState(true);
  const [synthesizing, setSynthesizing] = useState(false);
  const [dismissedAt, setDismissedAt] = useState<string | null>(null);

  // Card writes go through thinkingApi (project-scoped editor); this refreshes
  // the cached project + cards after each mutation, including the delayed poll
  // for async server-side enrichment.
  const load = useCallback(() => {
    return qc.invalidateQueries({ queryKey: qk.thinking.project(pid) });
  }, [qc, pid]);

  // Enrichment runs server-side after a write: mark the card as being read
  // and poll a few times until its enrichment lands (or give up quietly).
  const watchEnrichment = (cid: number) => {
    const before = qc
      .getQueryData<{ cards?: { id: number; ai_enrichment?: unknown; updated_at?: string }[] }>(
        qk.thinking.project(pid),
      )
      ?.cards?.find((c) => c.id === cid)?.ai_enrichment;
    setEnrichingIds((prev) => new Set(prev).add(cid));
    const done = () =>
      setEnrichingIds((prev) => {
        const next = new Set(prev);
        next.delete(cid);
        return next;
      });
    const tick = async (tries: number) => {
      await load();
      const card = qc
        .getQueryData<{ cards?: { id: number; ai_enrichment?: unknown }[] }>(qk.thinking.project(pid))
        ?.cards?.find((c) => c.id === cid);
      const landed = !card || (card.ai_enrichment && JSON.stringify(card.ai_enrichment) !== JSON.stringify(before));
      if (landed || tries >= 6) done();
      else setTimeout(() => void tick(tries + 1), 2500);
    };
    setTimeout(() => void tick(1), 2500);
  };

  const staleDismissed = useMemo(() => {
    if (!project?.context_updated_at) return false;
    if (dismissedAt === project.context_updated_at) return true;
    try {
      return localStorage.getItem(STALE_DISMISS_KEY(pid, project.context_updated_at)) === '1';
    } catch {
      return false;
    }
  }, [pid, project, dismissedAt]);

  // Auto-categorize: debounce draft text, hit the classifier, silently
  // flip Select unless the user manually changed it. Skip empty drafts
  // and very short ones (< 12 chars) to save tokens.
  useEffect(() => {
    if (userPickedKind.current) return;
    if (draft.trim().length < 12) return;
    const t = setTimeout(() => {
      const seq = ++classifySeq.current;
      setClassifying(true);
      const p = thinking
        .classify(draft)
        .then((r) => r.kind)
        .catch(() => null);
      p.then((k) => {
        if (k && !userPickedKind.current) {
          setKind(k);
          setAutoPicked(true);
          classifiedFor.current = draft.trim();
        }
        if (seq === classifySeq.current) setClassifying(false);
      });
    }, 600);
    return () => clearTimeout(t);
  }, [draft]);

  useEffect(() => {
    if (openCardId === null) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) setOpenCardId(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [openCardId]);

  const onUserPickKind = (v: ThinkingKind) => {
    userPickedKind.current = true;
    setUserPickedKindState(true);
    setKind(v);
  };

  const addCard = async () => {
    const text = draft.trim();
    if (!text) return;
    setAdding(true);
    // If the classifier is still in flight, wait up to 3s for it; if
    // it returns in time AND user hasn't manually picked, use it.
    // Not picked by hand and not yet classified for this exact text (Add
    // beat the typing pause, or a stale guess): ask Sajni now, briefly.
    let finalKind = kind;
    if (!userPickedKind.current && classifiedFor.current !== text) {
      setClassifying(true);
      const guess = await Promise.race<ThinkingKind | null>([
        thinking
          .classify(text)
          .then((r) => r.kind)
          .catch(() => null),
        new Promise<null>((res) => setTimeout(() => res(null), 4000)),
      ]);
      if (guess && !userPickedKind.current) finalKind = guess;
    }
    const created = await thinking.addCard(pid, { kind: finalKind, content: text }).catch((err: unknown) => {
      setAdding(false);
      throw err;
    });
    if (created?.id) watchEnrichment(created.id);
    classifySeq.current++;
    setClassifying(false);
    setDraft('');
    classifiedFor.current = null;
    setAutoPicked(false);
    setKind('note');
    userPickedKind.current = false;
    setUserPickedKindState(false);
    await load().finally(() => setAdding(false));
  };

  const removeCard = async (cid: number) => {
    if (!(await confirmDialog('Delete this card?'))) return;
    await thinking.deleteCard(cid);
    if (openCardId === cid) setOpenCardId(null);
    load();
  };

  const reEnrich = async (cid: number) => {
    await thinking.enrichCard(cid);
    watchEnrichment(cid);
  };

  const saveEnrichment = async (cid: number, next: ThinkingEnrichment) => {
    await thinking.saveEnrichment(cid, next);
    load();
  };

  const synthesize = async () => {
    setSynthesizing(true);
    try {
      await thinking.synthesize(pid);
      await load();
      setDismissedAt(null);
    } catch (err) {
      setSynthesizing(false);
      throw err;
    }
    setSynthesizing(false);
  };

  const updateCardKind = async (cid: number, newKind: ThinkingKind) => {
    await thinking.updateCard(cid, { kind: newKind });
    load();
  };

  const toggleTodo = async (card: ThinkingCard) => {
    const queryKey = qk.thinking.project(pid);
    const nextClosed = card.status !== 'closed';
    const changedAt = new Date().toISOString();
    setChangingCardId(card.id);
    await qc.cancelQueries({ queryKey });
    const previous = qc.getQueryData<Awaited<ReturnType<typeof thinking.getProject>>>(queryKey);
    qc.setQueryData<Awaited<ReturnType<typeof thinking.getProject>>>(
      queryKey,
      (current) =>
        current && {
          ...current,
          cards: current.cards.map((item) =>
            item.id === card.id
              ? {
                  ...item,
                  status: nextClosed ? 'closed' : 'open',
                  closed_at: nextClosed ? changedAt : '',
                  updated_at: changedAt,
                  thread_count: (item.thread_count ?? 0) + 1,
                }
              : item,
          ),
        },
    );
    try {
      await thinking.setCardState(card.id, nextClosed, '');
    } catch {
      if (previous) qc.setQueryData(queryKey, previous);
      toast.error(nextClosed ? 'Could not complete todo' : 'Could not reopen todo');
    }
    setChangingCardId(null);
    void load();
  };

  const kindCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const c of cards) m[c.kind] = (m[c.kind] ?? 0) + 1;
    return m;
  }, [cards]);

  const visibleCards = useMemo(() => {
    if (activeKinds.size === 0) return cards;
    return cards.filter((c) => activeKinds.has(c.kind));
  }, [cards, activeKinds]);

  const openCard = cards.find((c) => c.id === openCardId) || null;

  // User-authored card changes, comments and resolutions can all change the thesis.
  const showStaleBanner = project?.thesis && project.needs_synthesis && !staleDismissed && !synthesizing;

  const dismissStale = () => {
    setDismissedAt(project?.context_updated_at ?? null);
    const key = STALE_DISMISS_KEY(pid, project?.context_updated_at ?? '');
    try {
      localStorage.setItem(key, '1');
    } catch {
      /* noop */
    }
  };

  const toggleKind = (k: ThinkingKind) => {
    setActiveKinds((s) => {
      const next = new Set(s);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  };

  if (loading) return <PageShell title="Projects">Loading…</PageShell>;
  if (!project) return <PageShell title="Not found">Project not found.</PageShell>;

  return (
    <PageShell
      title={project.title}
      leading={
        <Button
          variant="ghost"
          size="icon-sm"
          className="size-11 md:size-9"
          onClick={() => navigate('/projects')}
          aria-label="Back to projects"
        >
          <ArrowLeft className="size-4" />
        </Button>
      }
      actions={
        <Button size="sm" onClick={synthesize} disabled={synthesizing || cards.length < 2}>
          <Sparkles className="mr-1 size-4" />
          {synthesizing ? 'Synthesizing…' : project.thesis ? 'Re-synthesize' : 'Synthesize'}
        </Button>
      }
      contentClassName={`w-full mx-auto px-4 md:px-8 pt-5 md:pt-6 pb-28 md:pb-20 transition-[max-width] duration-[450ms] ease-[cubic-bezier(0.2,0,0,1)] ${openCard ? 'max-w-[100vw]' : 'max-w-6xl'}`}
    >
      <div
        className={`grid items-start transition-[grid-template-columns,gap] duration-400 ease-[cubic-bezier(0.2,0,0,1)] ${openCard ? 'lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-5' : 'lg:grid-cols-[minmax(0,1fr)_0px]'}`}
      >
        <main className="flex min-w-0 flex-col gap-6">
          {project.description && <div className="text-sm text-muted-foreground">{project.description}</div>}

          {showStaleBanner && (
            <div className="flex items-start gap-3 rounded-xl border border-primary/40 bg-[hsl(var(--primary-container)/0.5)] px-4 py-3 text-[hsl(var(--on-primary-container))]">
              <Sparkles className="mt-0.5 size-4 shrink-0" />
              <div className="flex-1 text-sm">
                This project changed since the last synthesis. The thesis may be stale.
              </div>
              <Button size="sm" onClick={synthesize} disabled={synthesizing}>
                Re-synthesize
              </Button>
              <button onClick={dismissStale} className="rounded p-1 hover:bg-foreground/10" title="Dismiss">
                <X className="size-3.5" />
              </button>
            </div>
          )}

          {(project.thesis || (project.gap_questions && project.gap_questions.length > 0)) && (
            <div className={`${CARD_SURFACE} overflow-hidden`}>
              <button
                type="button"
                onClick={() => setSynthesisOpen((open) => !open)}
                aria-expanded={synthesisOpen}
                className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-[hsl(var(--on-surface)/0.04)]"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[hsl(var(--primary-container))] text-[hsl(var(--on-primary-container))]">
                  <Sparkles className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1 text-sm leading-tight font-medium">
                  Synthesis
                  {project.gap_questions?.length > 0 && (
                    <span className="font-normal text-muted-foreground">
                      {', '}
                      {project.gap_questions.length} gap question{project.gap_questions.length === 1 ? '' : 's'}
                    </span>
                  )}
                </span>
                <ChevronDown
                  className={`size-4 shrink-0 text-muted-foreground transition-transform duration-200 ${synthesisOpen ? '' : '-rotate-90'}`}
                />
              </button>
              <AnimatePresence initial={false}>
                {synthesisOpen && (
                  <motion.div
                    initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={reduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.2, 0, 0, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-4 border-t border-[hsl(var(--outline-variant))] p-5">
                      {project.thesis && (
                        <div>
                          <SectionLabel>Thesis</SectionLabel>
                          <div className="prose prose-sm mt-2 max-w-none dark:prose-invert prose-headings:font-serif prose-headings:tracking-tight prose-h1:mb-2 prose-h1:text-base prose-h2:mt-4 prose-h2:mb-1 prose-h2:text-sm prose-p:leading-relaxed">
                            <Markdown remarkPlugins={[remarkGfm]}>{project.thesis}</Markdown>
                          </div>
                        </div>
                      )}
                      {project.thesis && project.gap_questions?.length > 0 && <Separator />}
                      {project.gap_questions && project.gap_questions.length > 0 && (
                        <div>
                          <SectionLabel>Gap Questions</SectionLabel>
                          <ul className="mt-2 space-y-1.5">
                            {project.gap_questions.map((q, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm">
                                <span className="mt-0.5 text-primary">–</span>
                                <span>{q}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Composer */}
          <div className={`${CARD_SURFACE} space-y-3 p-3`}>
            <Textarea
              placeholder="What's on your mind? Sajni picks a kind automatically; override below."
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  addCard();
                }
              }}
              rows={3}
              className="min-h-[88px]"
            />
            <div className="flex items-center gap-2">
              <Select value={kind} onValueChange={(v) => onUserPickKind(v as ThinkingKind)}>
                <SelectTrigger className="h-9 w-40 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {KINDS.map((k) => (
                    <SelectItem key={k} value={k}>
                      <span className="flex items-center gap-2">
                        {(() => {
                          const I = KIND_ICON[k];
                          return (
                            <I
                              className="size-3.5 text-[color-mix(in_oklab,var(--hue)_80%,hsl(var(--on-surface)))]"
                              style={kindStyle(k)}
                            />
                          );
                        })()}
                        {k}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {/* One status slot that takes the free width: its text changes,
              the row never reflows. */}
              <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-xs" aria-live="polite">
                {classifying ? (
                  <>
                    <M3CookieLoader size="xs" tone="primary" />
                    <span className="truncate text-muted-foreground">Sajni is picking a kind…</span>
                  </>
                ) : autoPicked && !userPickedKindState && draft.trim() ? (
                  <>
                    <Sparkles className="size-3 shrink-0 text-primary" />
                    <span className="truncate text-primary">Auto, change anytime</span>
                  </>
                ) : (
                  <span className="hidden truncate text-muted-foreground sm:inline">⌘+Enter to add</span>
                )}
              </span>
              <Button size="sm" onClick={addCard} disabled={!draft.trim() || adding}>
                <Plus className="mr-1 size-4" /> {adding ? (classifying ? 'Picking kind…' : 'Adding…') : 'Add'}
              </Button>
            </div>
          </div>

          {/* Filter chips — equal width grid */}
          {cards.length > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <SectionLabel>Filter</SectionLabel>
                {activeKinds.size > 0 && (
                  <button
                    onClick={() => setActiveKinds(new Set())}
                    className="mono label-kicker inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" /> Clear
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {KINDS.filter((k) => (kindCounts[k] ?? 0) > 0).map((k) => (
                  <HuePill
                    key={k}
                    icon={KIND_ICON[k]}
                    hue={KIND_HUE[k]}
                    selected={activeKinds.has(k)}
                    count={kindCounts[k]}
                    onClick={() => toggleKind(k)}
                    className="capitalize"
                  >
                    {k}
                  </HuePill>
                ))}
              </div>
            </div>
          )}

          {/* Cards list */}
          {visibleCards.length === 0 ? (
            <div className="text-sm text-muted-foreground italic">No cards yet. Drop a thought above.</div>
          ) : (
            <div className="flex flex-col gap-2">
              {visibleCards.map((c) => {
                const connectionCount = c.ai_enrichment?.connections?.length ?? 0;
                const stateLabel =
                  c.kind === 'question'
                    ? c.status === 'closed'
                      ? 'Answered'
                      : 'Open'
                    : c.kind === 'contradiction'
                      ? c.status === 'closed'
                        ? 'Resolved'
                        : 'Open'
                      : null;
                return (
                  <div
                    key={c.id}
                    className={`${CARD_SURFACE} group @container overflow-hidden transition-[background-color,border-color,box-shadow] hover:bg-[hsl(var(--surface-container))] ${openCardId === c.id ? 'border-primary/60 shadow-[var(--m3-elev-1)]' : ''}`}
                  >
                    <div className="grid @min-[40rem]:grid-cols-[minmax(0,1fr)_12rem]">
                      <button
                        type="button"
                        onClick={() => {
                          setThreadJumpToken(0);
                          setOpenCardId(c.id);
                        }}
                        aria-pressed={openCardId === c.id}
                        className="flex min-w-0 items-start p-3 text-left outline-none focus-visible:shadow-[inset_0_0_0_2px_hsl(var(--primary))]"
                      >
                        <div className="grid w-full grid-cols-[6rem_minmax(0,1fr)] items-start gap-2">
                          <span
                            style={kindStyle(c.kind)}
                            className={`inline-flex items-center justify-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium capitalize ${kindBadge}`}
                          >
                            {(() => {
                              const I = KIND_ICON[c.kind];
                              return <I className="size-3 shrink-0" aria-hidden />;
                            })()}
                            {c.kind}
                          </span>
                          <div
                            className={`grid min-w-0 gap-2 ${c.ai_enrichment?.summary ? '@min-[50rem]:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] @min-[50rem]:gap-5' : ''}`}
                          >
                            <div className="prose prose-sm max-w-none min-w-0 break-words dark:prose-invert">
                              <Markdown remarkPlugins={[remarkGfm]}>{c.content}</Markdown>
                            </div>
                            {enrichingIds.has(c.id) ? (
                              <span
                                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
                                aria-live="polite"
                              >
                                <M3CookieLoader size="xs" tone="primary" /> Sajni is reading this card…
                              </span>
                            ) : (
                              c.ai_enrichment?.summary && (
                                <div className="min-w-0 border-t-2 border-primary/40 pt-2 text-xs text-foreground/60 italic @min-[50rem]:border-t-0 @min-[50rem]:border-l-2 @min-[50rem]:pt-0 @min-[50rem]:pl-3">
                                  <span className="line-clamp-3">{c.ai_enrichment.summary}</span>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      </button>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border px-3 py-2 @min-[40rem]:flex-col @min-[40rem]:items-stretch @min-[40rem]:justify-center @min-[40rem]:gap-1 @min-[40rem]:border-t-0 @min-[40rem]:border-l">
                        <div className="flex items-center gap-2">
                          {c.kind === 'todo' && (
                            <TodoToggle
                              complete={c.status === 'closed'}
                              disabled={changingCardId !== null}
                              reduceMotion={Boolean(reduceMotion)}
                              onToggle={() => void toggleTodo(c)}
                            />
                          )}
                          {stateLabel && (
                            <span
                              className={`inline-flex h-8 items-center rounded-full px-2 text-xs font-medium ${c.status === 'closed' ? 'bg-[hsl(var(--primary-container))] text-[hsl(var(--on-primary-container))]' : 'bg-[hsl(var(--surface-container-highest))] text-muted-foreground'}`}
                            >
                              {stateLabel}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setOpenCardId(c.id);
                              setThreadJumpToken((token) => token + 1);
                            }}
                            className="inline-flex min-h-11 items-center gap-1 rounded-lg text-xs font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                            aria-label={`Open thread for ${c.kind} card, ${c.thread_count ?? 0} entries`}
                          >
                            <MessageSquare className="size-3.5 shrink-0" />
                            <span>Thread {c.thread_count ?? 0}</span>
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                          {connectionCount > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Link2 className="size-3.5 shrink-0" />
                              {connectionCount} link{connectionCount === 1 ? '' : 's'}
                            </span>
                          )}
                          <span>Updated {formatDistanceToNow(new Date(c.updated_at), { addSuffix: true })}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>

        <AnimatePresence initial={false}>
          {openCard && (
            <motion.aside
              key="card-sidebar"
              initial={reduceMotion ? false : { opacity: 0, x: 56 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 40 }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
              className="fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+68px)] bottom-0 z-50 overflow-hidden bg-background px-3 pb-3 md:left-[var(--nav-inset,0px)] lg:sticky lg:inset-auto lg:top-16 lg:z-auto lg:h-[calc(100dvh-5rem)] lg:bg-transparent lg:px-0 lg:pb-0"
            >
              <div className="h-full overflow-hidden rounded-[28px] bg-[hsl(var(--surface-container-low))] shadow-[var(--m3-elev-2)]">
                <CardDetail
                  key={openCard.id}
                  card={openCard}
                  threadJumpToken={threadJumpToken}
                  siblings={cards}
                  onClose={() => {
                    setThreadJumpToken(0);
                    setOpenCardId(null);
                  }}
                  onJump={(id) => {
                    setThreadJumpToken(0);
                    setOpenCardId(id);
                  }}
                  onToggleTodo={() => void toggleTodo(openCard)}
                  todoBusy={changingCardId !== null}
                  onReEnrich={() => reEnrich(openCard.id)}
                  onDelete={() => removeCard(openCard.id)}
                  onSaveEnrichment={(next) => saveEnrichment(openCard.id, next)}
                  onChangeKind={(k) => updateCardKind(openCard.id, k)}
                  onActivity={load}
                />
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </PageShell>
  );
}

// ─── Reusable bits ──────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="mono label-kicker text-xs text-muted-foreground">{children}</div>;
}

function TodoToggle({
  complete,
  disabled,
  reduceMotion,
  onToggle,
}: {
  complete: boolean;
  disabled: boolean;
  reduceMotion: boolean;
  onToggle: () => void;
}) {
  const label = complete ? 'Done, reopen to-do' : 'Open, mark to-do done';
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={complete}
      aria-label={label}
      title={label}
      className="relative grid size-11 shrink-0 place-items-center rounded-[18px] transition-transform duration-150 ease-[cubic-bezier(0.2,0,0,1)] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.96] disabled:cursor-wait disabled:opacity-60"
    >
      <span
        className="relative grid size-8 place-items-center overflow-hidden rounded-[12px] bg-[hsl(var(--surface-container-highest))]"
        style={{ boxShadow: complete ? 'none' : 'inset 0 0 0 2px hsl(var(--primary))' }}
      >
        <AnimatePresence initial={false}>
          {complete && (
            <motion.span
              key="fill"
              className="absolute inset-0 rounded-[12px] bg-primary"
              initial={reduceMotion ? false : { opacity: 0, scale: 0.75 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.86 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.2, 0, 0, 1] }}
            />
          )}
        </AnimatePresence>
        <AnimatePresence initial={false}>
          {complete && (
            <motion.span
              key="check"
              className="relative z-10 inline-flex text-primary-foreground"
              initial={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.2, 0, 0, 1] }}
            >
              <Check className="size-3.5" strokeWidth={3} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </button>
  );
}

function Section({
  title,
  action,
  children,
  sectionRef,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  sectionRef?: React.Ref<HTMLDivElement>;
}) {
  return (
    <div ref={sectionRef} className="space-y-1.5">
      <div className="flex items-center justify-between">
        <SectionLabel>{title}</SectionLabel>
        {action}
      </div>
      <div className="text-sm leading-relaxed">{children}</div>
    </div>
  );
}

function CardDetail({
  card,
  threadJumpToken,
  siblings,
  onClose,
  onJump,
  onToggleTodo,
  todoBusy,
  onReEnrich,
  onDelete,
  onSaveEnrichment,
  onChangeKind,
  onActivity,
}: {
  card: ThinkingCard;
  threadJumpToken: number;
  siblings: ThinkingCard[];
  onClose: () => void;
  onJump: (id: number) => void;
  onToggleTodo: () => void;
  todoBusy: boolean;
  onReEnrich: () => void;
  onDelete: () => void;
  onSaveEnrichment: (next: ThinkingEnrichment) => void;
  onChangeKind: (k: ThinkingKind) => void;
  onActivity: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const qc = useQueryClient();
  const detailScrollRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!threadJumpToken || !detailScrollRef.current || !threadRef.current) return;
    const scroll = detailScrollRef.current;
    scroll.scrollTop += threadRef.current.getBoundingClientRect().top - scroll.getBoundingClientRect().top - 12;
  }, [threadJumpToken]);
  const {
    data: events = [],
    isLoading: eventsLoading,
    isError: eventsError,
    refetch: refetchEvents,
  } = useQuery({
    queryKey: qk.thinking.events(card.id),
    queryFn: () => thinking.cardEvents(card.id),
  });
  const [comment, setComment] = useState('');
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [editingEventBody, setEditingEventBody] = useState('');
  const [closingComment, setClosingComment] = useState('');
  const [showCloseForm, setShowCloseForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const refreshActivity = async () => {
    await qc.invalidateQueries({ queryKey: qk.thinking.events(card.id) });
    onActivity();
  };
  const postComment = async () => {
    if (!comment.trim()) return;
    setBusy(true);
    try {
      await thinking.commentOnCard(card.id, comment.trim());
      setComment('');
      await refreshActivity();
    } catch {
      toast.error('Could not post comment');
    }
    setBusy(false);
  };
  const startCommentEdit = (id: number, body: string) => {
    setEditingEventId(id);
    setEditingEventBody(body);
  };
  const cancelCommentEdit = () => {
    setEditingEventId(null);
    setEditingEventBody('');
  };
  const saveCommentEdit = async () => {
    if (editingEventId === null || !editingEventBody.trim()) return;
    setBusy(true);
    try {
      await thinking.updateCardComment(card.id, editingEventId, editingEventBody.trim());
      cancelCommentEdit();
      await refreshActivity();
    } catch {
      toast.error('Could not update comment');
    }
    setBusy(false);
  };
  const deleteComment = async (eventID: number) => {
    if (!(await confirmDialog('Delete this comment?'))) return;
    setBusy(true);
    const queryKey = qk.thinking.events(card.id);
    await qc.cancelQueries({ queryKey });
    const previousEvents = qc.getQueryData<ThinkingCardEvent[]>(queryKey) ?? events;
    qc.setQueryData<ThinkingCardEvent[]>(
      queryKey,
      previousEvents.filter((event) => event.id !== eventID),
    );
    if (editingEventId === eventID) cancelCommentEdit();
    try {
      await thinking.deleteCardComment(card.id, eventID);
      onActivity();
    } catch {
      qc.setQueryData(queryKey, previousEvents);
      toast.error('Could not delete comment');
    }
    setBusy(false);
  };
  const changeState = async (closed: boolean) => {
    if (closed && (card.kind === 'question' || card.kind === 'contradiction') && !closingComment.trim()) return;
    setBusy(true);
    const closing = closed ? closingComment.trim() : '';
    const failed = closed
      ? card.kind === 'question'
        ? 'Could not mark question answered'
        : 'Could not resolve contradiction'
      : 'Could not reopen card';
    try {
      await thinking.setCardState(card.id, closed, closing);
      setClosingComment('');
      setShowCloseForm(false);
      await refreshActivity();
    } catch {
      toast.error(failed);
    }
    setBusy(false);
  };
  const e: ThinkingEnrichment = card.ai_enrichment || {};
  const hasAny =
    !!e.summary ||
    (e.implications?.length ?? 0) > 0 ||
    (e.questions_raised?.length ?? 0) > 0 ||
    (e.connections?.length ?? 0) > 0;

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ThinkingEnrichment>(e);

  const startEdit = () => {
    setDraft({
      summary: e.summary ?? '',
      implications: [...(e.implications ?? [])],
      questions_raised: [...(e.questions_raised ?? [])],
      connections: [...(e.connections ?? [])],
      confidence: e.confidence,
    });
    setEditing(true);
  };
  const cancelEdit = () => setEditing(false);
  const saveEdit = () => {
    onSaveEnrichment(draft);
    setEditing(false);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="space-y-2 border-b border-[hsl(var(--outline-variant))] px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Select
              value={card.kind}
              onValueChange={(v) => onChangeKind(v as ThinkingKind)}
              disabled={card.status === 'closed'}
            >
              <SelectTrigger className="label-kicker h-8 w-auto rounded-full text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {KINDS.map((k) => (
                  <SelectItem key={k} value={k}>
                    {k}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="label-kicker text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(card.created_at), { addSuffix: true })}
            </span>
            {card.status === 'closed' && (card.kind === 'question' || card.kind === 'contradiction') && (
              <span className="text-xs text-muted-foreground">
                {card.kind === 'question' ? 'Answered' : 'Resolved'}
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {card.kind === 'todo' && (
              <TodoToggle
                complete={card.status === 'closed'}
                disabled={todoBusy}
                reduceMotion={Boolean(reduceMotion)}
                onToggle={onToggleTodo}
              />
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              className="size-11 lg:size-9"
              onClick={onClose}
              aria-label="Close card detail"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>
        <h2 className="line-clamp-2 text-base leading-tight font-semibold">
          {card.content.split('\n')[0].slice(0, 80) || 'Card detail'}
        </h2>
      </header>

      <div ref={detailScrollRef} className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
        <Section title="Content">
          <div className="prose prose-sm max-w-none break-words dark:prose-invert">
            <Markdown remarkPlugins={[remarkGfm]}>{card.content}</Markdown>
          </div>
        </Section>

        <Separator />

        {(card.kind === 'question' || card.kind === 'contradiction') && (
          <>
            <Section title="Status">
              {card.status === 'closed' ? (
                <div className="flex items-center justify-between gap-3">
                  <span>{card.kind === 'question' ? 'Answered' : 'Resolved'}</span>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => changeState(false)}>
                    Reopen
                  </Button>
                </div>
              ) : showCloseForm ? (
                <div className="space-y-2">
                  <Textarea
                    value={closingComment}
                    onChange={(ev) => setClosingComment(ev.target.value)}
                    maxLength={4000}
                    rows={3}
                    className={THREAD_TEXTAREA_SIZE}
                    placeholder={card.kind === 'question' ? 'What answered this question?' : 'How was this resolved?'}
                    aria-label={card.kind === 'question' ? 'Answer comment' : 'Resolution comment'}
                  />
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setShowCloseForm(false)}>
                      Cancel
                    </Button>
                    <Button size="sm" disabled={busy || !closingComment.trim()} onClick={() => changeState(true)}>
                      {card.kind === 'question' ? 'Mark answered' : 'Resolve'}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setShowCloseForm(true)}>
                  {card.kind === 'question' ? 'Answer question' : 'Resolve contradiction'}
                </Button>
              )}
            </Section>
            <Separator />
          </>
        )}

        <Section title="Thread" sectionRef={threadRef}>
          <div className="space-y-3">
            {eventsLoading ? (
              <p className="text-muted-foreground">Loading thread…</p>
            ) : eventsError ? (
              <Button size="sm" variant="ghost" onClick={() => refetchEvents()}>
                Could not load thread. Retry
              </Button>
            ) : events.length === 0 ? (
              <p className="text-muted-foreground">No comments yet.</p>
            ) : (
              events.map((event) => (
                <div key={event.id} className="rounded-xl bg-[hsl(var(--surface-container))] px-3 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {event.kind === 'comment'
                          ? 'Comment'
                          : event.kind === 'reopened'
                            ? 'Reopened'
                            : card.kind === 'todo'
                              ? 'Completed'
                              : card.kind === 'question'
                                ? 'Answered'
                                : 'Resolved'}
                      </span>
                      <span>{formatDistanceToNow(new Date(event.created_at), { addSuffix: true })}</span>
                    </div>
                    {event.kind === 'comment' && editingEventId !== event.id && (
                      <div className="flex shrink-0 items-center">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          className="size-11 lg:size-7"
                          disabled={busy}
                          onClick={() => startCommentEdit(event.id, event.body)}
                          aria-label="Edit comment"
                        >
                          <Edit3 className="size-3.5" />
                        </Button>
                        <Button
                          variant="destructive-ghost"
                          size="icon-xs"
                          disabled={busy}
                          onClick={() => deleteComment(event.id)}
                          className="size-11 lg:size-7"
                          aria-label="Delete comment"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                  {editingEventId === event.id ? (
                    <div className="mt-2 space-y-2">
                      <Textarea
                        value={editingEventBody}
                        onChange={(ev) => setEditingEventBody(ev.target.value)}
                        maxLength={4000}
                        rows={3}
                        className={THREAD_TEXTAREA_SIZE}
                        aria-label="Edit comment"
                      />
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="ghost" disabled={busy} onClick={cancelCommentEdit}>
                          Cancel
                        </Button>
                        <Button size="sm" disabled={busy || !editingEventBody.trim()} onClick={saveCommentEdit}>
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    event.body && (
                      <div className="prose prose-sm mt-1 max-w-none break-words dark:prose-invert">
                        <Markdown remarkPlugins={[remarkGfm]}>{event.body}</Markdown>
                      </div>
                    )
                  )}
                </div>
              ))
            )}
            <Textarea
              value={comment}
              onChange={(ev) => setComment(ev.target.value)}
              maxLength={4000}
              rows={3}
              className={THREAD_TEXTAREA_SIZE}
              placeholder="Add context or an update…"
              aria-label="Add a comment"
            />
            <div className="flex justify-end">
              <Button size="sm" disabled={busy || !comment.trim()} onClick={postComment}>
                Post comment
              </Button>
            </div>
          </div>
        </Section>

        <Separator />

        {/* Enrichment block — read mode OR edit mode */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <SectionLabel>Enrichment</SectionLabel>
            <div className="flex items-center gap-2">
              {typeof e.confidence === 'number' && e.confidence > 0 && !editing && (
                <span className="mono label-kicker text-xs text-muted-foreground">
                  confidence {Math.round((e.confidence ?? 0) * 100)}%
                </span>
              )}
              {!editing ? (
                <Button size="sm" variant="ghost" onClick={startEdit}>
                  <Edit3 className="mr-1 size-3.5" /> Edit
                </Button>
              ) : (
                <>
                  <Button size="sm" variant="ghost" onClick={cancelEdit}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={saveEdit}>
                    <Save className="mr-1 size-3.5" /> Save
                  </Button>
                </>
              )}
            </div>
          </div>

          {!editing ? (
            <>
              {!hasAny && (
                <p className="text-sm text-muted-foreground italic">
                  Sajni hasn't enriched this card yet. Hit <em>Re-enrich</em> below.
                </p>
              )}
              {e.summary && (
                <Section title="Summary">
                  <p>{e.summary}</p>
                </Section>
              )}
              {e.implications && e.implications.length > 0 && (
                <Section title="Implications">
                  <ul className="space-y-1.5">
                    {e.implications.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-0.5 shrink-0 text-primary">→</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </Section>
              )}
              {e.questions_raised && e.questions_raised.length > 0 && (
                <Section title="Questions raised">
                  <ul className="space-y-1.5">
                    {e.questions_raised.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-0.5 shrink-0 text-primary">?</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </Section>
              )}
              {e.connections && e.connections.length > 0 && (
                <Section title="Connections">
                  <ul className="space-y-1.5">
                    {e.connections.map((c, i) => {
                      const target = siblings.find((x) => x.id === c.card_id);
                      const preview = target
                        ? target.content.split('\n')[0].slice(0, 50) || `card #${c.card_id}`
                        : `(deleted card)`;
                      return (
                        <li key={i}>
                          <button
                            disabled={!target}
                            onClick={() => target && onJump(c.card_id)}
                            className="flex w-full items-center gap-2 rounded-lg bg-[hsl(var(--surface-container))] px-3 py-2 text-left transition-colors hover:bg-[hsl(var(--surface-container-high))] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <span className="mono label-kicker shrink-0 text-xs text-muted-foreground">
                              {c.relation.replace('_', ' ')}
                            </span>
                            {target && (
                              <span
                                style={kindStyle(target.kind)}
                                className={`shrink-0 rounded-full px-1.5 py-0.5 text-xs font-medium capitalize ${kindBadge}`}
                              >
                                {target.kind}
                              </span>
                            )}
                            <span className="truncate text-sm">{preview}</span>
                            <ChevronRight className="ml-auto size-3.5 shrink-0 text-muted-foreground" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </Section>
              )}
            </>
          ) : (
            <EnrichmentEditor draft={draft} setDraft={setDraft} siblings={siblings.filter((x) => x.id !== card.id)} />
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-border px-5 py-3">
        <Button size="sm" variant="ghost" onClick={onReEnrich}>
          <RefreshCw className="mr-1.5 size-3.5" /> Re-enrich
        </Button>
        <div className="flex-1" />
        <Button size="sm" variant="destructive-quiet" onClick={onDelete}>
          <Trash2 className="mr-1.5 size-3.5" /> Delete
        </Button>
      </div>
    </div>
  );
}

function EnrichmentEditor({
  draft,
  setDraft,
  siblings,
}: {
  draft: ThinkingEnrichment;
  setDraft: (next: ThinkingEnrichment) => void;
  siblings: ThinkingCard[];
}) {
  const setList = (key: 'implications' | 'questions_raised', next: string[]) => setDraft({ ...draft, [key]: next });

  const updateConn = (i: number, patch: Partial<ThinkingConnection>) => {
    const next = [...(draft.connections ?? [])];
    next[i] = { ...next[i], ...patch };
    setDraft({ ...draft, connections: next });
  };
  const removeConn = (i: number) => {
    const next = [...(draft.connections ?? [])];
    next.splice(i, 1);
    setDraft({ ...draft, connections: next });
  };
  const addConn = () => {
    const first = siblings[0];
    if (!first) return;
    setDraft({
      ...draft,
      connections: [...(draft.connections ?? []), { card_id: first.id, relation: 'related' }],
    });
  };

  return (
    <div className="space-y-4">
      <Section title="Summary">
        <Textarea
          rows={2}
          value={draft.summary ?? ''}
          onChange={(ev) => setDraft({ ...draft, summary: ev.target.value })}
          placeholder="One-sentence summary"
        />
      </Section>

      <ListEditor
        title="Implications"
        items={draft.implications ?? []}
        onChange={(next) => setList('implications', next)}
        placeholder="An implication"
      />

      <ListEditor
        title="Questions raised"
        items={draft.questions_raised ?? []}
        onChange={(next) => setList('questions_raised', next)}
        placeholder="An open question"
      />

      <Section
        title="Connections"
        action={
          <Button size="sm" variant="ghost" onClick={addConn} disabled={siblings.length === 0}>
            <Plus className="mr-1 size-3.5" /> Add
          </Button>
        }
      >
        {(draft.connections ?? []).length === 0 ? (
          <p className="text-xs text-muted-foreground italic">No connections.</p>
        ) : (
          <ul className="space-y-2">
            {(draft.connections ?? []).map((c, i) => (
              <li key={i} className="flex items-center gap-2">
                <Select
                  value={c.relation}
                  onValueChange={(v) => updateConn(i, { relation: v as ThinkingRelation })}
                  items={RELATIONS.map((r) => ({ value: r, label: r.replace('_', ' ') }))}
                >
                  <SelectTrigger className="h-8 w-32 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RELATIONS.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r.replace('_', ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={String(c.card_id)}
                  onValueChange={(v) => updateConn(i, { card_id: Number(v) })}
                  items={siblings.map((s) => ({
                    value: String(s.id),
                    label: s.content.split('\n')[0].slice(0, 40) || `card #${s.id}`,
                  }))}
                >
                  <SelectTrigger className="h-8 flex-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {siblings.map((s) => (
                      <SelectItem key={s.id} value={String(s.id)}>
                        <span className="truncate">{s.content.split('\n')[0].slice(0, 40) || `card #${s.id}`}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <button
                  onClick={() => removeConn(i)}
                  className="rounded p-1 hover:bg-[hsl(var(--error-container))] hover:text-[hsl(var(--on-error-container))]"
                  title="Remove"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function ListEditor({
  title,
  items,
  onChange,
  placeholder,
}: {
  title: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const v = draft.trim();
    if (!v) return;
    onChange([...items, v]);
    setDraft('');
  };
  return (
    <Section title={title}>
      <ul className="space-y-1.5">
        {items.map((s, i) => (
          <li key={i} className="flex items-center gap-2">
            <Input
              value={s}
              onChange={(e) => {
                const next = [...items];
                next[i] = e.target.value;
                onChange(next);
              }}
              className="h-8 text-sm"
            />
            <button
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              className="rounded p-1 hover:bg-[hsl(var(--error-container))] hover:text-[hsl(var(--on-error-container))]"
              title="Remove"
            >
              <X className="size-3.5" />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex items-center gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className="h-8 text-sm"
        />
        <Button size="sm" variant="ghost" onClick={add} disabled={!draft.trim()}>
          <Plus className="size-3.5" />
        </Button>
      </div>
    </Section>
  );
}
