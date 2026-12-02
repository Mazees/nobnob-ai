import { createTool } from "react-agent-js";
import { accountsService } from "../accounts/server";
import { createPostsService } from "../posts/postsService";
import { createPostSchema, updatePostSchema, linkVideoSchema, idSchema, preparePost, fromWibInput, toWibInput } from "../posts/postSchema";
import { predict } from "./agentPrediction";
import { getTrendingTopics } from "./trends";

const string = { type: "string" };
const id = { type: "string", pattern: "^[a-fA-F0-9-]{36}$" };
const windowDate = { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" };
const postFields = {
  title: { ...string, maxLength: 160 }, content: { ...string, maxLength: 3000 },
  caption: { ...string, maxLength: 1000 }, hashtags: { type: "array", maxItems: 15, items: { ...string, maxLength: 80 } },
  duration_seconds: { type: ["integer", "null"], minimum: 1, maximum: 359999 },
  scheduled_at: { type: ["string", "null"], description: "ISO 8601 dengan zona waktu +07:00" },
  status: { enum: ["draft", "scheduled", "uploaded"] },
  prediction_id: { ...string, description: "ID dari hasil tool prediksi yang relevan." },
};

export function buildAgentTools({ user, supabase }, history) {
  const posts = createPostsService(supabase, user.id);
  const predictions = [];
  const knownPredictions = history.flatMap(row => row.response_state?.predictions ?? []);
  let proposal;
  let trendSource;
  let calls = 0;
  function tool(name, description, properties, required, needsApproval, execute) {
    return createTool({
      name, description, inputSchema: { type: "object", properties, required, additionalProperties: false },
      async execute(args, context) {
        context.signal?.throwIfAborted();
        if (++calls > 12) return { error: "Batas 12 panggilan tool tercapai." };
        if (needsApproval && proposal) return { error: "Satu usulan perubahan sudah disiapkan pada giliran ini." };
        try {
          return await execute(args, context.signal);
        } catch (error) {
          context.signal?.throwIfAborted();
          return { error: error.status && error.status < 500 ? error.message : "Data belum dapat diproses. Periksa isian atau coba lagi." };
        }
      },
    });
  }
  async function propose(name, args) {
    const { post_id: postId, prediction_id: predictionId, ...input } = args;
    const previous = postId ? await posts.get(idSchema.parse(postId)) : null;
    let changes;
    if (name === "create_post") changes = preparePost(createPostSchema.parse(input));
    if (name === "update_post") {
      changes = predictionId && !Object.keys(input).length ? {} : preparePost(updatePostSchema.parse(input), previous);
    }
    if (name === "link_video") {
      if (previous.status !== "scheduled") return { error: "Hanya Post Terjadwal yang bisa ditautkan." };
      changes = { video_url: linkVideoSchema.parse(input).video_url, status: "uploaded" };
    }
    if (predictionId) {
      const result = [...knownPredictions, ...predictions].find(item => item.prediction_id === predictionId);
      const post = { ...previous, ...changes };
      if (!result?.label || post.duration_seconds !== result.duration_seconds ||
        (post.scheduled_at && Date.parse(post.scheduled_at) !== Date.parse(result.scheduled_at)) ||
        post.hashtags?.length !== result.hashtag_count || post.caption !== result.caption)
        return { error: "Prediksi tidak cocok dengan durasi, jadwal, hashtag, atau caption Post. Hitung ulang." };
      changes.prediction = {
        status: "ready", label: result.label,
        scheduled_at: result.scheduled_at, eligible_videos: result.eligible_videos,
      };
    }
    const display = Object.fromEntries(Object.entries(changes ?? {}).filter(([key, value]) =>
      previous ? JSON.stringify(value) !== JSON.stringify(previous[key]) : value !== null && value !== "",
    ));
    if (name === "update_post" && !Object.keys(display).length) return { error: "Tidak ada perubahan pada Post." };
    if (typeof display.scheduled_at === "string") display.scheduled_at = toWibInput(display.scheduled_at).replace("T", " ") + " WIB";
    proposal = { tool: name, post_id: postId, version: previous?.updated_at, title: previous?.title ?? changes?.title, changes, display };
    return { approval_required: true };
  }
  const tools = [
    tool("get_trending_topics", "Ambil topik Google Search Indonesia ketika pengguna meminta tren atau ide aktual.", {}, [], false,
      async (_, signal) => {
        const result = await getTrendingTopics(signal);
        if (result.topics?.length) trendSource = result.source_url;
        return result;
      }),
    tool("search_posts", "Cari Post berdasarkan judul atau status.", { q: { ...string, maxLength: 160 }, status: { enum: ["all", "draft", "scheduled", "uploaded"] }, page: { type: "integer", minimum: 1 } }, [], false,
      async args => {
        const result = await posts.list(args);
        return { meta: result.meta, posts: result.data.map(({ id, title, status, scheduled_at }) => ({ id, title, status, scheduled_at })) };
      }),
    tool("get_post", "Baca isi Post milik pengguna.", { post_id: id }, ["post_id"], false,
      async ({ post_id: postId }) => {
        const { prediction, ...post } = await posts.get(postId);
        return { ...post, prediction: prediction ? { label: prediction.label ?? null, status: prediction.status } : null };
      }),
    tool("get_content_schedule", "Baca jadwal konten dalam rentang tanggal WIB inklusif (maksimal 31 hari).",
      { from: windowDate, to: windowDate }, ["from", "to"], false, async ({ from, to }) => {
        const start = new Date(fromWibInput(from + "T00:00"));
        const end = new Date(Date.parse(fromWibInput(to + "T00:00")) + 86400000);
        if (end <= start || end - start > 31 * 86400000) return { error: "Pilih rentang maksimal 31 hari." };
        const { data, error } = await supabase.from("posts").select("id,title,status,scheduled_at")
          .eq("user_id", user.id).neq("status", "draft").gte("scheduled_at", start.toISOString())
          .lt("scheduled_at", end.toISOString()).order("scheduled_at").limit(31);
        if (error) throw error;
        return { posts: data.slice(0, 30).map(row => ({ ...row, scheduled_wib: toWibInput(row.scheduled_at) })), has_more: data.length > 30 };
      }),
    tool("get_content_performance", "Ambil statistik TikTok aktual untuk Post yang tertaut.",
      { post_id: id }, ["post_id"], false, async ({ post_id: postId }, signal) => {
        const post = await posts.get(postId);
        if (!post.video_url) return { error: "Post belum memiliki tautan TikTok." };
        const videoId = new URL(post.video_url).pathname.split("/").at(-1);
        const history = await accountsService(user.id).history(new Date(), signal);
        const video = history.videos.find(row => row.id === videoId);
        return video ? { title: post.title, stats: video.metrics, fetched_at: history.coverage.fetched_at } :
          { error: history.coverage.status === "complete" ? "Video tidak ditemukan di akun TikTok terhubung." : "Histori masih sebagian dan video belum ditemukan." };
      }),
    tool("predict_content_performance", "Tentukan label potensi performa berdasarkan histori akun untuk ide dengan durasi, waktu unggah WIB, dan jumlah hashtag.",
      { duration_seconds: { type: "integer", minimum: 10, maximum: 180 }, scheduled_wib: { type: "string", description: "YYYY-MM-DDTHH:MM dalam WIB" },
        hashtag_count: { type: "integer", minimum: 0, maximum: 15 }, caption: { ...string, maxLength: 4000 } },
      ["duration_seconds", "scheduled_wib", "hashtag_count"], false, async (args, signal) => {
        const result = await predict(args, (before, abort) => accountsService(user.id).history(before, abort), signal);
        if (!result.error) predictions.push(result);
        return result;
      }),
    tool("create_post", "Siapkan usulan membuat Post. Butuh persetujuan di chat.", postFields, ["title", "status"], true, args => propose("create_post", args)),
    tool("update_post", "Siapkan usulan mengedit, menjadwalkan atau membatalkan jadwal Post.", { post_id: id, ...postFields }, ["post_id"], true, args => propose("update_post", args)),
    tool("link_video", "Siapkan usulan menautkan URL video TikTok ke Post Terjadwal.", { post_id: id, video_url: { ...string, maxLength: 500 } }, ["post_id", "video_url"], true, args => propose("link_video", args)),
    tool("delete_post", "Siapkan usulan menghapus Post yang disebut pengguna.", { post_id: id }, ["post_id"], true, args => propose("delete_post", args)),
  ];
  return { tools, predictions, getProposal: () => proposal, getTrendSource: () => trendSource };
}
