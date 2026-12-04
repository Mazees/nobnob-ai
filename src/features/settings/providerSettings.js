import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { z } from "zod";
import { ApiError } from "../../lib/api/errors.js";
import { getAiPool } from "../ai/agentRepository.js";
import { normalizeProviderEndpoint, providerRequest } from "./providerTransport.js";

const endpoint = z.string().trim().max(500).transform((value, context) => {
  try {
    const normalized = normalizeProviderEndpoint(value);
    if (normalized.length > 500) throw new Error("Endpoint maksimal 500 karakter.");
    return normalized;
  } catch (error) {
    context.addIssue({ code: "custom", message: error instanceof TypeError ? "Masukkan endpoint HTTPS yang valid." : error.message });
    return z.NEVER;
  }
});

const change = z.object({
  endpoint: endpoint.nullable(),
  model: z.string().trim().min(1).max(160).nullable(),
  api_key: z.string().trim().min(1).max(2000)
    .regex(/^[\x21-\x7e]+$/, "Format API key tidak valid.").nullable().optional(),
}).strict().refine(input => !input.api_key || (input.endpoint && input.model), {
  path: ["api_key"], message: "Isi endpoint dan model sebelum menyimpan API key.",
});

function encryptionKey() {
  const encoded = process.env.AI_PROVIDER_KEY_ENCRYPTION_KEY ?? "";
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32 || key.toString("base64") !== encoded) throw new Error("Invalid key");
  return key;
}

const associatedData = (userId, baseUrl) =>
  Buffer.from(JSON.stringify(["nobnob", "ai-provider", 1, userId, baseUrl]));

function protectKey(apiKey, userId, baseUrl) {
  try {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
    cipher.setAAD(associatedData(userId, baseUrl));
    const ciphertext = Buffer.concat([cipher.update(apiKey, "utf8"), cipher.final()]);
    return { v: 1, iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), ciphertext: ciphertext.toString("base64") };
  } catch {
    throw new ApiError(503, "AI_KEY_UNAVAILABLE", "Penyimpanan API key belum dapat digunakan.");
  }
}

function openKey(envelope, userId, baseUrl) {
  try {
    if (envelope?.v !== 1) throw new Error();
    const iv = Buffer.from(envelope.iv, "base64");
    const tag = Buffer.from(envelope.tag, "base64");
    if (iv.length !== 12 || tag.length !== 16) throw new Error();
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
    decipher.setAAD(associatedData(userId, baseUrl));
    decipher.setAuthTag(tag);
    const key = Buffer.concat([decipher.update(Buffer.from(envelope.ciphertext, "base64")), decipher.final()]).toString("utf8");
    if (!/^[\x21-\x7e]{1,2000}$/.test(key)) throw new Error();
    return key;
  } catch {
    throw new ApiError(503, "AI_KEY_UNAVAILABLE", "API key belum dapat dibaca. Periksa pengaturan AI.");
  }
}

export function createProviderSettings(userId, db = getAiPool()) {
  async function read(includeKey) {
    const { rows } = await db.query("select * from nobnob_ai_settings.read_provider($1, $2)", [userId, includeKey]);
    if (!rows[0]) throw new ApiError(409, "ONBOARDING_REQUIRED", "Lengkapi profil usaha terlebih dahulu.");
    return rows[0];
  }
  function summary({ endpoint, model, has_api_key }) {
    return { endpoint, model, has_api_key };
  }
  return {
    async get() {
      return summary(await read(false));
    },
    async save(body) {
      const input = change.parse(body);
      const action = input.api_key === undefined ? "keep" : input.api_key === null ? "clear" : "set";
      const envelope = action === "set" ? protectKey(input.api_key, userId, input.endpoint) : null;
      try {
        const { rows } = await db.query("select * from nobnob_ai_settings.save_provider($1, $2, $3, $4, $5)", [
          userId, input.endpoint, input.model, action, envelope,
        ]);
        return summary(rows[0]);
      } catch (error) {
        if (error.code === "PT409") throw new ApiError(409, "AI_SETTINGS_CONFLICT", error.message);
        if (error.code === "PT422") throw new ApiError(422, "INVALID_AI_SETTINGS", "Konfigurasi AI tidak valid.");
        throw error;
      }
    },
    async credentials() {
      const record = await read(true);
      if (!record.endpoint || !record.model || !record.has_api_key) {
        throw new ApiError(409, "AI_PROVIDER_UNAVAILABLE", "Lengkapi endpoint, model, dan API key di Settings → AI Studio.");
      }
      return { baseUrl: record.endpoint, model: record.model, apiKey: openKey(record.envelope, userId, record.endpoint), send: providerRequest };
    },
  };
}

export async function testProviderConnection({ baseUrl, model, apiKey, send }, signal) {
  const deadline = AbortSignal.timeout(15000);
  try {
    const response = await send(baseUrl + "/chat/completions", {
      signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        model, messages: [{ role: "user", content: "Reply with OK." }], stream: false,
      }),
    });
    if (response.status === 401 || response.status === 403)
      throw new ApiError(422, "AI_KEY_REJECTED", "Penyedia menolak API key. Periksa key dan akses model.");
    if ([400, 404, 422].includes(response.status)) {
      await response.body?.cancel().catch(() => {});
      throw new ApiError(422, "AI_MODEL_REJECTED", "Endpoint atau model ditolak. Periksa isian di Settings.");
    }
    if (!response.ok)
      throw new ApiError(503, "AI_PROVIDER_UNAVAILABLE", "Layanan penyedia AI sedang tidak tersedia.");
    const payload = await response.json();
    if (typeof payload.choices?.[0]?.message?.content !== "string" || payload.error)
      throw new ApiError(422, "AI_RESPONSE_INVALID", "Respons provider tidak sesuai format Chat Completions.");
    return { connected: true };
  } catch (error) {
    signal?.throwIfAborted();
    if (error instanceof ApiError) throw error;
    throw new ApiError(503, "AI_CONNECTION_FAILED", deadline.aborted ?
      "Tes koneksi melebihi batas waktu. Coba lagi." : "Koneksi ke penyedia AI gagal. Periksa endpoint.");
  }
}
