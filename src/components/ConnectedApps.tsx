import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { AlertCircle, Ban, ChevronDown, Copy, Eye, Pencil, Plus, Trash2 } from '@/components/ui/icons';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { SegmentedButton } from '@/components/ui/segmented-button';
import { M3CookieLoader } from '@/components/ui/shapes';
import { huePillBase, huePillOn, huePillOff, hueVar } from '@/components/ui/hue-pill';
import { connectedApps, type AppActivityItem, type ConnectedApp } from '@/api';
import { qk } from '@/queries/keys';
import { confirmDialog } from '@/lib/confirm';
import { failureText } from '@/lib/errors';
import { cn } from '@/lib/utils';

// Settings → Connected apps: assistants (ChatGPT, Claude) the user let in
// over MCP. The server URL is what they paste. Each app opens to the groups
// of tools it may use, whether it may change things, and what it did
// (mcp_calls). Removing one signs it out at once; its activity stays.
const MCP_URL = `${window.location.origin}/mcp`;

const when = (iso: string) => format(parseISO(iso), 'd MMM, h:mm a');

export default function ConnectedApps() {
  const { data: apps } = useQuery({ queryKey: qk.connectedApps.all, queryFn: connectedApps.list });
  const [open, setOpen] = useState<string | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(MCP_URL);
      toast.success('Copied');
    } catch {
      toast.error("Couldn't copy");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-md bg-[hsl(var(--surface-container-high))] px-3 py-2 text-xs">
          {MCP_URL}
        </code>
        <Button variant="outline" size="icon" onClick={copy} title="Copy server URL" aria-label="Copy server URL">
          <Copy className="size-4" />
        </Button>
      </div>
      {apps?.map((app) => (
        <AppCard
          key={app.id}
          app={app}
          open={open === app.id}
          onToggle={() => setOpen((cur) => (cur === app.id ? null : app.id))}
        />
      ))}
    </div>
  );
}

