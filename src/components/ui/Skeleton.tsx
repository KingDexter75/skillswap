export const CardSkeleton = ({ lines = 3 }: { lines?: number }) => (
  <div className="card-surface p-5" aria-hidden="true">
    <div className="flex items-center gap-3">
      <div className="skeleton size-11 shrink-0 rounded-xl" />
      <div className="flex-1 space-y-2">
        <div className="skeleton h-3.5 w-1/2" />
        <div className="skeleton h-3 w-1/3" />
      </div>
    </div>
    <div className="mt-4 space-y-2">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="skeleton h-3" style={{ width: `${90 - i * 15}%` }} />
      ))}
    </div>
  </div>
);

export const ListSkeleton = ({ count = 3, lines = 2 }: { count?: number; lines?: number }) => (
  <div className="space-y-3" role="status" aria-live="polite">
    <span className="sr-only">Chargement en cours…</span>
    {Array.from({ length: count }, (_, i) => (
      <CardSkeleton key={i} lines={lines} />
    ))}
  </div>
);
