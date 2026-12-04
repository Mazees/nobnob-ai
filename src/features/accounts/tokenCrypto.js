import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { ApiError } from "../../lib/api/errors.js";
export function hashSecret(value) { return createHash("sha256").update(value).digest("hex"); }
export function createTokenCipher(encodedKey) {
  const key = Buffer.from(encodedKey, "base64");
  if (key.length !== 32 || key.toString("base64") !== encodedKey) throw new Error("Invalid encryption configuration");
  const kid = hashSecret(key).slice(0, 16);
  const aad = (userId, openId) => Buffer.from(JSON.stringify(["nobnob", "tiktok", 1, userId, openId]));
  return {
    encrypt(payload, userId, openId) {
      const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", key, iv);
      cipher.setAAD(aad(userId, openId));
      const ciphertext = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
      return { v: 1, kid, iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), ciphertext: ciphertext.toString("base64") };
    },
    decrypt(envelope, userId, openId) {
      try {
        if (envelope?.v !== 1 || envelope.kid !== kid) throw Error();
        const iv = Buffer.from(envelope.iv, "base64"), tag = Buffer.from(envelope.tag, "base64");
        if (iv.length !== 12 || tag.length !== 16) throw Error();
        const decipher = createDecipheriv("aes-256-gcm", key, iv);
        decipher.setAAD(aad(userId, openId)); decipher.setAuthTag(tag);
        const payload = JSON.parse(Buffer.concat([decipher.update(Buffer.from(envelope.ciphertext, "base64")), decipher.final()]).toString("utf8"));
        if (typeof payload.access_token !== "string" || !payload.access_token || typeof payload.refresh_token !== "string" ||
          !payload.refresh_token || !Number.isFinite(Date.parse(payload.refresh_expires_at))) throw Error();
        return payload;
      } catch {
        throw new ApiError(503, "TIKTOK_TOKEN_UNAVAILABLE", "Koneksi TikTok belum dapat dibaca. Hubungi pengelola layanan.");
      }
    },
  };
}
