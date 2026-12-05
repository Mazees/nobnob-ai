import { Skeleton, SkeletonFields, SkeletonGroup, SkeletonRows } from "./Skeleton";

const panel = "min-w-0 rounded-card border border-border bg-surface p-4 sm:p-6";

function Heading() {
  return (
    <div className="mb-6 flex items-start justify-between gap-4 pt-5">
      <div className="min-w-0 flex-1 space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-40 max-w-full" />
        <Skeleton className="h-3 w-full max-w-64" />
      </div>
      <Skeleton className="hidden h-10 w-24 sm:block" />
    </div>
  );
}

export function StatSkeletons() {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[0, 1, 2, 3].map(index => (
        <div key={index} className={panel}>
          <Skeleton className="h-3 w-3/4 max-w-28" />
          <Skeleton className="mt-4 h-7 w-1/2 max-w-16" />
        </div>
      ))}
    </div>
  );
}

function ChartSkeleton() {
  return (
    <div className={panel}>
      <Skeleton className="h-4 w-32" />
      <div className="mt-4 flex h-44 items-end gap-2 border-b border-border sm:gap-4">
        {["h-1/3", "h-2/3", "h-1/2", "h-4/5", "h-2/3", "h-full", "h-3/5"].map((height, index) => (
          <Skeleton key={index} className={`flex-1 rounded-b-none ${height}`} />
        ))}
      </div>
    </div>
  );
}

export function DashboardBodySkeleton({ showHeading = false }) {
  return (
    <SkeletonGroup label="Memuat Dashboard">
      {showHeading && <Heading />}
      <div className="space-y-5">
        <StatSkeletons />
        <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
          <ChartSkeleton />
          <div className={panel}><SkeletonRows count={3} /></div>
        </div>
      </div>
    </SkeletonGroup>
  );
}

export function DashboardSkeleton() {
  return <DashboardBodySkeleton showHeading />;
}

export function WorkspaceSkeleton() {
  return (
    <main className="grid min-h-dvh gap-6 p-4 md:grid-cols-[14rem_minmax(0,1fr)] md:p-6">
      <div className="hidden rounded-card bg-sidebar p-5 md:block" aria-hidden="true">
        <Skeleton className="mb-6 h-9 w-32" />
        <SkeletonRows count={7} />
      </div>
      <DashboardSkeleton />
    </main>
  );
}

export function CalendarBodySkeleton({ month = true }) {
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className={panel}>
        {month ? (
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {Array.from({ length: 35 }, (_, index) => <Skeleton key={index} className="h-9 sm:h-16" />)}
          </div>
        ) : <SkeletonRows count={5} />}
      </div>
      <div className={panel}><SkeletonRows count={3} /></div>
    </div>
  );
}

export function CalendarSkeleton() {
  return (
    <SkeletonGroup label="Memuat kalender">
      <Heading />
      <Skeleton className="mb-4 h-10 w-full rounded-control" />
      <CalendarBodySkeleton />
    </SkeletonGroup>
  );
}

export function AnalyticsSkeleton() {
  return (
    <SkeletonGroup label="Memuat analitik">
      <Heading />
      <div className="grid gap-4">
        <StatSkeletons />
        <ChartSkeleton />
        <div className={panel}><SkeletonRows count={3} kind="table" /></div>
      </div>
    </SkeletonGroup>
  );
}

export function AccountCardSkeleton() {
  return (
    <div className={`${panel} flex items-center gap-4`}>
      <Skeleton className="size-14 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-3">
        <Skeleton className="h-5 w-2/3 max-w-44" />
        <Skeleton className="h-3 w-1/2 max-w-24" />
      </div>
      <Skeleton className="hidden h-10 w-28 sm:block" />
    </div>
  );
}

export function AccountsSkeleton() {
  return <SkeletonGroup label="Memuat Accounts"><Heading /><AccountCardSkeleton /></SkeletonGroup>;
}

export function PostsSkeleton() {
  return (
    <SkeletonGroup label="Memuat Posts…">
      <Heading />
      <div className={panel}>
        <Skeleton className="mb-3 h-10 w-full max-w-64" />
        <SkeletonRows kind="table" />
      </div>
    </SkeletonGroup>
  );
}

export function PostDetailSkeleton() {
  return (
    <SkeletonGroup label="Memuat detail Post">
      <Heading />
      <div className={`${panel} space-y-4`}>
        <StatSkeletons />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    </SkeletonGroup>
  );
}

export function PostEditSkeleton() {
  return (
    <SkeletonGroup label="Memuat form Post">
      <Heading />
      <div className={panel}><SkeletonFields /></div>
    </SkeletonGroup>
  );
}

export function SettingsSkeleton() {
  return (
    <SkeletonGroup label="Memuat Settings">
      <Heading />
      <div className={panel}><SkeletonFields /></div>
    </SkeletonGroup>
  );
}

export function AiStudioSkeleton() {
  return (
    <SkeletonGroup label="Memuat AI Studio">
      <div className="grid min-h-[min(70dvh,38rem)] overflow-hidden rounded-card border border-border bg-surface lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="hidden border-r border-border p-4 lg:block">
          <Skeleton className="mb-4 h-6 w-32" />
          <Skeleton className="mb-2 h-10 w-full" />
          <SkeletonRows />
        </div>
        <div className="flex flex-col justify-between gap-6 p-4 sm:p-6">
          <Skeleton className="h-5 w-36" />
          <div className="mx-auto w-full max-w-xl space-y-3">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-5/6" />
          </div>
          <Skeleton className="mx-auto h-24 w-full max-w-3xl rounded-card" />
        </div>
      </div>
    </SkeletonGroup>
  );
}

export function OnboardingSkeleton() {
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-10">
      <SkeletonGroup label="Memuat profil" className={`w-full max-w-xl ${panel}`}>
        <Heading />
        <SkeletonFields />
      </SkeletonGroup>
    </main>
  );
}

export function LoginSkeleton() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#f8f1ed] px-4 py-8">
      <SkeletonGroup label="Memuat halaman masuk" className="w-full max-w-[1050px]">
        <div className="grid overflow-hidden rounded-[24px] bg-surface sm:min-h-[600px] sm:grid-cols-2">
          <div className="space-y-6 bg-[#542044] p-7 sm:p-12">
            <Skeleton className="h-8 w-32 bg-white/25" />
            <Skeleton className="h-16 w-full max-w-80 bg-white/25 sm:mt-16" />
            <Skeleton className="hidden h-48 w-full bg-white/15 sm:block" />
          </div>
          <div className="my-auto space-y-6 p-7 sm:p-12">
            <Skeleton className="h-8 w-3/4 max-w-60" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </SkeletonGroup>
    </main>
  );
}

export function LandingSkeleton() {
  return (
    <SkeletonGroup label="Memuat NobNob" className="px-5 py-6">
      <div className="mx-auto max-w-7xl">
        <Skeleton className="h-9 w-36" />
        <div className="mt-12 grid items-center gap-8 lg:grid-cols-2">
          <div className="space-y-5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-24 w-full max-w-lg" />
            <Skeleton className="h-12 w-48 rounded-full" />
          </div>
          <Skeleton className="aspect-video rounded-[26px]" />
        </div>
      </div>
    </SkeletonGroup>
  );
}

export function LegalSkeleton() {
  return (
    <SkeletonGroup label="Memuat dokumen" className="mx-auto max-w-4xl px-5 py-8">
      <Heading />
      <div className={panel}><SkeletonRows count={6} /></div>
    </SkeletonGroup>
  );
}
