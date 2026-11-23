import { formatTimestampInWib } from "@/utils/time/wib";

export const MAX_ANALYTICS_RANGE_DAYS = 90;

export const METRIC_CONFIGS = [
  {
    key: "views",
    label: "Views",
    description: "Total penayangan video tertaut",
    cardBg: "bg-sky-soft",
    badgeClass: "bg-surface/80 text-foreground border-border",
    chartColor: "#96216f",
    dotStroke: "#771957",
  },
  {
    key: "likes",
    label: "Likes",
    description: "Total suka pada video tertaut",
    cardBg: "bg-accent",
    badgeClass: "bg-surface/80 text-primary border-primary/20",
    chartColor: "#b42785",
    dotStroke: "#741953",
  },
  {
    key: "comments",
    label: "Comments",
    description: "Total komentar pada video tertaut",
    cardBg: "bg-lavender-soft",
    badgeClass: "bg-surface/80 text-foreground border-border",
    chartColor: "#4f46e5",
    dotStroke: "#3730a3",
  },
  {
    key: "shares",
    label: "Shares",
    description: "Total bagikan pada video tertaut",
    cardBg: "bg-coral-soft",
    badgeClass: "bg-surface/80 text-foreground border-border",
    chartColor: "#be185d",
    dotStroke: "#831843",
  },
];

const INTEGER_FORMATTER = new Intl.NumberFormat("id-ID");

/**
 * Format a nullable non-negative metric value with Indonesian thousand separators.
 * Preserves 0 as "0" and represents null/undefined as "—".
 */
export function formatMetricValue(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "—";
  }
  return INTEGER_FORMATTER.format(value);
}

/**
 * Format compact numbers for SVG chart Y-axis ticks (e.g., 12.400 -> "12,4 rb").
 */
export function formatCompactNumber(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "0";
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    const text = Number.isInteger(millions)
      ? String(millions)
      : millions.toFixed(1).replace(".", ",");
    return `${text} jt`;
  }
  if (value >= 1_000) {
    const thousands = value / 1_000;
    const text = Number.isInteger(thousands)
      ? String(thousands)
      : thousands.toFixed(1).replace(".", ",");
    return `${text} rb`;
  }
  return INTEGER_FORMATTER.format(value);
}

/**
 * Format an ISO timestamp in WIB ("DD MMM YYYY, HH:mm WIB").
 */
export function formatFetchedAtWib(isoValue) {
  if (!isoValue) return null;
  const formatted = formatTimestampInWib(isoValue);
  if (!formatted) return null;
  const commaIdx = formatted.labelDateId.indexOf(",");
  const datePart =
    commaIdx >= 0
      ? formatted.labelDateId.slice(commaIdx + 1).trim()
      : formatted.labelDateId;
  return `${datePart}, ${formatted.timeWib} WIB`;
}

/**
 * Compute 5 clean evenly spaced Y-axis ticks starting at 0.
 */
export function computeNiceAxisScale(maxValue) {
  if (!Number.isFinite(maxValue) || maxValue <= 0) {
    return { max: 4, ticks: [0, 1, 2, 3, 4] };
  }

  const rawStep = maxValue / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const candidates = [1, 1.5, 2, 2.5, 3, 4, 5, 8, 10];
  const niceNorm = candidates.find((c) => c >= normalized) ?? 10;
  const step = niceNorm * magnitude;
  const max = step * 4;

  return {
    max,
    ticks: [0, step, step * 2, step * 3, max],
  };
}

/**
 * Pick non-overlapping X-axis tick indices for a continuous daily series.
 */
export function selectXAxisTickIndices(length, maxLabels = 6) {
  if (length <= 0) return [];
  if (length <= maxLabels) {
    return Array.from({ length }, (_, index) => index);
  }

  const step = Math.ceil((length - 1) / (maxLabels - 1));
  const indices = [];
  const lastThreshold = length - 1 - Math.floor(step * 0.55);

  for (let i = 0; i <= lastThreshold; i += step) {
    indices.push(i);
  }

  if (indices[indices.length - 1] !== length - 1) {
    indices.push(length - 1);
  }

  return indices;
}

export function getMetricConfig(metricKey) {
  return METRIC_CONFIGS.find((item) => item.key === metricKey) ?? METRIC_CONFIGS[0];
}
