"use client";

import {
  METRIC_CONFIGS,
  formatMetricValue,
} from "./analyticsFormatters";

function MetricIcon({ metricKey }) {
  const shared = {
    className: "size-4 shrink-0 text-foreground/80",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };

  if (metricKey === "views") {
    return (
      <svg {...shared}>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  if (metricKey === "likes") {
    return (
      <svg {...shared}>
        <path d="M12 20.5s-7-4.5-9-9a5.2 5.2 0 0 1 9-4.5 5.2 5.2 0 0 1 9 4.5c-2 4.5-9 9-9 9z" />
      </svg>
    );
  }
  if (metricKey === "comments") {
    return (
      <svg {...shared}>
        <path d="M4 5h16v11H8l-4 4V5z" />
      </svg>
    );
  }
  return (
    <svg {...shared}>
      <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v12m-4-4 4-4 4 4" />
    </svg>
  );
}

function getMetricContextLabel(breakdown, coverageStatus) {
  if (!breakdown || coverageStatus === "empty") {
    return "Belum ada video pada rentang";
  }
  if (breakdown.status === "complete") {
    return `Lengkap · ${breakdown.availableCount} video tertaut`;
  }
  if (breakdown.status === "partial") {
    const total = breakdown.availableCount + breakdown.missingCount;
    return `Sebagian · ${breakdown.availableCount} dari ${total} video`;
  }
  return "Belum tersedia (menunggu sinkronisasi)";
}

export function AnalyticsKpiGrid({
  totals,
  coverage,
  activeMetric,
  onSelectMetric,
  loading = false,
}) {
  if (loading && !totals) {
    return (
      <section
        aria-label="Ringkasan metrik utama"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {METRIC_CONFIGS.map((metric) => (
          <div
            key={metric.key}
            className="min-h-[124px] animate-pulse rounded-card border border-border bg-surface p-4 shadow-sm"
          >
            <div className="h-4 w-20 rounded bg-background" />
            <div className="mt-4 h-8 w-28 rounded bg-background" />
            <div className="mt-3 h-3 w-36 rounded bg-background" />
          </div>
        ))}
      </section>
    );
  }

  const coverageStatus = coverage?.status ?? "empty";

  return (
    <section
      aria-label="Ringkasan metrik utama"
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      {METRIC_CONFIGS.map((metric) => {
        const value = totals?.[metric.key] ?? null;
        const breakdown = coverage?.metrics?.[metric.key];
        const isActive = activeMetric === metric.key;
        const isUnavailable = value === null || value === undefined;
        const contextLabel = getMetricContextLabel(breakdown, coverageStatus);

        return (
          <button
            key={metric.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectMetric(metric.key)}
            className={`group flex min-h-[124px] flex-col justify-between rounded-card border bg-surface p-4 text-left transition-all ${
              isActive
                ? "border-primary ring-2 ring-primary/25 shadow-sm"
                : "border-border hover:border-primary/40 hover:shadow-sm"
            }`}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                <span className="grid size-8 place-items-center rounded-control border border-border/70 bg-background/60">
                  <MetricIcon metricKey={metric.key} />
                </span>
                <span>{metric.label}</span>
              </span>

              {isActive ? (
                <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
                  Aktif di grafik
                </span>
              ) : (
                <span className="rounded-full border border-border/70 bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted group-hover:text-foreground">
                  Pilih
                </span>
              )}
            </div>

            <div className="mt-3">
              {isUnavailable ? (
                <p className="font-primary text-2xl font-bold tracking-tight text-muted tabular-nums">
                  Belum tersedia
                </p>
              ) : (
                <p className="font-primary text-3xl font-bold tracking-tight text-foreground tabular-nums">
                  {formatMetricValue(value)}
                </p>
              )}
            </div>

            <p className="mt-2 text-xs text-muted">{contextLabel}</p>
          </button>
        );
      })}
    </section>
  );
}
