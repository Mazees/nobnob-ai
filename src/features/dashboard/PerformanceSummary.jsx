"use client";

import Link from "next/link";
import { Card, QueryError } from "@/features/posts/PostsUi";
import { METRIC_CONFIGS, formatMetricValue, formatFetchedAtWib } from "@/components/analytics/analyticsFormatters";

const dayLabel = value => new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta",
}).format(new Date(value + "T00:00:00+07:00"));

export default function PerformanceSummary({ query, period, onPreview }) {
  const report = query.data?.data;
  const hasMetrics = METRIC_CONFIGS.some(metric => typeof report?.totals?.[metric.key] === "number");
  // Keep the overview focused on useful data, without an inactive statistics card.
  if (!hasMetrics && !query.isError) return null;
  const topPosts = (report?.topPosts ?? []).filter(post => typeof post.metrics?.views === "number").slice(0, 3);
  const fetchedAt = formatFetchedAtWib(query.data?.meta?.fetchedAt);
  return (
    <Card>
      <section aria-label="Ringkasan performa video" aria-busy={query.isFetching}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Performa video</h2>
            {hasMetrics && <p className="mt-1 text-xs text-muted">Video dipublikasikan {dayLabel(report.period.from)} – {dayLabel(report.period.to)} · WIB</p>}
          </div>
          <Link href={`/dashboard/analytics?period=${period}`} className="py-1 text-xs font-semibold text-primary">Lihat Analytics →</Link>
        </div>
        {query.isError && <div className="mt-3">
          <QueryError error={query.error} retry={() => query.refetch()} />
          {query.error?.code === "TIKTOK_RECONNECT_REQUIRED" &&
            <Link href="/dashboard/accounts" className="mt-2 inline-block text-xs font-semibold text-primary">Buka Accounts</Link>}
          {hasMetrics && <p className="mt-2 text-xs text-muted">Menampilkan statistik terakhir yang berhasil dimuat.</p>}
        </div>}
        {hasMetrics && <>
          <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {METRIC_CONFIGS.map(metric => <div key={metric.key}>
              <dt className="text-xs text-muted">{metric.label}</dt>
              <dd className="mt-1 font-primary text-2xl font-bold tabular-nums">{formatMetricValue(report.totals[metric.key])}</dd>
            </div>)}
          </dl>
          <p className="mt-4 text-xs text-muted">Statistik saat ini dari {report.coverage.postsWithMetricsCount} video tertaut{report.coverage.status === "partial" ? " · Sebagian statistik belum tersedia" : ""}.</p>
          {topPosts.length > 0 && <div className="mt-5 border-t border-border pt-4">
            <h3 className="text-xs font-semibold">Konten dengan views tertinggi</h3>
            <ul className="mt-2 divide-y divide-border">
              {topPosts.map(post => <li key={post.postId} className="flex items-center justify-between gap-4 py-2.5">
                <button type="button" onClick={() => onPreview(post.postId)} className="min-w-0 cursor-pointer wrap-anywhere text-left text-sm font-medium hover:text-primary">{post.title}</button>
                <span className="shrink-0 text-xs text-muted">{formatMetricValue(post.metrics.views)} views</span>
              </li>)}
            </ul>
          </div>}
          {fetchedAt && <p className="mt-4 text-right text-[10px] text-muted">Statistik diambil {fetchedAt}</p>}
        </>}
      </section>
    </Card>
  );
}
