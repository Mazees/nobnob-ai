import { connection } from "next/server";
import { Suspense } from "react";
import { AnalyticsSkeleton } from "@/components/PageSkeletons";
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
      fallback={<AnalyticsSkeleton />}
    >
      <AnalyticsContent searchParams={searchParams} />
    </Suspense>
  );
}
