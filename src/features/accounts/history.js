const metrics = ["views", "likes", "comments", "shares"];
const count = value => {
  if (typeof value === "number") return Number.isSafeInteger(value) && value >= 0 ? value : null;
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const n = Number(value); return Number.isSafeInteger(n) ? n : null;
  }
  return null;
};
export function safeHttps(value) {
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password ? url.href : null; }
  catch { return null; }
}
export function normalizeTikTokVideo(raw) {
  if (typeof raw?.id !== "string" || !/^\d+$/.test(raw.id)) return null;
  const timestamp = count(raw.create_time);
  const ms = timestamp === null ? NaN : timestamp * 1000;
  return {
    id: raw.id, title: typeof raw.title === "string" ? raw.title : "",
    description: typeof raw.video_description === "string" ? raw.video_description : "",
    published_at: Number.isFinite(ms) && ms > 0 && ms <= 8640000000000000 ? new Date(ms).toISOString() : null,
    duration_seconds: count(raw.duration), cover_url: safeHttps(raw.cover_image_url),
    share_url: safeHttps(raw.share_url),
    metrics: { views: count(raw.view_count), likes: count(raw.like_count),
      comments: count(raw.comment_count), shares: count(raw.share_count) },
  };
}
export function summarizeAccountHistory(videos, before) {
  const eligible = [], excluded = { missing_date: 0, after_target: 0, missing_statistics: 0, zero_views: 0 };
  for (const video of videos) {
    const time = Date.parse(video.published_at);
    if (!Number.isFinite(time)) { excluded.missing_date++; continue; }
    if (time >= before.getTime()) { excluded.after_target++; continue; }
    if (!metrics.every(key => Number.isSafeInteger(video.metrics[key]) && video.metrics[key] >= 0)) { excluded.missing_statistics++; continue; }
    if (video.metrics.views === 0) { excluded.zero_views++; continue; }
    eligible.push(video);
  }
  const totals = Object.fromEntries(metrics.map(key => [key, eligible.length ? eligible.reduce((sum, video) => sum + video.metrics[key], 0) : null]));
  const ratios = {};
  const clippedRates = [];
  for (const key of ["likes", "comments", "shares"]) {
    const name = { likes: "historical_like_rate", comments: "historical_comment_rate", shares: "historical_share_rate" }[key];
    const ratio = eligible.length ? totals[key] / totals.views : null;
    if (ratio !== null && ratio > 1) clippedRates.push(name);
    ratios[name] = ratio === null ? null : Math.round(Math.min(1, ratio) * 10000) / 10000;
  }
  return { eligible_videos: eligible.length, excluded, totals,
    average_views: eligible.length ? totals.views / eligible.length : null, ...ratios, clipped_rates: clippedRates };
}
export async function collectAccountHistory({ getPage, before = new Date(), signal, budgetMs = 30000, retries = 2 }) {
  const deadline = AbortSignal.timeout(budgetMs);
  const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;
  const byId = new Map(), seen = new Set();
  let cursor = null, pages = 0, complete = false, reason = null, invalid = 0;
  let fetchedAt = null;
  try {
    for (;;) {
      combined.throwIfAborted();
      let page;
      for (let attempt = 0; ; attempt++) {
        try { page = await getPage(cursor, combined); break; }
        catch (error) {
          if (!error.retryable || attempt >= retries || combined.aborted) throw error;
          const { setTimeout } = await import("node:timers/promises");
          await setTimeout(Math.max(250 * 2 ** attempt, error.retryAfterMs || 0), undefined, { signal: combined });
        }
      }
      pages++;
      if (Number.isFinite(Date.parse(page.fetched_at)) && (!fetchedAt || page.fetched_at < fetchedAt)) fetchedAt = page.fetched_at;
      for (const video of page.videos) {
        if (!video) invalid++; else byId.set(video.id, video);
      }
      if (!page.has_more) { complete = invalid === 0; reason = invalid ? "invalid_video" : null; cursor = null; break; }
      if (page.cursor == null || page.cursor === cursor || seen.has(page.cursor)) { reason = "repeated_cursor"; break; }
      cursor = page.cursor; seen.add(cursor);
    }
  } catch (error) {
    signal?.throwIfAborted();
    if (error.permanent || ["TIKTOK_CONNECTION_CHANGED","TIKTOK_RECONNECT_REQUIRED"].includes(error.code)) throw error;
    reason = combined.aborted ? "timeout" : error.retryable ? "provider_temporarily_unavailable" : "provider_error";
  }
  const videos = [...byId.values()];
  const summary = summarizeAccountHistory(videos, before);
  return { videos, coverage: { status: complete ? "complete" : pages ? "partial" : "failed",
    pages, video_count: videos.length, invalid_video_count: invalid, remaining_cursor: cursor,
    fetched_at: fetchedAt, reason, before: before.toISOString(),
    prediction_ready: complete && summary.eligible_videos > 0 }, summary };
}
