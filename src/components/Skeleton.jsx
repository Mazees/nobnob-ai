export function Skeleton({ className = "" }) {
  return <div aria-hidden="true" className={`rounded-md bg-sidebar-active/65 ${className}`} />;
}

export function SkeletonGroup({ label, className = "", children }) {
  return (
    <div role="status" aria-label={label} className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">{children}</div>
    </div>
  );
}

export function SkeletonRows({ count = 4, kind = "list" }) {
  return (
    <div className="divide-y divide-border">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex min-w-0 items-center gap-3 py-3">
          {kind === "video" && <Skeleton className="h-20 w-14 shrink-0 rounded-control" />}
          <div className="min-w-0 flex-1 space-y-2.5">
            <Skeleton className={index % 2 ? "h-3 w-1/2 max-w-56" : "h-3 w-3/4 max-w-72"} />
            <Skeleton className="h-2.5 w-1/3 max-w-36" />
          </div>
          {kind === "table" && <>
            <Skeleton className="hidden h-3 w-14 shrink-0 sm:block" />
            <Skeleton className="h-5 w-14 shrink-0 rounded-full sm:w-20" />
            <Skeleton className="hidden h-3 w-28 shrink-0 lg:block" />
          </>}
        </div>
      ))}
    </div>
  );
}

export function SkeletonFields() {
  return (
    <div className="grid gap-4">
      {[0, 1, 2].map(index => (
        <div key={index} className="grid gap-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-11 w-full rounded-control" />
        </div>
      ))}
      <Skeleton className="h-10 w-28 rounded-control" />
    </div>
  );
}
