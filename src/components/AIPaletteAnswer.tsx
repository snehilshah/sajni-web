import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight, AlertCircle, CheckSquare, Target, BookOpen, Film, Wallet } from '@/components/ui/icons';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { M3CookieLoader } from '@/components/ui/shapes';

import { ai, type AIEvent } from '@/api';

interface ToolResult {
  name: string;
  ok: boolean;
  error?: string;
  meta?: { kind: string; label?: string; id?: number; title?: string; route?: string };
}

const ACTION_ICONS: Record<string, typeof CheckSquare> = {
  task_created: CheckSquare,
  task_done: CheckSquare,
  task_completed: CheckSquare, // saved chats from before 2026-11-22
  task_deleted: CheckSquare,
  habit_created: Target,
  habit_logged: Target,
  memo_created: Sparkles,
  journal_created: BookOpen,
  media_added: Film,
  transaction_created: Wallet,
  lend_created: Wallet,
  lend_repayment_created: Wallet,
  lend_updated: Wallet,
  theme_created: Sparkles,
  theme_activated: Sparkles,
};

const ACTION_LABELS: Record<string, string> = {
  task_created: 'Created task',
  task_done: 'Marked task done',
  task_completed: 'Marked task done',
  task_deleted: 'Deleted task',
  habit_created: 'Created habit',
  habit_logged: 'Logged habit',
  memo_created: 'Saved memo',
  journal_created: 'Saved journal entry',
  media_added: 'Added to library',
  transaction_created: 'Recorded transaction',
  lend_created: 'Recorded lend',
  lend_repayment_created: 'Recorded repayment',
  lend_updated: 'Updated lend',
  theme_created: 'Created theme',
  theme_activated: 'Activated theme',
};

interface Props {
  query: string;
  onClose: () => void;
}

