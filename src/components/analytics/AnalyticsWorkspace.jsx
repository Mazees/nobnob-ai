"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { useWorkspace } from "@/components/WorkspaceQueryProvider";
import { AnalyticsCharts } from "@/components/analytics/AnalyticsCharts";
import { AnalyticsKpiGrid } from "@/components/analytics/AnalyticsKpiGrid";
import { TopPostsSection } from "@/components/analytics/TopPostsSection";
import { MAX_ANALYTICS_RANGE_DAYS } from "@/components/analytics/analyticsFormatters";
import { analyticsQueryOptions } from "@/utils/analytics/analyticsApi";
import { addDaysToYmd, diffDaysYmd, isValidYmd } from "@/utils/time/wib";

export function AnalyticsWorkspace({ initialTodayWib, initialPeriod = "30d" }) {
  const { queryKeys } = useWorkspace();

  const [period, setPeriod] = useState(initialPeriod);
  const [customFrom, setCustomFrom] = useState(() =>
    addDaysToYmd(initialTodayWib, -29),
  );
  const [customTo, setCustomTo] = useState(initialTodayWib);
  const [activeMetric, setActiveMetric] = useState("views");

  const hasValidCustomRange =
    isValidYmd(customFrom) &&
    isValidYmd(customTo) &&
    customFrom <= customTo &&
    diffDaysYmd(customFrom, customTo) <= MAX_ANALYTICS_RANGE_DAYS;

  const queryParams =
    period === "custom"
      ? { period: "custom", from: customFrom, to: customTo }
      : { period };

  const analyticsQuery = useQuery({
    ...analyticsQueryOptions(queryKeys, queryParams),
    enabled: period !== "custom" || hasValidCustomRange,

  });

  const reportData = analyticsQuery.data?.data ?? null;

  const loading = analyticsQuery.isPending;
  const loadError = analyticsQuery.isError
    ? analyticsQuery.error?.message ||
      "Gagal memuat data analitik. Silakan coba lagi."
    : null;

  function handleApplyCustomRange(nextFrom, nextTo) {
    setCustomFrom(nextFrom);
    setCustomTo(nextTo);
    setPeriod("custom");
  }

  return (
    <div className="grid min-w-0 gap-4">
      <div className="min-w-0">
        <h1 className="font-primary text-2xl font-bold sm:text-3xl">
          Analytics
        </h1>
        <p className="mt-0.5 text-xs text-muted">
          Ringkasan performa video TikTok yang tertaut.
        </p>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/30 bg-surface px-3.5 py-2.5 text-xs text-danger"
        >
          <span>{loadError}</span>
          {analyticsQuery.error?.code === "TIKTOK_RECONNECT_REQUIRED" ? (
            <Link href="/dashboard/accounts" className="text-xs font-semibold text-primary">Buka Accounts</Link>
          ) : (
            <button
              type="button"
              className="h-8 rounded-control border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors hover:bg-background disabled:opacity-50"
              onClick={() => void analyticsQuery.refetch()}
            >
              Coba lagi
            </button>
          )}
        </div>
      )}

      {reportData && <div className="text-xs text-muted" role="status">
        {reportData.coverage.labelId}
        {reportData.coverage.unresolvedDateCount > 0 && <span> {reportData.coverage.unresolvedDateCount} video belum masuk perhitungan karena tanggal publikasinya belum tersedia.</span>}
      </div>}

      <AnalyticsKpiGrid
        totals={reportData?.totals ?? null}
        activeMetric={activeMetric}
        onSelectMetric={setActiveMetric}
        loading={loading}
      />

      <AnalyticsCharts
        period={period}
        customFrom={customFrom}
        customTo={customTo}
        activeMetric={activeMetric}
        onSelectPeriod={setPeriod}
        onApplyCustomRange={handleApplyCustomRange}
        onSelectMetric={setActiveMetric}
        reportData={reportData}
        loading={loading}
      />

      <TopPostsSection
        topPosts={reportData?.topPosts ?? null}
        loading={loading}
      />
    </div>
  );
}
