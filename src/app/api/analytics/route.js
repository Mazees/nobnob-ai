import { connection } from "next/server";
import { requireUser } from "@/lib/auth/requireUser";
import { success, failure } from "@/lib/api/errors";
import { fetchPage } from "@/lib/tiktok/http.mjs";
import { extractVideo } from "@/lib/tiktok/parser.mjs";
import { createAnalyticsService } from "@/utils/analytics/service";

const VIDEO_CACHE_TTL_MS = 5 * 60 * 1000;
const videoMetricsCache = new Map();

async function resolveVideoMetricFromUrl(videoUrl) {
  if (typeof videoUrl !== "string" || !videoUrl.trim()) return null;
  const normalizedUrl = videoUrl.trim();
  const cached = videoMetricsCache.get(normalizedUrl);
  const nowMs = Date.now();
  if (cached && nowMs - cached.timestampMs < VIDEO_CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const html = await fetchPage(normalizedUrl, 6000);
    const parsed = extractVideo(html, normalizedUrl);
    if (parsed?.video) {
      videoMetricsCache.set(normalizedUrl, {
        timestampMs: nowMs,
        data: parsed,
      });
      return parsed;
    }
  } catch {
    /* keep metric unavailable when public page cannot be scraped */
  }
  return null;
}

async function fetchLiveMetrics({ posts }) {
  if (!Array.isArray(posts) || posts.length === 0) {
    return { videos: [] };
  }

  const uniqueUrls = [
    ...new Set(
      posts
        .map((post) => post?.video_url)
        .filter((url) => typeof url === "string" && url.trim().length > 0),
    ),
  ];

  const resolved = await Promise.all(
    uniqueUrls.map((url) => resolveVideoMetricFromUrl(url)),
  );
  const videos = resolved.filter(Boolean);

  return {
    videos,
    fetch_meta: {
      fetched_at: new Date().toISOString(),
      source: "tiktok_public_page",
    },
  };
}

export async function GET(request) {
  await connection();
  try {
    const { supabase, user } = await requireUser();
    const result = await createAnalyticsService(supabase, user.id, {
      fetchLiveMetrics,
    }).getReport(new URL(request.url).searchParams);
    return success(result.data, result.meta);
  } catch (error) {
    return failure(error);
  }
}
