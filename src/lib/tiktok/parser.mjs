export class ScrapeError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "ScrapeError";
    this.code = code;
  }
}
export function videoIdentity(input) {
  if (
    !/^https:\/\/www\.tiktok\.com\/@[\w.]+\/(?:video|photo)\/\d+(?:[?#][^\s]*)?$/.test(
      input.trim(),
    )
  )
    throw new ScrapeError(
      "INVALID_URL",
      "Gunakan link penuh https://www.tiktok.com/@username/video/ID atau /photo/ID.",
    );
  const url = new URL(input.trim());
  return {
    url: `${url.origin}${url.pathname}`,
    id: url.pathname.split("/").at(-1),
    kind: url.pathname.split("/").at(-2),
  };
}
function count(value) {
  if (typeof value === "string" && /^\d+$/.test(value)) return value;
  if (Number.isSafeInteger(value) && value >= 0) return String(value);
  return null;
}
export function extractVideo(html, inputUrl) {
  const identity = videoIdentity(inputUrl);
  const states = [];
  let malformed = false;
  for (const match of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi,
  )) {
    const id = /\bid\s*=\s*["']([^"']+)["']/i.exec(match[1])?.[1];
    if (!["__UNIVERSAL_DATA_FOR_REHYDRATION__", "SIGI_STATE"].includes(id))
      continue;
    try {
      states.push({ id, data: JSON.parse(match[2]) });
    } catch {
      malformed = true;
    }
  }
  for (const state of states) {
    const detail = state.data.__DEFAULT_SCOPE__?.["webapp.video-detail"];
    const item =
      state.id === "SIGI_STATE"
        ? state.data.ItemModule?.[identity.id]
        : detail?.itemInfo?.itemStruct;
    if (!item || String(item.id) !== identity.id) continue;
    return normalizeVideoItem(item, inputUrl, state.id);
  }
  if (
    /verify (?:that )?you(?:'re| are) human|security verification|<title[^>]*>\s*(?:captcha|access denied)/i.test(
      html,
    )
  )
    throw new ScrapeError(
      "ACCESS_BLOCKED",
      "TikTok meminta verifikasi atau menolak akses. Tidak dicoba untuk melewatinya.",
    );
  if (malformed)
    throw new ScrapeError(
      "INVALID_PAGE_DATA",
      "Data JSON halaman tidak dapat dibaca.",
    );
  throw new ScrapeError(
    "NO_VIDEO_DATA",
    "Data video yang sesuai tidak ditemukan. Halaman mungkin memerlukan browser, tidak tersedia, atau formatnya berubah.",
  );
}

function thumbnailUrl(video) {
  for (const candidate of [
    video?.cover,
    video?.originCover,
    video?.dynamicCover,
  ]) {
    const values =
      typeof candidate === "string" ? [candidate] : candidate?.urlList || [];
    for (const value of values) {
      try {
        const url = new URL(value);
        if (url.protocol === "https:") return url.href;
      } catch {
        /* unavailable cover */
      }
    }
  }
  return null;
}
export function normalizeVideoItem(
  item,
  inputUrl,
  format = "profile_video_list",
) {
  const identity = videoIdentity(inputUrl);
  if (String(item.id) !== identity.id)
    throw new ScrapeError("VIDEO_ID_MISMATCH", "ID video tidak sesuai URL.");
  const stats = item.stats || {};
  const precise = item.statsV2 || {};
  const statistics = Object.fromEntries(
    Object.entries({
      views: "playCount",
      likes: "diggCount",
      comments: "commentCount",
      shares: "shareCount",
      saves: "collectCount",
    }).map(([name, key]) => [name, count(precise[key]) ?? count(stats[key])]),
  );
  const available = Object.values(statistics).filter(
    (value) => value !== null,
  ).length;
  const created = count(item.createTime);
  const date =
    created && Number(created) <= 253402300799
      ? new Date(Number(created) * 1000).toISOString()
      : null;
  return {
    status:
      available === 5 &&
      date !== null &&
      typeof item.desc === "string" &&
      thumbnailUrl(item.video)
        ? "ok"
        : "partial",
    source: "tiktok_public_page",
    format,
    fetched_at: new Date().toISOString(),
    video: {
      id: identity.id,
      post_type: identity.kind,
      url: identity.url,
      author:
        typeof item.author === "string"
          ? item.author
          : typeof item.author?.uniqueId === "string"
            ? item.author.uniqueId
            : null,
      caption: typeof item.desc === "string" ? item.desc : null,
      published_at: date,
      duration_seconds:
        typeof item.video?.duration === "number" ? item.video.duration : null,
      hashtags: [
        ...new Set(
          (Array.isArray(item.textExtra) ? item.textExtra : [])
            .map((tag) => tag.hashtagName)
            .filter((name) => typeof name === "string" && name.length > 0),
        ),
      ],
      thumbnail_url: thumbnailUrl(item.video),
      statistics,
    },
    warnings:
      available === 5 &&
      date !== null &&
      typeof item.desc === "string" &&
      thumbnailUrl(item.video)
        ? []
        : [
            "Sebagian metadata atau statistik tidak tersedia; nilai null tidak berarti nol.",
          ],
  };
}
