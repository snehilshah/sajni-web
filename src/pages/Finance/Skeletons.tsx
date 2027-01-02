// Skeleton placeholders that match the final layout shape so transitions
// don't cause visual jumps. Used while data is loading on first visit.

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-xl bg-card p-4">
          <div className="flex items-start gap-3">
            <div className="skeleton size-9 rounded-md" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-3 w-2/3 rounded" />
              <div className="skeleton h-2 w-1/3 rounded" />
            </div>
          </div>
          <div className="skeleton mt-3 h-7 w-1/2 rounded" />
          <div className="skeleton mt-1 h-2 w-1/4 rounded" />
        </div>
      ))}
    </div>
  );
}

export function RowsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-xl bg-card">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-0">
          <div className="skeleton size-8 shrink-0 rounded-md" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3 w-2/3 rounded" />
            <div className="skeleton h-2 w-1/3 rounded" />
          </div>
          <div className="skeleton h-3 w-16 rounded" />
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3 rounded-xl bg-card p-4">
          <div className="skeleton h-4 w-1/2 rounded" />
          <div className="skeleton h-7 w-2/3 rounded" />
          <div className="skeleton h-2 w-full rounded" />
          <div className="skeleton h-2 w-3/4 rounded" />
        </div>
      ))}
    </div>
  );
}
