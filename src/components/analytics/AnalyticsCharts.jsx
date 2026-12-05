"use client";

import { useId, useState } from "react";
import { diffDaysYmd, isValidYmd } from "@/utils/time/wib";
import {
  MAX_ANALYTICS_RANGE_DAYS,
  METRIC_CONFIGS,
  computeNiceAxisScale,
  formatCompactNumber,
  formatMetricValue,
  getMetricConfig,
  selectXAxisTickIndices,
} from "./analyticsFormatters";

const PERIOD_OPTIONS = [
  { id: "7d", label: "7 Hari" },
  { id: "30d", label: "30 Hari" },
  { id: "custom", label: "Rentang Khusus" },
];

const SVG_WIDTH = 640;
const SVG_HEIGHT = 244;
const PAD_LEFT = 52;
const PAD_RIGHT = 18;
const PAD_TOP = 18;
const PAD_BOTTOM = 36;
const PLOT_WIDTH = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_HEIGHT = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;
const BASELINE_Y = PAD_TOP + PLOT_HEIGHT;

function ChartEmptyState({ title }) {
  return (
    <div className="flex min-h-[200px] items-center justify-center rounded-control border border-dashed border-border bg-background/40 px-4 py-6 text-center">
      <p className="text-xs text-muted">{title}</p>
    </div>
  );
}

function DayReadoutStrip({ activeBucket, metricConfig }) {
  if (!activeBucket) {
    return null;
  }

  const metricVal = activeBucket[metricConfig.key];
  const metricMissing =
    activeBucket.uploadsCount > 0 && typeof activeBucket[metricConfig.key] !== "number";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-background px-2.5 py-1 text-xs">
      <span className="font-semibold text-foreground">
        {activeBucket.labelId}
      </span>
      <span className="flex flex-wrap items-center gap-3 text-muted tabular-nums">
        <span>{activeBucket.uploadsCount} video</span>
        <strong className="text-foreground">
          {metricConfig.label}:{" "}
          {metricMissing ? "-" : formatMetricValue(metricVal)}
        </strong>
      </span>
    </div>
  );
}

function DailyBarChart({
  dailySeries,
  metricConfig,
  scale,
  xTicks,
  activeDateWib,
  onSelectDateWib,
}) {
  const count = dailySeries.length;
  const slotWidth = count > 0 ? PLOT_WIDTH / count : PLOT_WIDTH;
  const barWidth = Math.max(3, Math.min(34, slotWidth * 0.62));
  const barRadius = Math.min(6, barWidth / 2);

  return (
    <svg
      viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
      role="img"
      aria-label={`Grafik batang ${metricConfig.label} harian berdasarkan tanggal unggah WIB`}
      className="h-auto w-full select-none overflow-visible"
    >
      {scale.ticks.map((tickValue) => {
        const y = BASELINE_Y - (tickValue / scale.max) * PLOT_HEIGHT;
        return (
          <g key={tickValue}>
            <line
              x1={PAD_LEFT}
              y1={y}
              x2={SVG_WIDTH - PAD_RIGHT}
              y2={y}
              stroke="#dce1e0"
              strokeDasharray={tickValue === 0 ? undefined : "4 4"}
              strokeWidth="1"
            />
            <text
              x={PAD_LEFT - 8}
              y={y + 4}
              textAnchor="end"
              fill="#5f5a61"
              fontSize="11"
            >
              {formatCompactNumber(tickValue)}
            </text>
          </g>
        );
      })}

      {dailySeries.map((bucket, index) => {
        const val = typeof bucket[metricConfig.key] === "number" ? bucket[metricConfig.key] : 0;
        const barX = PAD_LEFT + index * slotWidth + (slotWidth - barWidth) / 2;
        const slotX = PAD_LEFT + index * slotWidth;
        const ratio = scale.max > 0 ? Math.min(1, val / scale.max) : 0;
        const rawHeight = ratio * PLOT_HEIGHT;
        const hasZeroUploadMarker =
          bucket.uploadsCount > 0 && typeof bucket[metricConfig.key] === "number" && val === 0;
        const barHeight =
          val > 0 ? Math.max(4, rawHeight) : hasZeroUploadMarker ? 3 : 0;
        const barY = BASELINE_Y - barHeight;
        const isActive = activeDateWib === bucket.dateWib;
        const isMissingDay = bucket.uploadsCount > 0 && typeof bucket[metricConfig.key] !== "number";

        return (
          <g
            key={bucket.dateWib}
            tabIndex={0}
            role="button"
            aria-label={`${bucket.labelId}: ${bucket.uploadsCount} video, ${metricConfig.label} ${isMissingDay ? "belum tersedia" : formatMetricValue(val)}`}
            onMouseEnter={() => onSelectDateWib(bucket.dateWib)}
            onFocus={() => onSelectDateWib(bucket.dateWib)}
            onClick={() => onSelectDateWib(bucket.dateWib)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelectDateWib(bucket.dateWib);
              }
            }}
            className="cursor-pointer outline-none"
          >
            <rect
              x={barX}
              y={PAD_TOP}
              width={barWidth}
              height={PLOT_HEIGHT}
              rx={barRadius}
              fill={isActive ? "#fdf0fa" : "#f6f9f9"}
            />

            {barHeight > 0 && (
              <rect
                x={barX}
                y={barY}
                width={barWidth}
                height={barHeight}
                rx={barRadius}
                fill={metricConfig.chartColor}
                opacity={isActive ? 1 : 0.86}
              />
            )}

            {isMissingDay && (
              <rect
                x={barX}
                y={BASELINE_Y - 6}
                width={barWidth}
                height={6}
                rx={2}
                fill="#fef3c7"
                stroke="#854d0e"
                strokeWidth="1"
              />
            )}

            {isActive && (
              <line
                x1={barX + barWidth / 2}
                y1={PAD_TOP}
                x2={barX + barWidth / 2}
                y2={BASELINE_Y}
                stroke={metricConfig.chartColor}
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />
            )}

            <rect
              x={slotX}
              y={PAD_TOP}
              width={slotWidth}
              height={PLOT_HEIGHT}
              fill="transparent"
            />
          </g>
        );
      })}

      {xTicks.map((index) => {
        const bucket = dailySeries[index];
        if (!bucket) return null;
        const centerX = PAD_LEFT + index * slotWidth + slotWidth / 2;
        return (
          <text
            key={bucket.dateWib}
            x={centerX}
            y={SVG_HEIGHT - 12}
            textAnchor="middle"
            fill="#5f5a61"
            fontSize="11"
          >
            {bucket.shortLabelId}
          </text>
        );
      })}
    </svg>
  );
}

