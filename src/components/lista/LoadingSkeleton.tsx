
export function ListaModalSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 bg-muted rounded-lg" />
          <div className="flex-1 space-y-2">
            <div className="h-6 bg-muted rounded w-3/4" />
            <div className="h-4 bg-muted rounded w-full" />
          </div>
        </div>
        <div className="flex gap-4">
          <div className="h-4 bg-muted rounded w-24" />
          <div className="h-4 bg-muted rounded w-16" />
          <div className="h-6 bg-muted rounded w-20" />
        </div>
      </div>

      {/* Economy Card Skeleton */}
      <div className="h-32 bg-muted rounded-xl" />

      {/* Items Skeleton */}
      <div className="space-y-4">
        <div className="h-5 bg-muted rounded w-32" />
        <div className="grid gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-40 bg-muted rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ItemCardSkeleton() {
  return (
    <div className="bg-card rounded-xl border border-border p-4 animate-pulse">
      <div className="space-y-3">
        <div className="space-y-2">
          <div className="h-5 bg-muted rounded w-3/4" />
          <div className="flex gap-2">
            <div className="h-5 bg-muted rounded w-12" />
            <div className="h-5 bg-muted rounded w-20" />
          </div>
        </div>
        <div className="h-8 bg-muted rounded" />
        <div className="flex justify-between items-center pt-2">
          <div className="h-8 bg-muted rounded w-24" />
          <div className="h-6 bg-muted rounded w-16" />
        </div>
      </div>
    </div>
  );
}
