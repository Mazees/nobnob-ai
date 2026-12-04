import { XMLParser, XMLValidator } from "fast-xml-parser";

const url = "https://trends.google.com/trending/rss?geo=ID";
const source = "https://trends.google.com/trending?geo=ID";
const CACHE_MS = 10 * 60 * 1000;
let cached;

export function parseTrendFeed(xml) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true)
    throw new Error("Feed tren tidak valid.");
  const items = new XMLParser({ parseTagValue: false, processEntities: false, isArray: (_, path) => path === "rss.channel.item" })
    .parse(xml).rss?.channel?.item ?? [];
  return items.slice(0, 30).flatMap(item => {
    if (typeof item.title !== "string" || !item.title.trim()) return [];
    const published = Date.parse(item.pubDate);
    const volume = item["ht:approx_traffic"];
    return [{
      title: item.title.trim().slice(0, 180),
      published_at: Number.isFinite(published) ? new Date(published).toISOString() : null,
      approximate_search_volume: typeof volume === "string" && /^[0-9., KMkm+]+$/.test(volume) ? volume.slice(0, 25) : null,
      source_url: source,
    }];
  });
}

export async function searchTrends(query, signal) {
  const terms = query.trim().toLocaleLowerCase("id-ID").split(/\s+/u).filter(Boolean);
  const result = await getTrendingTopics(signal);
  if (result.error) return result;
  return {
    ...result,
    topics: terms.length ? result.topics.filter(({ title }) =>
      terms.every(term => title.toLocaleLowerCase("id-ID").includes(term))).slice(0, 5) : [],
  };
}

export async function getTrendingTopics(signal) {
  signal?.throwIfAborted();
  if (cached && Date.now() < cached.expires) return cached.value;
  try {
    const response = await fetch(url, {
      signal: AbortSignal.any([AbortSignal.timeout(5000), ...(signal ? [signal] : [])]),
      redirect: "error", cache: "no-store",
    });
    if (!response.ok) throw new Error("Feed tren tidak tersedia.");
    const reader = response.body.getReader();
    const chunks = [];
    let length = 0;
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > 512 * 1024) throw new Error("Feed terlalu besar.");
        chunks.push(value);
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
    const value = {
      source: "Google Trends Indonesia", source_url: source, region: "ID",
      fetched_at: new Date().toISOString(), topics: parseTrendFeed(Buffer.concat(chunks).toString("utf8")),
    };
    cached = { expires: Date.now() + CACHE_MS, value };
    return value;
  } catch {
    signal?.throwIfAborted();
    return { error: "Tren penelusuran Google belum dapat diambil.", source_url: source };
  }
}
