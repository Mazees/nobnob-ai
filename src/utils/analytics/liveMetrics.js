import { fetchPage } from "../../lib/tiktok/http.mjs";
import { extractVideo } from "../../lib/tiktok/parser.mjs";

// Only volatile, user-scoped cache. Never persist TikTok statistics.
export function createLiveMetricsResolver({ fetchHtml = fetchPage, parse = extractVideo } = {}) {
  const cache = new Map();
  return async function fetchLiveMetrics({ userId, posts, signal }) {
    const urls = [...new Set(posts.map(post => post.video_url).filter(Boolean))];
    const videos = [];
    const deadline = AbortSignal.timeout(15000);
    const requestSignal = signal ? AbortSignal.any([signal, deadline]) : deadline;
    let next = 0;
    let oldestFetch = null;
    async function worker() {
      while (next < urls.length && !requestSignal.aborted) {
        const url = urls[next++];
        const key = userId + ":" + url;
        let cached = cache.get(key);
        if (!cached || cached.expires <= Date.now()) {
          let data = null;
          try {
            const html = await fetchHtml(url, 6000, { signal: requestSignal });
            data = parse(html, url);
            if (!data?.video) data = null;
          } catch {
            if (signal?.aborted) signal.throwIfAborted();
          }
          const fetchedAt = new Date().toISOString();
          cached = { data, fetchedAt, expires: Date.now() + (data ? 300000 : 30000) };
          cache.delete(key);
          cache.set(key, cached);
          while (cache.size > 300) cache.delete(cache.keys().next().value);
        }
        if (cached.data) {
          videos.push(cached.data);
          if (!oldestFetch || cached.fetchedAt < oldestFetch) oldestFetch = cached.fetchedAt;
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(3, urls.length) }, worker));
    signal?.throwIfAborted();
    return {
      videos,
      fetch_meta: { fetched_at: oldestFetch, source: "tiktok_public_page" },
    };
  };
}

export const fetchLiveMetrics = createLiveMetricsResolver();