function AppCard({ app, open, onToggle }: { app: ConnectedApp; open: boolean; onToggle: () => void }) {
  const qc = useQueryClient();
  const [removing, setRemoving] = useState(false);
  const summary = [
    app.host,
    app.can_write ? 'can make changes' : 'read only',
    app.last_used_at ? `used ${when(app.last_used_at)}` : 'not used yet',
  ]
    .filter(Boolean)
    .join(', ');

  async function remove() {
    const ok = await confirmDialog({
      title: `Remove ${app.name}?`,
      description: 'It loses access to Sajni right away. You can connect it again later.',
      confirmText: 'Remove',
    });
    if (!ok) return;
    setRemoving(true);
    try {
      await connectedApps.remove(app.id);
      await qc.invalidateQueries({ queryKey: qk.connectedApps.all });
    } catch (e) {
      toast.error(failureText(e));
      setRemoving(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-[20px] bg-[hsl(var(--surface-container))]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/45"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{app.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{summary}</span>
        </span>
        <ChevronDown
          className={cn('size-4 text-muted-foreground transition-transform duration-200', open && 'rotate-180')}
        />
      </button>
      {open && (
        <div className="flex flex-col gap-2.5 px-3 pb-3">
          <Access app={app} />
          <Activity appId={app.id} />
          <div>
            <Button variant="destructive-ghost" size="sm" disabled={removing} onClick={remove} className="gap-2">
              {removing ? <M3CookieLoader size="xs" tone="primary" /> : <Trash2 className="size-4" />}
              Remove {app.name}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

// The groups it may use and whether it may change things. A change applies
// to the app's next request.
function Access({ app }: { app: ConnectedApp }) {
  const qc = useQueryClient();
  const { data: groups } = useQuery({ queryKey: qk.connectedApps.groups, queryFn: connectedApps.groups });
  const [busy, setBusy] = useState(false);

  async function change(next: { toolsets?: string[]; can_write?: boolean }) {
    setBusy(true);
    const before = qc.getQueryData<ConnectedApp[]>(qk.connectedApps.all);
    qc.setQueryData<ConnectedApp[]>(qk.connectedApps.all, (list) =>
      list?.map((a) => (a.id === app.id ? { ...a, ...next } : a)),
    );
    try {
      const saved = await connectedApps.update(app.id, next);
      qc.setQueryData<ConnectedApp[]>(qk.connectedApps.all, (list) =>
        list?.map((a) => (a.id === app.id ? { ...a, ...saved } : a)),
      );
    } catch (e) {
      qc.setQueryData(qk.connectedApps.all, before);
      toast.error(failureText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl bg-[hsl(var(--surface-container-lowest))] p-3.5">
      <h4 className="mb-2 text-[13px] font-semibold">Can use</h4>
      <div className="flex flex-wrap gap-2">
        {groups?.map((g) => {
          const on = app.toolsets.includes(g.id);
          return (
            <button
              key={g.id}
              type="button"
              title={g.about}
              aria-pressed={on}
              disabled={busy}
              onClick={() =>
                change({ toolsets: on ? app.toolsets.filter((id) => id !== g.id) : [...app.toolsets, g.id] })
              }
              style={hueVar()}
              className={cn(huePillBase, 'px-3.5', on ? huePillOn : huePillOff)}
            >
              {g.label}
            </button>
          );
        })}
      </div>
      <label className="mt-3 flex items-center gap-4">
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold">Allow changes</span>
          <span className="block text-xs text-muted-foreground">Off: it can only read.</span>
        </span>
        <Switch checked={app.can_write} disabled={busy} onCheckedChange={(on) => change({ can_write: on })} />
      </label>
    </div>
  );
}

function Activity({ appId }: { appId: string }) {
  const [all, setAll] = useState(false);
  const q = useInfiniteQuery({
    queryKey: qk.connectedApps.activity(appId, all),
    queryFn: ({ pageParam }) => connectedApps.activity(appId, all, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => (last.has_more ? last.next_cursor : undefined),
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const reads = q.data?.pages[0]?.reads_summary;

  return (
    <div className="rounded-2xl bg-[hsl(var(--surface-container-lowest))] p-3.5">
      <div className="mb-1 flex items-center gap-3">
        <h4 className="flex-1 text-[13px] font-semibold">Activity</h4>
        <SegmentedButton
          size="sm"
          showCheck={false}
          value={all ? 'all' : 'changes'}
          onChange={(v) => setAll(v === 'all')}
          options={[
            { value: 'changes', label: 'Changes' },
            { value: 'all', label: 'Everything' },
          ]}
          aria-label="Activity to show"
        />
      </div>
      {q.isPending ? (
        <div className="flex justify-center py-4">
          <M3CookieLoader size="sm" tone="primary" />
        </div>
      ) : items.length === 0 ? (
        <p className="py-2 text-xs text-muted-foreground">Nothing yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-[hsl(var(--surface-container-high))]">
          {items.map((it) => (
            <ActivityRow key={it.id} item={it} />
          ))}
        </ul>
      )}
      {q.hasNextPage && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-1"
          disabled={q.isFetchingNextPage}
          onClick={() => q.fetchNextPage()}
        >
          {q.isFetchingNextPage ? <M3CookieLoader size="xs" tone="primary" /> : 'Show more'}
        </Button>
      )}
      {!all && reads && (
        <p className="mt-2 border-t border-[hsl(var(--surface-container-high))] pt-2 text-xs text-muted-foreground">
          {reads}
        </p>
      )}
    </div>
  );
}

function ActivityRow({ item }: { item: AppActivityItem }) {
  const navigate = useNavigate();
  const { Icon, tone } = rowLook(item);
  const detail =
    item.outcome === 'refused'
      ? `Refused: ${item.error ?? 'not allowed'}`
      : item.outcome === 'error'
        ? `Failed: ${item.error ?? 'error'}`
        : item.outcome === 'repeated'
          ? 'Sent again, not run'
          : item.title
            ? item.label
            : '';
  const head = item.outcome === 'ok' && item.title ? item.title : item.label;
  const link = item.outcome === 'ok' && item.route ? item.route : null;
  return (
    <li className="flex items-start gap-3 py-2">
      <span className={cn('grid size-7 shrink-0 place-items-center rounded-[9px]', tone)}>
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        {link ? (
          <button
            type="button"
            onClick={() => navigate(link)}
            className="block max-w-full truncate text-left text-sm font-medium hover:underline"
          >
            {head}
          </button>
        ) : (
          <span className="block truncate text-sm">{head}</span>
        )}
        <span className="block truncate text-xs text-muted-foreground">
          {detail}
          {/* Phones: the time joins this line, so the title keeps the width. */}
          <span className="sm:hidden">
            {detail ? ', ' : ''}
            {when(item.at)}
          </span>
        </span>
      </span>
      <time className="hidden shrink-0 text-xs whitespace-nowrap text-muted-foreground sm:block" dateTime={item.at}>
        {when(item.at)}
      </time>
    </li>
  );
}

function rowLook(item: AppActivityItem) {
  if (item.outcome === 'refused' || item.outcome === 'repeated')
    return { Icon: Ban, tone: 'bg-[hsl(var(--surface-container-highest))] text-muted-foreground' };
  if (item.outcome === 'error')
    return { Icon: AlertCircle, tone: 'bg-[hsl(var(--error-container))] text-[hsl(var(--on-error-container))]' };
  if (!item.writes) return { Icon: Eye, tone: 'bg-[hsl(var(--surface-container-high))] text-muted-foreground' };
  if (/^Deleted|^Removed/.test(item.label))
    return { Icon: Trash2, tone: 'bg-[hsl(var(--error-container))] text-[hsl(var(--on-error-container))]' };
  if (/^(Created|Added|Recorded|Saved|Logged)/.test(item.label))
    return { Icon: Plus, tone: 'bg-[hsl(var(--primary-container))] text-[hsl(var(--on-primary-container))]' };
  return { Icon: Pencil, tone: 'bg-[hsl(var(--tertiary-container))] text-[hsl(var(--on-tertiary-container))]' };
}