// AIPaletteAnswer renders one round-trip with the AI inside the palette.
// Single-turn: user types `@sajni <prompt>`, presses Enter, gets a streamed
// answer here. "Continue in chat" hands off to the sidebar Sheet.
export default function AIPaletteAnswer({ query, onClose }: Props) {
  const navigate = useNavigate();
  const [answer, setAnswer] = useState('');
  const [tools, setTools] = useState<ToolResult[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adopting, setAdopting] = useState(false);
  // Bumped by the "Try again" affordance to force the streaming
  // effect to re-run with the same query.
  const [retryNonce, setRetryNonce] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const lastQuery = useRef('');
  // Captured from the SSE `done` event — the genai.Content history of
  // this exchange. Used to seed a real chat session when the user
  // clicks "Continue in chat".
  const historyRef = useRef<unknown[]>([]);

  useEffect(() => {
    if (!query) {
      historyRef.current = [];
      return;
    }
    // Bypass the dedupe when retryNonce changes so "Try again" can
    // re-stream the same query.
    if (query === lastQuery.current && retryNonce === 0) return;
    lastQuery.current = query;

    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    setAnswer('');
    setTools([]);
    setError(null);
    setStreaming(true);
    historyRef.current = [];

    const onEvent = (ev: AIEvent) => {
      switch (ev.type) {
        case 'delta':
          if (ev.data?.text) setAnswer((s) => s + ev.data.text);
          break;
        case 'tool_result':
          setTools((arr) => [...arr, ev.data as ToolResult]);
          break;
        case 'error':
          setError(ev.data?.message || 'AI error');
          break;
        case 'done':
          if (Array.isArray(ev.data?.history)) {
            historyRef.current = ev.data.history;
          }
          setStreaming(false);
          break;
      }
    };

    ai.chat({ message: query, mode: 'palette' }, onEvent, ac.signal)
      .catch((e) => {
        if (e?.name === 'AbortError') return;
        setError(e?.message || 'AI error');
      })
      .finally(() => setStreaming(false));

    return () => ac.abort();
  }, [query, retryNonce]);

  const continueInChat = async () => {
    if (adopting) return;
    setAdopting(true);
    try {
      const history = historyRef.current;
      if (history.length > 0) {
        const r = await ai.adoptSession(history);
        onClose();
        window.dispatchEvent(new CustomEvent('chat:open', { detail: { sessionId: r.id } }));
      } else {
        // Stream didn't finish or no history — fall back to seeding the
        // chat with the original query so the user can resend.
        onClose();
        window.dispatchEvent(new CustomEvent('chat:open', { detail: { seedMessage: query } }));
      }
    } catch {
      onClose();
      window.dispatchEvent(new CustomEvent('chat:open', { detail: { seedMessage: query } }));
    }
    setAdopting(false);
  };

  const actions = tools.filter((t) => t.ok && t.meta?.kind);

  return (
    <div className="flex flex-col gap-3 px-4 py-4">
      {!query && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Sparkles className="size-4" />
          Type a question after <kbd className="rounded bg-muted px-1 py-0.5 font-mono text-xs">@sajni</kbd>. Try
          "what's on my plate today?"
        </div>
      )}

      {query && (
        <>
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              {answer ? (
                <div className="prose prose-sm max-w-none break-words dark:prose-invert">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      a: ({ href, children, ...props }) => {
                        const isInternal = href?.startsWith('/');
                        if (isInternal && href) {
                          return (
                            <a
                              href={href}
                              onClick={(e) => {
                                e.preventDefault();
                                navigate(href);
                                onClose();
                                const [_, hash] = href.split('#');
                                if (hash) {
                                  setTimeout(() => {
                                    document
                                      .getElementById(hash)
                                      ?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                                  }, 100);
                                }
                              }}
                              className="cursor-pointer text-primary hover:underline"
                              {...props}
                            >
                              {children}
                            </a>
                          );
                        }
                        return (
                          <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
                            {children}
                          </a>
                        );
                      },
                    }}
                  >
                    {answer}
                  </ReactMarkdown>
                </div>
              ) : streaming ? (
                <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
                  <M3CookieLoader size="sm" tone="tertiary" /> <span className="shimmer">Thinking…</span>
                </div>
              ) : (
                !error && (
                  <div className="space-y-1 text-sm text-muted-foreground">
                    <div>The model didn't return text for this one.</div>
                    <button
                      onClick={() => setRetryNonce((n) => n + 1)}
                      className="text-xs text-primary hover:underline"
                    >
                      Try again
                    </button>
                  </div>
                )
              )}
              {streaming && answer && (
                <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-primary/70 align-baseline" />
              )}
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-md bg-error-container px-3 py-2 text-sm text-on-error-container">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <div>{error}</div>
            </div>
          )}

          {actions.length > 0 && (
            <div className="flex flex-col gap-1.5">
              {actions.map((a, i) => {
                const Icon = ACTION_ICONS[a.meta!.kind] || Sparkles;
                const label = ACTION_LABELS[a.meta!.kind] || a.meta!.label || a.meta!.kind;
                const route = a.meta?.route;
                return (
                  <motion.button
                    key={i}
                    type="button"
                    initial={{ opacity: 0, transform: 'translateY(4px)' }}
                    animate={{ opacity: 1, transform: 'translateY(0)' }}
                    onClick={() => {
                      if (route) {
                        navigate(route);
                        onClose();
                        const [_, hash] = route.split('#');
                        if (hash) {
                          setTimeout(() => {
                            document.getElementById(hash)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                          }, 100);
                        }
                      }
                    }}
                    className="flex items-center gap-2 rounded-md bg-accent/40 px-3 py-2 text-left transition-colors hover:bg-accent"
                  >
                    <Icon className="size-4 shrink-0 text-primary" />
                    <span className="label-kicker font-mono text-xs text-muted-foreground">{label}</span>
                    <span className="flex-1 truncate text-sm">{a.meta?.title}</span>
                    {route && <ArrowRight className="size-3.5 text-muted-foreground" />}
                  </motion.button>
                );
              })}
            </div>
          )}

          {!streaming && answer && (
            <button
              onClick={continueInChat}
              disabled={adopting}
              className="mt-1 inline-flex items-center gap-1.5 self-start text-xs text-primary hover:underline disabled:opacity-50"
            >
              {adopting ? (
                <>
                  <M3CookieLoader size="xs" tone="tertiary" /> Opening chat…
                </>
              ) : (
                <>
                  Continue in chat <ArrowRight className="size-3" />
                </>
              )}
            </button>
          )}
        </>
      )}
    </div>
  );
}
