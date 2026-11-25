import { randomBytes, randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import { ApiError } from "../../lib/api/errors.js";
import { createTokenCipher, hashSecret } from "./tokenCrypto.js";
import { collectAccountHistory, normalizeTikTokVideo, safeHttps } from "./history.js";
export const COOKIE_NAME = "__Host-nobnob-tiktok-state";
const reconnect = () => new ApiError(409, "TIKTOK_RECONNECT_REQUIRED", "Hubungkan kembali akun TikTok untuk melanjutkan.");
export function createAccountsService({ repository: repo, provider, config, cache = new Map() }, userId) {
  z.uuid().parse(userId);
  const cipher = createTokenCipher(config.key);
  const clearCache = () => { for (const key of cache.keys()) if (key.startsWith(userId + ":")) cache.delete(key); };
  function put(key, value) {
    cache.delete(key); cache.set(key, { value, expires: Date.now() + 300000 });
    while (cache.size > 200) cache.delete(cache.keys().next().value);
  }
  async function current() { return repo.read_connection(userId); }
  async function assertCurrent(connection) {
    const latest = await current();
    if (!latest || latest.status !== "connected" || latest.epoch !== connection.epoch) {
      clearCache(); throw new ApiError(409, "TIKTOK_CONNECTION_CHANGED", "Koneksi TikTok telah berubah. Muat ulang halaman.");
    }
  }
  const safe = connection => connection ? {
    id: connection.id, display_name: connection.display_name,
    avatar_url: safeHttps(connection.avatar_url),
    status: connection.status === "connected" && !connection.envelope ? "reconnect_required" : connection.status,
    expires_at: connection.expires_at, last_sync_at: connection.last_sync_at,
    has_token: !!connection.envelope,
  } : { status: "not_connected", has_token: false };
  async function access(signal) {
    const until = Date.now() + 11000;
    for (;;) {
      signal?.throwIfAborted();
      const connection = await current();
      if (!connection || connection.status !== "connected" || !connection.envelope) throw reconnect();
      const tokens = cipher.decrypt(connection.envelope, userId, connection.open_id);
      if (Date.parse(connection.expires_at) > Date.now() + 60000) return { connection, token: tokens.access_token };
      const lease = randomUUID();
      if (await repo.claim_refresh(userId, connection.version, lease)) {
        try {
          if (Date.parse(tokens.refresh_expires_at) <= Date.now()) {
            const error = reconnect(); error.permanent = true; throw error;
          }
          const refreshed = await provider.refresh(tokens.refresh_token, connection.scopes, signal);
          if (refreshed.open_id !== connection.open_id) {
            const error = reconnect(); error.permanent = true; throw error;
          }
          await repo.finish_refresh(userId, connection.version, lease, refreshed.expires_at,
            cipher.encrypt(refreshed, userId, refreshed.open_id), refreshed.scopes);
        } catch (error) {
          await repo.fail_refresh(userId, lease, !!error.permanent);
          if (error.permanent) clearCache();
          throw error;
        }
      } else {
        if (Date.now() >= until) throw new ApiError(503, "TIKTOK_REFRESH_BUSY", "Koneksi sedang diperbarui. Silakan coba lagi.");
        await sleep(250, undefined, { signal });
      }
    }
  }
  async function page(cursor, signal) {
    const { connection, token } = await access(signal);
    const key = userId + ":" + connection.epoch + ":page:" + (cursor ?? "first");
    const cached = cache.get(key);
    if (cached && cached.expires > Date.now()) { await assertCurrent(connection); return cached.value; }
    let raw;
    try { raw = await provider.list(token, cursor, signal); }
    catch (error) {
      if (error.permanent) {
        // Obtain a lease so invalidation is fenced against a simultaneous reconnect.
        const lease = randomUUID();
        if (await repo.claim_refresh(userId, connection.version, lease)) await repo.fail_refresh(userId, lease, true);
        clearCache();
      }
      throw error;
    }
    const result = { videos: raw.videos.map(normalizeTikTokVideo), cursor: raw.has_more ? raw.cursor : null,
      has_more: raw.has_more, fetched_at: new Date().toISOString() };
    await assertCurrent(connection); put(key, result);
    return result;
  }
  return {
    async metadata() { return safe(await current()); },
    async connect(sessionId) {
      if (!sessionId) throw new ApiError(401, "UNAUTHENTICATED", "Silakan masuk kembali ke NobNob.");
      const state = randomBytes(32).toString("base64url"), binding = randomBytes(32).toString("base64url");
      await repo.begin_oauth(userId, randomUUID(), hashSecret(state), hashSecret(binding + ":" + sessionId));
      return { url: provider.authorizationUrl(state), binding };
    },
    async callback({ state, binding, code, denied, signal, sessionId }) {
      if (!sessionId || !/^[A-Za-z0-9_-]{43}$/.test(state ?? "") || !/^[A-Za-z0-9_-]{43}$/.test(binding ?? "")) {
        throw new ApiError(409, "TIKTOK_STATE_INVALID", "Permintaan koneksi tidak berlaku.");
      }
      const requestId = await repo.consume_oauth(userId, hashSecret(state), hashSecret(binding + ":" + sessionId));
      if (denied) throw new ApiError(409, "TIKTOK_CONSENT_DENIED", "Izin koneksi TikTok dibatalkan.");
      if (typeof code !== "string" || !code || code.length > 4096) throw new ApiError(422, "TIKTOK_CODE_INVALID", "Permintaan koneksi tidak valid.");
      const tokens = await provider.exchange(code, signal);
      const profile = await provider.profile(tokens.access_token, signal);
      if (profile.open_id !== tokens.open_id) throw reconnect();
      await repo.save_connection(userId, requestId, tokens.open_id, profile.display_name ?? null,
        safeHttps(profile.avatar_url), tokens.expires_at, cipher.encrypt(tokens, userId, tokens.open_id), tokens.scopes);
      clearCache();
    },
    async videos(cursor, signal) {
      const result = await page(cursor, signal);
      return { data: result.videos.filter(Boolean), meta: { next_cursor: result.cursor,
        has_more: result.has_more, invalid_video_count: result.videos.filter(v => !v).length, fetched_at: result.fetched_at } };
    },
    async history(before, signal) {
      const connection = await current();
      if (!connection || connection.status !== "connected") throw reconnect();
      const key = userId + ":" + connection.epoch + ":history:" + before.toISOString();
      const cached = cache.get(key);
      if (cached && cached.expires > Date.now()) { await assertCurrent(connection); return cached.value; }
      const result = await collectAccountHistory({ getPage: page, before, signal });
      await assertCurrent(connection);
      if (result.coverage.status === "complete") put(key, result);
      return result;
    },
    async disconnect(signal) {
      const connection = await current();
      let revoked = !connection?.envelope;
      try {
        if (connection?.envelope) {
          const tokens = cipher.decrypt(connection.envelope, userId, connection.open_id);
          await provider.revoke(tokens.access_token, signal); revoked = true;
        }
      } catch { /* Local disconnect is mandatory even if provider/decryption fails. */ }
      await repo.disconnect_encrypted(userId); clearCache();
      return { status: "disconnected", has_token: false, revoked,
        warning: revoked ? null : "Koneksi NobNob sudah diputus. Periksa dan cabut izin NobNob melalui pengaturan TikTok." };
    },
  };
}
