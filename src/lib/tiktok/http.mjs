import { ScrapeError, videoIdentity } from "./parser.mjs";
const MAX_BYTES = 5 * 1024 * 1024;
export async function fetchPage(url, timeout = 10000, { signal: requestSignal } = {}) {
  videoIdentity(url);
  const timeoutSignal = AbortSignal.timeout(timeout);
  const signal = requestSignal ? AbortSignal.any([requestSignal, timeoutSignal]) : timeoutSignal;
  let target = url;
  for (let hop = 0; hop <= 4; hop++) {
    const response = await fetch(target, {
      signal,
      redirect: "manual",
      cache: "no-store",
      headers: { Accept: "text/html", "User-Agent": "NobNobResearch/0.1" },
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      await response.body?.cancel();
      const location = response.headers.get("location");
      if (!location)
        throw new ScrapeError("INVALID_REDIRECT", "Redirect tanpa URL tujuan.");
      const next = new URL(location, target);
      if (
        next.protocol !== "https:" ||
        !["www.tiktok.com", "tiktok.com", "m.tiktok.com"].includes(
          next.hostname,
        ) ||
        next.username ||
        next.password ||
        next.port
      )
        throw new ScrapeError(
          "INVALID_REDIRECT",
          "Redirect keluar dari situs TikTok ditolak.",
        );
      target = next.href;
      continue;
    }
    if (!response.ok) {
      await response.body?.cancel();
      throw new ScrapeError(
        [403, 429].includes(response.status) ? "ACCESS_BLOCKED" : "HTTP_ERROR",
        `TikTok mengembalikan HTTP ${response.status}.`,
      );
    }
    if (!response.headers.get("content-type")?.includes("text/html")) {
      await response.body?.cancel();
      throw new ScrapeError("INVALID_RESPONSE", "Respons bukan halaman HTML.");
    }
    const parts = [];
    let size = 0;
    for await (const part of response.body) {
      size += part.byteLength;
      if (size > MAX_BYTES)
        throw new ScrapeError("PAGE_TOO_LARGE", "Halaman melebihi batas 5 MB.");
      parts.push(part);
    }
    return Buffer.concat(parts).toString("utf8");
  }
  throw new ScrapeError("TOO_MANY_REDIRECTS", "Terlalu banyak redirect.");
}
