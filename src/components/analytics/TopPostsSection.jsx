"use client";

import Link from "next/link";
import { formatMetricValue } from "./analyticsFormatters";

const METRICS_STATUS_BADGES = {
  available: {
    label: "Lengkap",
    className: "bg-success-soft text-success border-success/20",
  },
  partial: {
    label: "Sebagian",
    className: "bg-warning-soft text-warning border-warning/30",
  },
  unavailable: {
    label: "Belum tersedia",
    className: "bg-background text-muted border-border",
  },
};

function MetricsStatusBadge({ status }) {
  const badge = METRICS_STATUS_BADGES[status] ?? METRICS_STATUS_BADGES.unavailable;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
    >
      {badge.label}
    </span>
  );
}

export function TopPostsSection({
  topPosts,
  coverage,
  loading = false,
}) {
  const posts = topPosts ?? [];
  const excludedCount = coverage?.excludedOutsidePeriodCount ?? 0;

  return (
    <section
      aria-label="Peringkat konten tertaut"
      className="rounded-card border border-border bg-surface p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="font-primary text-xl font-bold text-foreground">
            Peringkat Konten Tertaut
          </h2>
          <p className="mt-1 text-xs text-muted">
            Diurutkan berdasarkan Views tertinggi pada periode tanggal unggah WIB (nilai 0 sah di atas data belum tersedia).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-border bg-background px-3 py-1 font-semibold text-foreground tabular-nums">
            {posts.length} video pada periode
          </span>
          {excludedCount > 0 && (
            <span className="rounded-full border border-border bg-accent px-3 py-1 font-medium text-primary tabular-nums">
              {excludedCount} di luar rentang
            </span>
          )}
        </div>
      </div>

      {loading && posts.length === 0 ? (
        <div role="status" className="py-10 text-center text-sm text-muted">
          Memuat peringkat video tertaut…
        </div>
      ) : posts.length === 0 ? (
        <div className="py-12 text-center">
          <p className="font-primary text-base font-bold text-foreground">
            {excludedCount > 0
              ? "Tidak ada video tertaut pada rentang tanggal ini"
              : "Belum ada konten TikTok tertaut"}
          </p>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-muted">
            {excludedCount > 0
              ? `Terdapat ${excludedCount} video tertaut di luar rentang tanggal WIB yang dipilih. Ubah ke 30 Hari atau Rentang Khusus untuk melihatnya.`
              : "Tautkan URL video TikTok pada Post berstatus Sudah Upload di halaman Posts agar performa video dapat dihitung."}
          </p>
          <div className="mt-5">
            <Link
              href="/dashboard/posts"
              className="inline-flex min-h-11 items-center rounded-control border border-border bg-surface px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-accent"
            >
              Kelola Posts →
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted">
                  <th className="px-3 py-3 font-medium">#</th>
                  <th className="px-3 py-3 font-medium">Judul Post &amp; Tanggal Unggah (WIB)</th>
                  <th className="px-3 py-3 text-right font-medium">Views</th>
                  <th className="px-3 py-3 text-right font-medium">Likes</th>
                  <th className="px-3 py-3 text-right font-medium">Comments</th>
                  <th className="px-3 py-3 text-right font-medium">Shares</th>
                  <th className="px-3 py-3 font-medium">Status Statistik</th>
                  <th className="px-3 py-3 text-right font-medium">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => {
                  const detailHref = post.href || (post.postId ? `/dashboard/posts/${post.postId}` : null);
                  return (
                    <tr
                      key={post.videoId || post.postId || post.rank}
                      className="border-b border-border last:border-b-0 hover:bg-background/70"
                    >
                      <td className="px-3 py-4 font-primary text-sm font-bold text-primary tabular-nums">
                        #{post.rank}
                      </td>
                      <td className="max-w-[300px] px-3 py-4">
                        {detailHref ? (
                          <Link
                            href={detailHref}
                            className="wrap-anywhere font-semibold text-foreground hover:text-primary"
                          >
                            {post.title}
                          </Link>
                        ) : (
                          <span className="wrap-anywhere font-semibold text-foreground">
                            {post.title}
                          </span>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                          <span>{post.uploadDateLabelId ?? post.uploadDateWib ?? "Tanggal tidak tersedia"}</span>
                          {post.videoId && (
                            <span className="rounded bg-background px-1.5 py-0.5 font-mono text-[11px]">
                              ID {post.videoId}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-4 text-right font-semibold tabular-nums">
                        {formatMetricValue(post.metrics?.views)}
                      </td>
                      <td className="px-3 py-4 text-right tabular-nums">
                        {formatMetricValue(post.metrics?.likes)}
                      </td>
                      <td className="px-3 py-4 text-right tabular-nums">
                        {formatMetricValue(post.metrics?.comments)}
                      </td>
                      <td className="px-3 py-4 text-right tabular-nums">
                        {formatMetricValue(post.metrics?.shares)}
                      </td>
                      <td className="px-3 py-4">
                        <MetricsStatusBadge status={post.metricsStatus} />
                      </td>
                      <td className="px-3 py-4 text-right">
                        {detailHref ? (
                          <Link
                            href={detailHref}
                            className="inline-flex min-h-11 items-center rounded-control px-2.5 py-2 text-xs font-semibold text-primary hover:bg-accent"
                          >
                            Buka Post →
                          </Link>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="mt-4 grid gap-3 md:hidden">
            {posts.map((post) => {
              const detailHref = post.href || (post.postId ? `/dashboard/posts/${post.postId}` : null);
              return (
                <li
                  key={post.videoId || post.postId || post.rank}
                  className="rounded-control border border-border bg-background p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-primary text-xs font-bold text-primary tabular-nums">
                        Peringkat #{post.rank}
                      </span>
                      <h3 className="mt-0.5 wrap-anywhere text-sm font-semibold text-foreground">
                        {post.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-muted">
                        {post.uploadDateLabelId ?? post.uploadDateWib ?? "Tanggal tidak tersedia"}
                      </p>
                    </div>
                    <MetricsStatusBadge status={post.metricsStatus} />
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 rounded-control border border-border/70 bg-surface p-3 text-xs sm:grid-cols-4">
                    <div>
                      <dt className="text-muted">Views</dt>
                      <dd className="mt-0.5 font-semibold text-foreground tabular-nums">
                        {formatMetricValue(post.metrics?.views)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Likes</dt>
                      <dd className="mt-0.5 font-semibold text-foreground tabular-nums">
                        {formatMetricValue(post.metrics?.likes)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Comments</dt>
                      <dd className="mt-0.5 font-semibold text-foreground tabular-nums">
                        {formatMetricValue(post.metrics?.comments)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Shares</dt>
                      <dd className="mt-0.5 font-semibold text-foreground tabular-nums">
                        {formatMetricValue(post.metrics?.shares)}
                      </dd>
                    </div>
                  </dl>

                  {detailHref && (
                    <div className="mt-3">
                      <Link
                        href={detailHref}
                        className="inline-flex min-h-11 w-full items-center justify-center rounded-control border border-border bg-surface px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-accent"
                      >
                        Buka Detail Post →
                      </Link>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
