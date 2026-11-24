import { connection } from "next/server";
import { Suspense } from "react";
import { AnalyticsWorkspace } from "@/components/analytics/AnalyticsWorkspace";
import { getTodayWib } from "@/utils/time/wib";

export const metadata = {
  title: "Analytics | NobNob",
};

async function AnalyticsContent({ searchParams }) {
  await connection();
  const params = await searchParams;
  const initialPeriod = params?.period === "7d" ? "7d" : "30d";
  const todayWib = getTodayWib(new Date());

  return <AnalyticsWorkspace initialTodayWib={todayWib} initialPeriod={initialPeriod} />;
}

export default function AnalyticsPage({ searchParams }) {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4" role="status">
          <h1 className="font-primary text-3xl font-bold sm:text-4xl">
            Analytics
          </h1>
          <div className="rounded-card border border-border bg-surface p-6 text-sm text-muted">
            Memuat analitik…
          </div>
        </div>
      }
    >
      <AnalyticsContent searchParams={searchParams} />
    </Suspense>
  );
}
