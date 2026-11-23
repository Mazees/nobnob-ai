"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useWorkspace } from "@/components/WorkspaceQueryProvider";
import { AnalyticsCharts } from "@/components/analytics/AnalyticsCharts";
import { AnalyticsKpiGrid } from "@/components/analytics/AnalyticsKpiGrid";
import { TopPostsSection } from "@/components/analytics/TopPostsSection";
import {
  MAX_ANALYTICS_RANGE_DAYS,
  formatFetchedAtWib,
} from "@/components/analytics/analyticsFormatters";
import { analyticsRequest } from "@/utils/analytics/analyticsApi";
import { addDaysToYmd, diffDaysYmd, isValidYmd } from "@/utils/time/wib";

const DATA_SOURCES = [
  { id: "live", label: "Data Nyata" },
  { id: "simulation", label: "Simulasi S1-07" },
];

const SIMULATION_SAMPLE_RANGE = {
  from: "2026-11-08",
  to: "2026-11-19",
};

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
  const meta = analyticsQuery.data?.meta ?? null;
  const isSimulation = meta?.isSimulation ?? source === "simulation";
  const fetchedAtLabel = formatFetchedAtWib(meta?.fetchedAt);

  const loading = analyticsQuery.isPending;
  const refetching = analyticsQuery.isFetching && !analyticsQuery.isPending;
  const loadError = analyticsQuery.isError
    ? analyticsQuery.error?.message ||
      "Gagal memuat data analitik. Silakan coba lagi."
    : null;

  function handleApplyCustomRange(nextFrom, nextTo) {
    setCustomFrom(nextFrom);
    setCustomTo(nextTo);
    setPeriod("custom");
  }

  function handleOpenSimulationSampleRange() {
    setSource("simulation");
    setCustomFrom(SIMULATION_SAMPLE_RANGE.from);
    setCustomTo(SIMULATION_SAMPLE_RANGE.to);
    setPeriod("custom");
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-primary text-3xl font-bold sm:text-4xl">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-muted">
            Statistik terkini video TikTok yang tertaut ke Post milik Anda berdasarkan tanggal unggah{" "}
            <strong className="text-foreground">WIB (Asia/Jakarta, UTC+7)</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted">Sumber Data:</span>
          <div
            role="group"
            aria-label="Sumber data analitik"
            className="inline-flex rounded-control border border-border bg-surface p-1"
          >
            {DATA_SOURCES.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={source === option.id}
                onClick={() => setSource(option.id)}
                className={`min-h-11 rounded-[6px] px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  source === option.id
                    ? option.id === "simulation"
                      ? "bg-warning-soft text-warning"
                      : "bg-primary text-primary-foreground"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isSimulation && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3 text-sm text-foreground shadow-sm"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-warning/30 bg-surface px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-warning">
                Mode Simulasi S1-07
              </span>
              {fetchedAtLabel && (
                <span className="text-xs font-medium text-muted">
                  Snapshot simulasi: {fetchedAtLabel}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs text-muted sm:text-sm">
              {meta?.notice ??
                "Menampilkan data simulasi kontrak S1-07 untuk pratinjau UI. Data ini terpisah dari statistik akun TikTok nyata milik usaha Anda."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenSimulationSampleRange}
              className="min-h-11 rounded-control border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-background"
            >
              Rentang Sampel (8–19 Nov 2026)
            </button>
            <button
              type="button"
              onClick={() => setSource("live")}
              className="min-h-11 rounded-control border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-background"
            >
              Kembali ke Data Nyata
            </button>
          </div>
        </div>
      )}

      {!isSimulation &&
        meta &&
        (meta.dataSource === "pending_sync" ||
          meta.dataSource === "empty" ||
          meta.notice) && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3 text-sm text-foreground shadow-sm"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-bold text-primary">
                  {meta.dataSource === "empty"
                    ? "Belum Ada Video Tertaut"
                    : meta.dataSource === "pending_sync"
                      ? "Menunggu Sinkronisasi TikTok"
                      : "Data Nyata Akun"}
                </span>
                {fetchedAtLabel && (
                  <span className="text-xs text-muted">
                    Diperbarui: {fetchedAtLabel}
                  </span>
                )}
              </div>
              {meta.notice && (
                <p className="mt-1.5 text-xs text-muted sm:text-sm">
                  {meta.notice}
                </p>
              )}
            </div>
            <Link
              href="/dashboard/posts"
              className="inline-flex min-h-11 shrink-0 items-center rounded-control border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-background"
            >
              Buka Posts →
            </Link>
          </div>
        )}

      {!isSimulation && meta?.dataSource && meta.dataSource !== "pending_sync" && meta.dataSource !== "empty" && !meta.notice && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-surface px-4 py-2.5 text-xs text-muted">
          <span>
            Sumber: <strong className="text-foreground">Data Nyata ({meta.dataSource})</strong>
          </span>
          {fetchedAtLabel && <span>Terakhir diambil: {fetchedAtLabel}</span>}
        </div>
      )}

      {refetching && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-control border border-border bg-surface px-4 py-2 text-xs text-muted"
        >
          Memperbarui laporan analitik WIB…
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/30 bg-coral-soft px-4 py-3 text-sm text-danger"
        >
          <span>{loadError}</span>
          <button
            type="button"
            className="min-h-11 rounded-control border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent disabled:opacity-50"
            onClick={() => void analyticsQuery.refetch()}
          >
            Coba lagi
          </button>
        </div>
      )}

      <AnalyticsKpiGrid
        totals={reportData?.totals ?? null}
        coverage={reportData?.coverage ?? null}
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
        isSimulation={isSimulation}
        onSwitchToSimulation={() => setSource("simulation")}
        loading={loading}
      />

      <TopPostsSection
        topPosts={reportData?.topPosts ?? null}
        coverage={reportData?.coverage ?? null}
        loading={loading}
      />
    </div>
  );
}
