import { load } from "cheerio";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { publicHttpsRequest } from "../settings/providerTransport.js";

const MAX_HTML = 1024 * 1024;
const redirects = new Set([301, 302, 303, 307, 308]);
const compact = (text, limit) => text.replace(/\s+/gu, " ").trim().slice(0, limit);

function publicLink(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    url.hash = "";
    return url.href;
  } catch { return null; }
}

export function parseNewsResults(xml, site) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true) {
    return { status: "invalid_response", results: [] };
  }

  const channel = new XMLParser({
    parseTagValue: false,
    processEntities: false,
    isArray: (_, path) => path === "rss.channel.item",
    ignoreAttributes: false,
  }).parse(xml)?.rss?.channel;
  if (channel == null) return { status: "invalid_response", results: [] };

  const plain = (value) => typeof value === "string" ? load(value, {}, false).text().trim() : "";
  const results = [];
  const seen = new Set();
  for (const item of channel.item ?? []) {
    const href = plain(item?.link);
    const url = href.length <= 2048 ? publicLink(href) : null;
    const title = compact(plain(item?.title), 220);
    if (!url || !title || seen.has(url)) continue;
    if (site) {
      const publisher = publicLink(plain(item?.source?.["@_url"]));
      if (!publisher) continue;
      const { hostname } = new URL(publisher);
      if (hostname !== site && !hostname.endsWith("." + site)) continue;
    }
    seen.add(url);
    results.push({ title, url });
    if (results.length === 5) break;
  }
  return { status: results.length ? "ok" : "empty", source: "Google News RSS", results };
}

export async function searchWeb(query, signal, request = publicHttpsRequest) {
  signal?.throwIfAborted();
  const url = new URL("https://news.google.com/rss/search");
  url.search = new URLSearchParams({ q: query, hl: "id", gl: "ID", ceid: "ID:id" });
  const deadline = AbortSignal.timeout(4000);
  const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;
  try {
    const response = await request(url.href, {
      signal: combined,
      headers: { Accept: "application/rss+xml, application/xml, text/xml" },
      maxBytes: MAX_HTML,
    });
    if (!response.ok || !response.headers.get("content-type")?.toLowerCase().includes("xml")) {
      await response.body?.cancel();
      if ([403, 429].includes(response.status)) return { status: "blocked", results: [] };
      return { status: response.ok ? "invalid_response" : "unavailable", results: [] };
    }
    const site = query.match(/(?:^|\s)site:([a-z\d.-]+)(?=\s|$)/i)?.[1].toLowerCase();
    return parseNewsResults(await response.text(), site);
  } catch {
    signal?.throwIfAborted();
    return { status: deadline.aborted ? "timeout" : "unavailable", results: [] };
  }
}

export function createWebSearch(search = searchWeb) {
  let unavailable;
  const results = new Map();
  const messages = {
    timeout: "Koneksi ke Google News RSS melewati batas waktu.",
    unavailable: "Google News RSS belum dapat dihubungi.",
    blocked: "Google News RSS menolak permintaan pencarian.",
    invalid_response: "Respons pencarian Google News RSS belum bisa dibaca.",
  };

  return async (query, signal) => {
    signal?.throwIfAborted();
    const key = query.toLocaleLowerCase("id-ID").trim().replace(/\s+/gu, " ");
    const cached = results.get(key);
    if (cached) return cached;
    if (unavailable) return unavailable;
    const result = await search(query, signal);
    if (result.status === "ok" || result.status === "empty") {
      results.set(key, result);
      return result;
    }
    unavailable = {
      ...result,
      error: messages[result.status] ?? messages.unavailable,
      retryable_this_turn: false,
    };
    return unavailable;
  };
}

export function parseArticle(html) {
  const $ = load(html);
  const title = compact($("title").first().text() || $("h1").first().text(), 220);
  $("script,style,svg,noscript,nav,footer,header,aside,form,template,[hidden],[aria-hidden='true']").remove();
  const selectors = ["[itemprop='articleBody']", "article", "main", "body"];
  for (const selector of selectors) {
    const root = $(selector).first();
    if (!root.length) continue;

    const blocks = root.find("h1,h2,h3,h4,h5,h6,p,li,blockquote,pre,tr")
      .toArray().map(node => compact($(node).text(), 1400)).filter(Boolean);
    const paragraphs = blocks.join("\n\n").slice(0, 6500);
    if (paragraphs.length >= 80) return { title, text: paragraphs };

    root.find("br").replaceWith("\n");
    root.find("p,div,section,h1,h2,h3,h4,h5,h6,li,tr").after("\n");
    const text = root.text().split(/\r?\n/u).map(line => compact(line, 1400))
      .filter(Boolean).join("\n\n").slice(0, 6500);
    if (text.length >= 80) return { title, text };
  }
  return null;
}

