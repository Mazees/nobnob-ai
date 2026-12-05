"use client";

import Link from "next/link";
import { SkeletonGroup, SkeletonRows } from "@/components/Skeleton";
import { formatMetricValue } from "./analyticsFormatters";

export function TopPostsSection({
  topPosts,
  loading = false,
}) {
  const posts = topPosts ?? [];

  return (
    <section
      aria-label="Peringkat konten tertaut"
      className="rounded-card border border-border bg-surface p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <h2 className="font-primary text-base font-bold text-foreground">
          Peringkat Konten
        </h2>
        {posts.length > 0 && (
          <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-semibold text-muted tabular-nums">
            {posts.length} video
          </span>
        )}
      </div>

      {loading && posts.length === 0 ? (
        <SkeletonGroup label="Memuat peringkat konten"><SkeletonRows count={3} kind="table" /></SkeletonGroup>
      ) : posts.length === 0 ? (
        <div className="py-8 text-center text-xs text-muted">
          Belum ada konten tertaut pada periode ini.
        </div>
      ) : (
        <>
          <div className="mt-3 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted">
                  <th className="px-3 py-2.5 font-medium">#</th>
                  <th className="px-3 py-2.5 font-medium">Konten</th>
                  <th className="px-3 py-2.5 text-right font-medium">Views</th>
                  <th className="px-3 py-2.5 text-right font-medium">Likes</th>
                  <th className="px-3 py-2.5 text-right font-medium">Comments</th>
                  <th className="px-3 py-2.5 text-right font-medium">Shares</th>
                  <th className="px-3 py-2.5 text-right font-medium">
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
                      <td className="px-3 py-3 font-primary text-xs font-bold text-primary tabular-nums">
                        #{post.rank}
                      </td>
                      <td className="max-w-[280px] px-3 py-3">
                        {detailHref ? (
                          <Link
                            href={detailHref}
                            className="wrap-anywhere text-sm font-semibold text-foreground hover:text-primary"
                          >
                            {post.title}
                          </Link>
                        ) : (
                          <span className="wrap-anywhere text-sm font-semibold text-foreground">
                            {post.title}
                          </span>
                        )}
                        <p className="mt-0.5 text-xs text-muted">
                          {post.uploadDateLabelId ?? post.uploadDateWib ?? "-"}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums">
                        {formatMetricValue(post.metrics?.views)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {formatMetricValue(post.metrics?.likes)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {formatMetricValue(post.metrics?.comments)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {formatMetricValue(post.metrics?.shares)}
                      </td>
                      <td className="px-3 py-3 text-right">
                        {detailHref ? (
                          <Link
                            href={detailHref}
                            className="inline-flex h-8 items-center rounded-control px-2.5 text-xs font-semibold text-primary hover:bg-accent"
                          >
                            Buka →
                          </Link>
                        ) : (
                          <span className="text-xs text-muted">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="mt-3 grid gap-2.5 md:hidden">
            {posts.map((post) => {
              const detailHref = post.href || (post.postId ? `/dashboard/posts/${post.postId}` : null);
              return (
                <li
                  key={post.videoId || post.postId || post.rank}
                  className="rounded-control border border-border bg-background p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-primary text-xs font-bold text-primary tabular-nums">
                        #{post.rank}
                      </span>
                      <h3 className="mt-0.5 wrap-anywhere text-sm font-semibold text-foreground">
                        {post.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-muted">
                        {post.uploadDateLabelId ?? post.uploadDateWib ?? "-"}
                      </p>
                    </div>
                    {detailHref && (
                      <Link
                        href={detailHref}
                        className="inline-flex h-8 shrink-0 items-center rounded-control border border-border bg-surface px-2.5 text-xs font-semibold text-primary hover:bg-accent"
                      >
                        Buka →
                      </Link>
                    )}
                  </div>

                  <dl className="mt-2.5 grid grid-cols-4 gap-2 rounded-control border border-border/70 bg-surface p-2.5 text-xs">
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
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
