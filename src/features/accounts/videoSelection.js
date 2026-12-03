import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";
import { ApiError } from "../../lib/api/errors.js";
import { MAX_DURATION, MAX_SELECTION_LENGTH, normalizeVideoUrl } from "../posts/postSchema.js";

const TTL_MS = 5 * 60 * 1000;


export function createVideoSelection(encodedKey) {
  const key = Buffer.from(hkdfSync("sha256", Buffer.from(encodedKey, "base64"), "",
    "nobnob:tiktok:video-selection:v1", 32));
  const signature = payload => createHmac("sha256", key).update(payload).digest();

  return {
    issue(video, userId, epoch, now = Date.now()) {
      if (!video.share_url || !video.published_at) return null;
      let videoUrl;
      try { videoUrl = normalizeVideoUrl(video.share_url); }
      catch { return null; }
      if (!videoUrl.endsWith("/" + video.id)) return null;
      const duration = video.duration_seconds;
      const payload = Buffer.from(JSON.stringify({
        owner: userId, epoch, expires: now + TTL_MS,
        video_url: videoUrl, scheduled_at: video.published_at, caption: video.description,
        duration_seconds: duration > 0 && duration <= MAX_DURATION ? duration : null,
      })).toString("base64url");
      const token = payload + "." + signature(payload).toString("base64url");
      return token.length <= MAX_SELECTION_LENGTH ? token : null;
    },
    read(token, userId, epoch, now = Date.now()) {
      try {
        if (typeof token !== "string" || token.length > MAX_SELECTION_LENGTH ||
          !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(token)) throw Error();
        const [payload, mac] = token.split(".");
        if (!timingSafeEqual(Buffer.from(signature(payload).toString("base64url")), Buffer.from(mac))) throw Error();
        const { owner, epoch: connectionEpoch, expires, ...video } =
          JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        if (owner !== userId || connectionEpoch !== epoch || expires <= now) throw Error();
        return video;
      } catch {
        throw new ApiError(409, "TIKTOK_SELECTION_EXPIRED", "Pilihan video sudah tidak berlaku. Muat ulang daftar video.");
      }
    },
  };
}
