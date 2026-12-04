import { fromWibInput, predictionHashtagCount } from "../posts/postSchema.js";

export function predictionMatchesPost(prediction, post) {
  return Boolean(prediction?.label) &&
    post.duration_seconds === prediction.duration_seconds &&
    (!post.scheduled_at || Date.parse(post.scheduled_at) === Date.parse(prediction.scheduled_at)) &&
    predictionHashtagCount(post.hashtags, post.caption) === prediction.hashtag_count &&
    post.caption === prediction.caption;
}

export async function predict(
  input, getHistory, signal, baseUrl = process.env.AI_PREDICTION_BASE_URL,
  apiKey = process.env.AI_PREDICTION_API_KEY,
) {
  const key = apiKey?.trim();
  if (!baseUrl || !key) return { status: 503, error: "Model prediksi belum tersedia." };
  const target = fromWibInput(input.scheduled_wib);
  if (!target || Date.parse(target) <= Date.now()) return { error: "Isi waktu rencana unggah yang masih akan datang (WIB)." };
  let history;
  try {
    history = await getHistory(new Date(target), signal);
  } catch (error) {
    signal?.throwIfAborted();
    return { status: error.status === 409 ? 409 : 503, error: error.status === 409 ? "Hubungkan akun TikTok sebelum menghitung prediksi." : "Histori TikTok belum dapat diambil." };
  }
  if (history.coverage.status !== "complete")
    return { status: 409, error: "Histori TikTok belum lengkap. Coba hitung ulang." };
  const summary = history.summary;
  if (!summary.eligible_videos || !Number.isFinite(summary.average_views) || summary.average_views <= 0) return { status: 409, error: "Belum ada video dengan statistik lengkap untuk prediksi." };
  const local = new Date(target);
  local.setUTCHours(local.getUTCHours() + 7);
  try {
    const url = new URL(baseUrl);
    const localHttp = url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
    if ((url.protocol !== "https:" && !localHttp) || url.username || url.password || url.search || url.hash)
      throw new Error();
    const response = await fetch(url.href.replace(/\/$/, "") + "/predict-views-enriched", {
      method: "POST", redirect: "error",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      signal: AbortSignal.any([AbortSignal.timeout(12000), ...(signal ? [signal] : [])]),
      body: JSON.stringify({
        durasi_detik: input.duration_seconds, jam_upload: local.getUTCHours(), hari_upload: (local.getUTCDay() + 6) % 7,
        jumlah_hashtag: input.hashtag_count, caption: input.caption,
        historical_like_rate: summary.historical_like_rate, historical_comment_rate: summary.historical_comment_rate,
        historical_share_rate: summary.historical_share_rate,
      }),
    });
    if ([401, 403].includes(response.status))
      return { status: 503, error: "Otorisasi model prediksi gagal. Hubungi pengelola." };
    if (!response.ok) throw new Error();
    const result = await response.json();
    const views = result.estimasi_views;
    if (!Number.isSafeInteger(views) || views < 0) throw new Error();
    const relativeViews = views / summary.average_views;
    const label = relativeViews > 1.1 ? "Berpotensi Naik" : relativeViews < 0.9 ? "Berpotensi Turun" : "Berpotensi Stabil";
    return {
      prediction_id: crypto.randomUUID(), duration_seconds: input.duration_seconds, scheduled_at: target,
      hashtag_count: input.hashtag_count, caption: input.caption ?? "",
      label,
      eligible_videos: summary.eligible_videos,
      warnings: Array.isArray(result.warnings)
        ? [...new Set(result.warnings.filter(warning => typeof warning === "string").map(warning => warning.slice(0, 300)))].slice(0, 4)
        : [],
    };
  } catch {
    signal?.throwIfAborted();
    return { status: 503, error: "Model prediksi belum dapat diakses. Coba lagi nanti." };
  }
}
