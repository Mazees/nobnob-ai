import { z } from "zod";
import { setTimeout as delay } from "node:timers/promises";
import { ApiError, failure, success, verifyOrigin } from "../api/errors.js";
import { extractVideo, videoIdentity } from "./parser.mjs";
import { fetchPage } from "./http.mjs";

export const MAX_BATCH = 3;
const MAX_BODY_BYTES = 8192;
const schema = z
  .object({
    username: z
      .string()
      .trim()
      .regex(/^@?[\w.]{1,24}$/),
    urls: z.array(z.string().trim().max(512)).min(1).max(MAX_BATCH),
  })
  .strict();

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader)
    throw new ApiError(
      422,
      "INVALID_JSON",
      "Isi permintaan harus berupa JSON.",
    );
  let size = 0;
  const chunks = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new ApiError(
          413,
          "PAYLOAD_TOO_LARGE",
          "Permintaan maksimal 8 KB.",
        );
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new ApiError(
      422,
      "INVALID_JSON",
      "Isi permintaan harus berupa JSON yang valid.",
    );
  }
}

export function createTikTokImportHandler({
  requireUser,
  fetchHtml = fetchPage,
  pauseMs = 1800,
}) {
  return async function POST(request) {
    try {
      verifyOrigin(request);
      await requireUser();
      const parsed = schema.safeParse(await readBody(request));
      if (!parsed.success)
        throw new ApiError(
          422,
          "VALIDATION_ERROR",
          "Isi username dan 1–3 URL postingan TikTok penuh.",
        );
      const username = parsed.data.username.replace(/^@/, "");
      let identities;
      try {
        identities = parsed.data.urls.map(videoIdentity);
      } catch {
        throw new ApiError(
          422,
          "INVALID_URL",
          "Gunakan URL penuh https://www.tiktok.com/@username/video/ID atau /photo/ID.",
        );
      }
      if (
        identities.some(
          (post) =>
            new URL(post.url).pathname.split("/")[1].slice(1).toLowerCase() !==
            username.toLowerCase(),
        )
      )
        throw new ApiError(
          422,
          "ACCOUNT_MISMATCH",
          "Semua URL harus berasal dari username yang diminta.",
        );
      const posts = [
        ...new Map(identities.map((post) => [post.id, post])).values(),
      ];
      const results = [];
      for (const [index, post] of posts.entries()) {
        if (request.signal.aborted) break;
        if (index && pauseMs) await delay(pauseMs);
        try {
          const url =
            post.kind === "photo"
              ? post.url.replace("/photo/", "/video/")
              : post.url;
          const result = extractVideo(await fetchHtml(url, 10000), post.url);
          if (
            result.video.author &&
            result.video.author.toLowerCase() !== username.toLowerCase()
          )
            throw new ApiError(
              422,
              "ACCOUNT_MISMATCH",
              "Pemilik pada metadata tidak sesuai profil.",
            );
          results.push(result);
        } catch (error) {
          results.push({
            status: "error",
            id: post.id,
            url: post.url,
            post_type: post.kind,
            error: {
              code: error.code || "FETCH_FAILED",
              message: error.code
                ? error.message
                : "Detail postingan belum dapat diambil.",
            },
          });
          if (error.code === "ACCESS_BLOCKED") break;
        }
      }
      const complete = results.filter((post) => post.status === "ok").length;
      return success(
        {
          status: complete === posts.length ? "ok" : "partial",
          posts: results,
        },
        {
          username,
          fetched_at: new Date().toISOString(),
          requested: posts.length,
          retrieved: results.filter((post) => post.video).length,
          complete_details: complete,
          failed: results.filter((post) => post.status === "error").length,
          not_processed: posts.length - results.length,
          max_batch: MAX_BATCH,
          source: "public_post_pages",
          account_completeness: "submitted_urls_only",
        },
      );
    } catch (error) {
      return failure(
        error instanceof ApiError
          ? error
          : new ApiError(
              503,
              "SERVICE_UNAVAILABLE",
              "Impor TikTok belum tersedia. Silakan coba lagi.",
            ),
      );
    }
  };
}