function DailyTrendChart({
  dailySeries,
  metricConfig,
  scale,
  xTicks,
  activeDateWib,
  onSelectDateWib,
}) {
  const gradientId = useId();
  const count = dailySeries.length;
  const slotWidth = count > 0 ? PLOT_WIDTH / count : PLOT_WIDTH;

  const points = dailySeries.map((bucket, index) => {
    const val = typeof bucket[metricConfig.key] === "number" ? bucket[metricConfig.key] : 0;
    const x =
      count === 1
        ? PAD_LEFT + PLOT_WIDTH / 2
        : PAD_LEFT + index * slotWidth + slotWidth / 2;
    const ratio = scale.max > 0 ? Math.min(1, val / scale.max) : 0;
    const y = BASELINE_Y - ratio * PLOT_HEIGHT;
    return {
      bucket,
      val,
      x,
      y,
      isMissingDay: bucket.uploadsCount > 0 && typeof bucket[metricConfig.key] !== "number",
    };
  });

  const segments = [[]];
  for (const point of points) {
    if (point.isMissingDay) segments.push([]);
    else segments.at(-1).push(point);
  }
  const linePath = segments.map(segment => segment.map((pt, index) =>
    `${index === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`
  ).join(" ")).join(" ");
  const areaPath = segments.filter(segment => segment.length >= 2).map(segment => {
    const path = segment.map((pt, index) => `${index === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`).join(" ");
    return `${path} L ${segment.at(-1).x.toFixed(2)} ${BASELINE_Y} L ${segment[0].x.toFixed(2)} ${BASELINE_Y} Z`;
  }).join(" ");

  return (
    <svg
      viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
      role="img"
      aria-label={`Grafik tren ${metricConfig.label} berdasarkan tanggal unggah WIB`}
      className="h-auto w-full select-none overflow-visible"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={metricConfig.chartColor} stopOpacity="0.28" />
          <stop offset="100%" stopColor={metricConfig.chartColor} stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {scale.ticks.map((tickValue) => {
        const y = BASELINE_Y - (tickValue / scale.max) * PLOT_HEIGHT;
        return (
          <g key={tickValue}>
            <line
              x1={PAD_LEFT}
              y1={y}
              x2={SVG_WIDTH - PAD_RIGHT}
              y2={y}
              stroke="#dce1e0"
              strokeDasharray={tickValue === 0 ? undefined : "4 4"}
              strokeWidth="1"
            />
            <text
              x={PAD_LEFT - 8}
              y={y + 4}
              textAnchor="end"
              fill="#5f5a61"
              fontSize="11"
            >
              {formatCompactNumber(tickValue)}
            </text>
          </g>
        );
      })}

      {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

      {points.length >= 2 && (
        <path
          d={linePath}
          fill="none"
          stroke={metricConfig.chartColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {points.map((pt, index) => {
        const slotX = PAD_LEFT + index * slotWidth;
        const isActive = activeDateWib === pt.bucket.dateWib;
        const showDot =
          isActive ||
          pt.bucket.uploadsCount > 0 ||
          points.length <= 14;

        return (
          <g
            key={pt.bucket.dateWib}
            tabIndex={0}
            role="button"
            aria-label={`${pt.bucket.labelId}: ${pt.bucket.uploadsCount} video, ${metricConfig.label} ${pt.isMissingDay ? "belum tersedia" : formatMetricValue(pt.val)}`}
            onMouseEnter={() => onSelectDateWib(pt.bucket.dateWib)}
            onFocus={() => onSelectDateWib(pt.bucket.dateWib)}
            onClick={() => onSelectDateWib(pt.bucket.dateWib)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelectDateWib(pt.bucket.dateWib);
              }
            }}
            className="cursor-pointer outline-none"
          >
            {isActive && (
              <line
                x1={pt.x}
                y1={PAD_TOP}
                x2={pt.x}
                y2={BASELINE_Y}
                stroke={metricConfig.chartColor}
                strokeOpacity="0.35"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
            )}

            {showDot && (
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? 5.5 : pt.bucket.uploadsCount > 0 ? 4 : 2.5}
                fill={pt.isMissingDay ? "#fef3c7" : "#ffffff"}
                stroke={pt.isMissingDay ? "#854d0e" : metricConfig.dotStroke}
                strokeWidth={isActive ? 2.5 : 2}
              />
            )}

            <rect
              x={slotX}
              y={PAD_TOP}
              width={slotWidth}
              height={PLOT_HEIGHT}
              fill="transparent"
            />
          </g>
        );
      })}

      {xTicks.map((index) => {
        const pt = points[index];
        if (!pt) return null;
        return (
          <text
            key={pt.bucket.dateWib}
            x={pt.x}
            y={SVG_HEIGHT - 12}
            textAnchor="middle"
            fill="#5f5a61"
            fontSize="11"
          >
            {pt.bucket.shortLabelId}
          </text>
        );
      })}
    </svg>
  );
}

export function AnalyticsCharts({
  period,
  customFrom,
  customTo,
  activeMetric,
  onSelectPeriod,
  onApplyCustomRange,
  onSelectMetric,
  reportData,
  loading = false,
}) {
  const [draftFrom, setDraftFrom] = useState(customFrom);
  const [draftTo, setDraftTo] = useState(customTo);
  const [rangeError, setRangeError] = useState("");
  const [selectedDateWib, setSelectedDateWib] = useState(null);

  const metricConfig = getMetricConfig(activeMetric);
  const dailySeries = reportData?.dailySeries ?? [];
  const totals = reportData?.totals;
  const coverage = reportData?.coverage;
  const periodInfo = reportData?.period;

  const activeMetricBreakdown = coverage?.metrics?.[activeMetric];
  const hasAnyMetricData =
    totals &&
    typeof totals[activeMetric] === "number" &&
    dailySeries.length > 0 &&
    activeMetricBreakdown?.status !== "unavailable";

  const maxDailyValue = dailySeries.reduce((max, bucket) => {
    const val = typeof bucket[activeMetric] === "number" ? bucket[activeMetric] : 0;
    return val > max ? val : max;
  }, 0);

  const scale = computeNiceAxisScale(maxDailyValue);
  const xTicks = selectXAxisTickIndices(dailySeries.length, 6);

  const defaultHighlightBucket =
    dailySeries.reduce((best, bucket) => {
      if (bucket.uploadsCount <= 0) return best;
      if (!best) return bucket;
      const bestVal = typeof best[activeMetric] === "number" ? best[activeMetric] : -1;
      const curVal = typeof bucket[activeMetric] === "number" ? bucket[activeMetric] : -1;
      return curVal >= bestVal ? bucket : best;
    }, null) ?? null;

  const activeBucket =
    dailySeries.find((bucket) => bucket.dateWib === selectedDateWib) ??
    defaultHighlightBucket;

  function handlePeriodClick(nextPeriod) {
    setRangeError("");
    if (nextPeriod === "custom") {
      setDraftFrom(periodInfo?.fromWib ?? customFrom);
      setDraftTo(periodInfo?.toWib ?? customTo);
    }
    onSelectPeriod(nextPeriod);
  }

  function handleCustomSubmit(event) {
    event.preventDefault();
    if (!isValidYmd(draftFrom) || !isValidYmd(draftTo)) {
      setRangeError("Isi tanggal mulai dan tanggal akhir WIB dengan format valid.");
      return;
    }
    if (draftFrom > draftTo) {
      setRangeError("Tanggal akhir tidak boleh lebih awal dari tanggal mulai.");
      return;
    }
    const span = diffDaysYmd(draftFrom, draftTo);
    if (span > MAX_ANALYTICS_RANGE_DAYS) {
      setRangeError(
        `Rentang khusus maksimal ${MAX_ANALYTICS_RANGE_DAYS} hari (saat ini ${span} hari).`,
      );
      return;
    }
    setRangeError("");
    onApplyCustomRange(draftFrom, draftTo);
  }

  return (
    <section aria-label="Filter tanggal unggah dan grafik analitik" className="grid gap-4">
      <div className="rounded-card border border-border bg-surface px-3 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Filter periode analitik"
            className="inline-flex flex-wrap rounded-control border border-border bg-background p-0.5"
          >
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={period === option.id}
                onClick={() => handlePeriodClick(option.id)}
                className={`h-8 rounded-[6px] px-3 text-xs font-semibold transition-colors ${
                  period === option.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Pilih metrik grafik"
            className="flex flex-wrap gap-1.5"
          >
            {METRIC_CONFIGS.map((metric) => (
              <button
                key={metric.key}
                type="button"
                aria-pressed={activeMetric === metric.key}
                onClick={() => onSelectMetric(metric.key)}
                className={`h-8 rounded-full border px-3 text-xs font-semibold transition-colors ${
                  activeMetric === metric.key
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {metric.label}
              </button>
            ))}
          </div>
        </div>

        {period === "custom" && (
          <form
            onSubmit={handleCustomSubmit}
            className="mt-2.5 flex flex-wrap items-end gap-2.5 border-t border-border pt-2.5"
          >
            <label className="grid gap-1 text-xs font-medium text-foreground">
              <span>Dari</span>
              <input
                type="date"
                value={draftFrom}
                onChange={(event) => {
                  setDraftFrom(event.target.value);
                  setRangeError("");
                }}
                className="h-8 rounded-control border border-border bg-surface px-2.5 text-xs"
              />
            </label>
            <label className="grid gap-1 text-xs font-medium text-foreground">
              <span>Sampai</span>
              <input
                type="date"
                value={draftTo}
                onChange={(event) => {
                  setDraftTo(event.target.value);
                  setRangeError("");
                }}
                className="h-8 rounded-control border border-border bg-surface px-2.5 text-xs"
              />
            </label>
            <button
              type="submit"
              className="h-8 rounded-control bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              Terapkan
            </button>
            {rangeError && (
              <p role="alert" className="w-full text-xs font-medium text-danger">
                {rangeError}
              </p>
            )}
          </form>
        )}
      </div>

      <p className="text-xs text-muted">Statistik saat ini dikelompokkan menurut tanggal publikasi video, bukan pertambahan statistik setiap hari.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <article className="flex flex-col justify-between gap-3 rounded-card border border-border bg-surface p-4">
          <h2 className="font-primary text-base font-bold text-foreground">
            Distribusi {metricConfig.label} per Tanggal Publikasi
          </h2>

          {loading && !reportData ? (
            <div aria-hidden="true" className="min-h-[200px] rounded-control bg-sidebar-active/65 motion-safe:animate-pulse" />
          ) : hasAnyMetricData ? (
            <>
              <DailyBarChart
                dailySeries={dailySeries}
                metricConfig={metricConfig}
                scale={scale}
                xTicks={xTicks}
                activeDateWib={activeBucket?.dateWib ?? null}
                onSelectDateWib={setSelectedDateWib}
              />
              <DayReadoutStrip activeBucket={activeBucket} metricConfig={metricConfig} />
            </>
          ) : (
            <ChartEmptyState title="Belum ada data pada periode ini." />
          )}
        </article>

        <article className="flex flex-col justify-between gap-3 rounded-card border border-border bg-surface p-4">
          <h2 className="font-primary text-base font-bold text-foreground">
            Perbandingan {metricConfig.label} per Tanggal Publikasi
          </h2>

          {loading && !reportData ? (
            <div aria-hidden="true" className="min-h-[200px] rounded-control bg-sidebar-active/65 motion-safe:animate-pulse" />
          ) : hasAnyMetricData ? (
            <>
              <DailyTrendChart
                dailySeries={dailySeries}
                metricConfig={metricConfig}
                scale={scale}
                xTicks={xTicks}
                activeDateWib={activeBucket?.dateWib ?? null}
                onSelectDateWib={setSelectedDateWib}
              />
              <DayReadoutStrip activeBucket={activeBucket} metricConfig={metricConfig} />
            </>
          ) : (
            <ChartEmptyState title="Belum ada data pada periode ini." />
          )}
        </article>
      </div>
    </section>
  );
}
