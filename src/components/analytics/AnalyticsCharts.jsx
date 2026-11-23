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

function ChartEmptyState({
  title,
  description,
  showLiveAction = false,
  onSwitchToSimulation,
  isSimulation = false,
}) {
  return (
    <div className="flex min-h-[244px] flex-col items-center justify-center rounded-control border border-dashed border-border bg-background/60 px-5 py-8 text-center">
      <p className="font-primary text-base font-bold text-foreground">{title}</p>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted">
        {description}
      </p>
      {showLiveAction && !isSimulation && onSwitchToSimulation && (
        <button
          type="button"
          onClick={onSwitchToSimulation}
          className="mt-4 inline-flex min-h-11 items-center rounded-control border border-primary/30 bg-accent px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-sidebar-active"
        >
          Pratinjau dengan Simulasi S1-07 →
        </button>
      )}
    </div>
  );
}

function DayReadoutStrip({ activeBucket, metricConfig }) {
  if (!activeBucket) {
    return (
      <p className="min-h-6 text-xs text-muted">
        Arahkan kursor atau pilih titik tanggal pada grafik untuk melihat rincian hari WIB.
      </p>
    );
  }

  const metricVal = activeBucket[metricConfig.key];
  const metricMissing =
    activeBucket.uploadsCount > 0 && !activeBucket.hasMetrics;

  return (
    <div className="flex min-h-6 flex-wrap items-center justify-between gap-2 rounded-control bg-background px-3 py-1.5 text-xs">
      <span className="font-semibold text-foreground">
        {activeBucket.labelId} (WIB)
      </span>
      <span className="flex flex-wrap items-center gap-3 text-muted tabular-nums">
        <span>
          {activeBucket.uploadsCount} video diunggah
        </span>
        <strong className="text-foreground">
          {metricConfig.label}:{" "}
          {metricMissing ? "Belum tersedia" : formatMetricValue(metricVal)}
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
          bucket.uploadsCount > 0 && bucket.hasMetrics && val === 0;
        const barHeight =
          val > 0 ? Math.max(4, rawHeight) : hasZeroUploadMarker ? 3 : 0;
        const barY = BASELINE_Y - barHeight;
        const isActive = activeDateWib === bucket.dateWib;
        const isMissingDay = bucket.uploadsCount > 0 && !bucket.hasMetrics;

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
      isMissingDay: bucket.uploadsCount > 0 && !bucket.hasMetrics,
    };
  });

  const linePath =
    points.length > 0
      ? points
          .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
          .join(" ")
      : "";

  const areaPath =
    points.length >= 2
      ? `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${BASELINE_Y.toFixed(2)} L ${points[0].x.toFixed(2)} ${BASELINE_Y.toFixed(2)} Z`
      : "";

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
  isSimulation,
  onSwitchToSimulation,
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

  const hasUnavailableUploads =
    (totals?.linkedPostsCount ?? 0) > 0 &&
    (totals?.[activeMetric] === null || activeMetricBreakdown?.status === "unavailable");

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

  const partialMissingDays = dailySeries.some(
    (bucket) => bucket.uploadsCount > 0 && !bucket.hasMetrics,
  );

  return (
    <section aria-label="Filter tanggal unggah dan grafik analitik" className="grid gap-4">
      <div className="rounded-card border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted">
              Periode Tanggal Unggah (WIB):
            </span>
            <div
              role="group"
              aria-label="Filter periode analitik"
              className="inline-flex flex-wrap rounded-control border border-border bg-background p-1"
            >
              {PERIOD_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={period === option.id}
                  onClick={() => handlePeriodClick(option.id)}
                  className={`min-h-11 rounded-[6px] px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    period === option.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted">Metrik Grafik:</span>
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
                  className={`min-h-11 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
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
        </div>

        {period === "custom" && (
          <form
            onSubmit={handleCustomSubmit}
            className="mt-4 flex flex-wrap items-end gap-3 border-t border-border pt-4"
          >
            <label className="grid gap-1 text-xs font-medium text-foreground">
              <span>Dari tanggal (WIB)</span>
              <input
                type="date"
                value={draftFrom}
                onChange={(event) => {
                  setDraftFrom(event.target.value);
                  setRangeError("");
                }}
                className="min-h-11 rounded-control border border-border bg-surface px-3 py-2 text-sm"
              />
            </label>
            <label className="grid gap-1 text-xs font-medium text-foreground">
              <span>Sampai tanggal (WIB)</span>
              <input
                type="date"
                value={draftTo}
                onChange={(event) => {
                  setDraftTo(event.target.value);
                  setRangeError("");
                }}
                className="min-h-11 rounded-control border border-border bg-surface px-3 py-2 text-sm"
              />
            </label>
            <button
              type="submit"
              className="min-h-11 rounded-control bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              Terapkan Rentang
            </button>
            {rangeError && (
              <p role="alert" className="w-full text-xs font-medium text-danger">
                {rangeError}
              </p>
            )}
          </form>
        )}

        {periodInfo && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted">
            <span>
              Menampilkan jendela{" "}
              <strong className="text-foreground">
                {periodInfo.fromWib} s.d. {periodInfo.toWib}
              </strong>{" "}
              ({periodInfo.daysCount} hari WIB)
            </span>
            <span>
              {coverage?.labelId ?? "Memuat cakupan data…"}
            </span>
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="flex flex-col justify-between gap-3 rounded-card border border-border bg-surface p-4 sm:p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-primary text-lg font-bold text-foreground">
                Distribusi {metricConfig.label} Harian
              </h2>
              <span className="rounded-full bg-background px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                Per tanggal unggah WIB
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              Total metrik terkini dari video tertaut yang diunggah pada setiap hari WIB.
            </p>
          </div>

          {loading && !reportData ? (
            <div className="min-h-[244px] animate-pulse rounded-control bg-background" />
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
          ) : hasUnavailableUploads ? (
            <ChartEmptyState
              title={`Statistik ${metricConfig.label} belum tersedia`}
              description={`Ditemukan ${totals.linkedPostsCount} video tertaut pada rentang ini, tetapi nilai ${metricConfig.label} dari TikTok belum tersedia atau belum disinkronkan.`}
              showLiveAction
              isSimulation={isSimulation}
              onSwitchToSimulation={onSwitchToSimulation}
            />
          ) : (
            <ChartEmptyState
              title="Belum ada video pada rentang ini"
              description="Tidak ada video tertaut yang diunggah pada rentang tanggal WIB yang dipilih. Coba pilih rentang 30 Hari atau Rentang Khusus."
              showLiveAction
              isSimulation={isSimulation}
              onSwitchToSimulation={onSwitchToSimulation}
            />
          )}
        </article>

        <article className="flex flex-col justify-between gap-3 rounded-card border border-border bg-surface p-4 sm:p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-primary text-lg font-bold text-foreground">
                Tren {metricConfig.label} per Tanggal Unggah
              </h2>
              <span className="rounded-full bg-background px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                Seri {dailySeries.length || (period === "7d" ? 7 : 30)} hari WIB
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              Perbandingan capaian metrik terkini antartanggal unggah (bukan riwayat pertumbuhan harian masa lalu).
            </p>
          </div>

          {loading && !reportData ? (
            <div className="min-h-[244px] animate-pulse rounded-control bg-background" />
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
          ) : hasUnavailableUploads ? (
            <ChartEmptyState
              title={`Tren ${metricConfig.label} menunggu data TikTok`}
              description="Nilai metrik tidak diestimasi atau diisi nol palsu sebelum data sinkronisasi TikTok diterima."
              showLiveAction
              isSimulation={isSimulation}
              onSwitchToSimulation={onSwitchToSimulation}
            />
          ) : (
            <ChartEmptyState
              title="Grafik tren masih kosong"
              description="Grafik akan terisi otomatis setelah ada Post berstatus Sudah Upload dengan tautan video TikTok pada periode ini."
              showLiveAction
              isSimulation={isSimulation}
              onSwitchToSimulation={onSwitchToSimulation}
            />
          )}
        </article>
      </div>

      {hasAnyMetricData && partialMissingDays && (
        <p className="text-xs text-muted">
          Catatan: Penanda kuning menandakan ada video yang diunggah pada tanggal WIB tersebut namun metriknya belum tersedia dari TikTok.
        </p>
      )}
    </section>
  );
}
