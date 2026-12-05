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

export function AnalyticsKpiGrid({
  totals,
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
            className="rounded-card border border-border bg-surface p-3.5 motion-safe:animate-pulse"
          >
            <div className="h-4 w-20 rounded bg-background" />
            <div className="mt-3 h-7 w-24 rounded bg-background" />
          </div>
        ))}
      </section>
    );
  }

  return (
    <section
      aria-label="Ringkasan metrik utama"
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      {METRIC_CONFIGS.map((metric) => {
        const value = totals?.[metric.key] ?? null;
        const isActive = activeMetric === metric.key;
        const isUnavailable = value === null || value === undefined;

        return (
          <button
            key={metric.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectMetric(metric.key)}
            className={`group flex flex-col justify-between rounded-card border bg-surface p-3.5 text-left transition-colors ${
              isActive
                ? "border-primary ring-1 ring-primary/25"
                : "border-border hover:border-primary/40"
            }`}
          >
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted group-hover:text-foreground">
              <span className="grid size-7 place-items-center rounded-control border border-border/70 bg-background/60">
                <MetricIcon metricKey={metric.key} />
              </span>
              <span>{metric.label}</span>
            </span>

            <p className="mt-2.5 font-primary text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {isUnavailable ? "-" : formatMetricValue(value)}
            </p>
          </button>
        );
      })}
    </section>
  );
}