function googleNewsArticleId(url) {
  const parsed = new URL(url);
  if (parsed.hostname !== "news.google.com") return null;
  return parsed.pathname.match(/^\/(?:rss\/)?(?:articles|read)\/([A-Za-z0-9_-]+)\/?$/)?.[1] ?? null;
}

async function resolveGoogleNewsArticle(id, html, signal, request) {
  const $ = load(html);
  const metadata = $("[data-n-a-sg][data-n-a-ts]").first();
  const signature = metadata.attr("data-n-a-sg");
  const timestamp = Number(metadata.attr("data-n-a-ts"));
  if (!signature || !Number.isSafeInteger(timestamp) || timestamp <= 0) return null;

  // Google News RSS links use the same undocumented redirect request as its HTML reader.
  const locale = [
    ["X", "X", ["X", "X"], null, null, 1, 1, "ID:id", null, 1, null, null, null, null, null, 0, 1],
    "X", "X", 1, [1, 1, 1], 1, 1, null, 0, 0, null, 0,
  ];
  const payload = JSON.stringify(["garturlreq", locale, id, timestamp, signature]);
  const response = await request("https://news.google.com/_/DotsSplashUi/data/batchexecute?rpcids=Fbv4je", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body: new URLSearchParams({ "f.req": JSON.stringify([[["Fbv4je", payload, null, "generic"]]]) }).toString(),
    maxBytes: 64 * 1024,
  });
  if (!response.ok) {
    await response.body?.cancel();
    return null;
  }

  const raw = await response.text();
  const json = raw.replace(/^\)\]\}'\s*/, "").trim();
  const frames = JSON.parse(json);
  const frame = frames.find(row => row?.[0] === "wrb.fr" && row?.[1] === "Fbv4je");
  if (typeof frame?.[2] !== "string") return null;
  const [kind, destination] = JSON.parse(frame[2]);
  const publisher = kind === "garturlres" && typeof destination === "string" ? publicLink(destination) : null;
  return publisher && new URL(publisher).hostname !== "news.google.com" ? publisher : null;
}

export function createArticleReader(read = readArticle) {
  const attempts = new Map();
  let completed = 0;
  let queue = Promise.resolve();

  return (url, signal) => {
    if (attempts.has(url)) return attempts.get(url);
    if (attempts.size >= 4) return { error: "Batas empat tautan artikel untuk giliran ini tercapai." };
    const attempt = queue.then(async () => {
      signal?.throwIfAborted();
      if (completed >= 2) return { error: "Dua artikel sudah berhasil dibaca." };
      const result = await read(url, signal);
      if (result.text) completed++;
      return result;
    });
    attempts.set(url, attempt);
    queue = attempt.catch(() => {});
    return attempt;
  };
}

export async function readArticle(input, signal, request = publicHttpsRequest) {
  const deadline = AbortSignal.timeout(12000);
  const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;
  let url = publicLink(input);
  try {
    for (let hop = 0; url && hop <= 5; hop++) {
      const response = await request(url, {
        signal: combined,
        headers: {
          Accept: "text/html,application/xhtml+xml,text/plain;q=0.9",
          "Accept-Language": "id-ID,id;q=0.9,en;q=0.7",
        },
        maxBytes: MAX_HTML,
      });
      if (redirects.has(response.status)) {
        const location = response.headers.get("location");
        url = location ? publicLink(new URL(location, url).href) : null;
        continue;
      }
      if ([401, 403, 429].includes(response.status)) {
        await response.body?.cancel();
        return { error: "Situs membatasi akses ke halaman ini. Buka tautan di browser atau pilih sumber lain.", url };
      }
      const contentType = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
      if (!response.ok || !["text/html", "application/xhtml+xml", "text/plain"].includes(contentType)) {
        await response.body?.cancel();
        break;
      }
      const body = await response.text();
      const googleNewsId = googleNewsArticleId(url);
      if (contentType === "text/plain" && !googleNewsId) {
        const text = body.trim().slice(0, 6500);
        if (text.length >= 80) return { title: new URL(url).hostname, text, url };
        break;
      }
      const html = body;
      if (googleNewsId) {
        url = await resolveGoogleNewsArticle(googleNewsId, html, combined, request);
        if (!url) return { error: "Google News tidak memberikan tautan penerbit. Buka tautan di browser atau pilih sumber lain." };
        continue;
      }
      if (/<title>\s*(?:just a moment|one moment,\s*please)\b/iu.test(html)) {
        return { error: "Situs menampilkan halaman verifikasi. Buka tautan di browser atau pilih sumber lain.", url };
      }
      const article = parseArticle(html);
      if (article) return { ...article, url };
      break;
    }
  } catch { signal?.throwIfAborted(); }
  return { error: "Artikel tidak dapat dibaca. Buka tautan di browser atau pilih sumber lain." };
}
