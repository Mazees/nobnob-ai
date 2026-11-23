"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useWorkspace } from "@/components/WorkspaceQueryProvider";
import { AnalyticsCharts } from "@/components/analytics/AnalyticsCharts";
import { AnalyticsKpiGrid } from "@/components/analytics/AnalyticsKpiGrid";
import { TopPostsSection } from "@/components/analytics/TopPostsSection";
import { MAX_ANALYTICS_RANGE_DAYS } from "@/components/analytics/analyticsFormatters";
import { analyticsRequest } from "@/utils/analytics/analyticsApi";
import { addDaysToYmd, diffDaysYmd, isValidYmd } from "@/utils/time/wib";

const DATA_SOURCES = [
  { id: "live", label: "Data Nyata" },
  { id: "simulation", label: "Simulasi" },
];

export function AnalyticsWorkspace({ initialTodayWib }) {
  const { queryKeys } = useWorkspace();

  const [source, setSource] = useState("live");
  const [period, setPeriod] = useState("30d");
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
      ? { period: "custom", from: customFrom, to: customTo, source }
      : { period, source };

  const analyticsQuery = useQuery({
    queryKey: [...queryKeys.analytics, queryParams],
    queryFn: ({ signal }) => analyticsRequest(queryParams, { signal }),
    enabled: period !== "custom" || hasValidCustomRange,
    placeholderData: (previousData) =>
      previousData?.meta?.source === source ? previousData : undefined,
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-primary text-2xl font-bold sm:text-3xl">
            Analytics
          </h1>
          <p className="mt-0.5 text-xs text-muted">
            Ringkasan performa video TikTok yang tertaut.
          </p>
        </div>

        <div
          role="group"
          aria-label="Sumber data analitik"
          className="inline-flex rounded-control border border-border bg-surface p-0.5"
        >
          {DATA_SOURCES.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={source === option.id}
              onClick={() => setSource(option.id)}
              className={`h-8 rounded-[6px] px-3 text-xs font-semibold transition-colors ${
                source === option.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/30 bg-surface px-3.5 py-2.5 text-xs text-danger"
        >
          <span>{loadError}</span>
          <button
            type="button"
            className="h-8 rounded-control border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors hover:bg-background disabled:opacity-50"
            onClick={() => void analyticsQuery.refetch()}
          >
            Coba lagi
          </button>
        </div>
      )}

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
