import { ApiError } from "../../lib/api/errors.js";
import {
  uuidSchema,
  createConversationSchema,
  sendMessageSchema,
  renameConversationSchema,
  listConversationsSchema,
  parseMessageCursor,
} from "./aiSchema.js";
const CONVERSATION_COLUMNS = "id,title,created_at,updated_at";
const MESSAGE_COLUMNS = "id,conversation_id,role,content,created_at";
function check(error) {
  if (!error) return;
  const status = /^PT(401|404|409|422)$/.exec(error.code)?.[1];
  if (status)
    throw new ApiError(
      Number(status),
      {
        401: "UNAUTHORIZED",
        404: "NOT_FOUND",
        409: "CONFLICT",
        422: "VALIDATION_ERROR",
      }[status],
      error.message,
    );
  if (error.code === "23505")
    throw new ApiError(409, "CONFLICT", "ID sudah digunakan.");
  throw new ApiError(
    503,
    "AI_STORAGE_UNAVAILABLE",
    "Percakapan belum dapat disimpan atau dibaca. Silakan coba lagi.",
  );
}
export function createAiService(supabase, userId) {
  uuidSchema.parse(userId);
  async function get(id) {
    uuidSchema.parse(id);
    const { data, error } = await supabase
      .from("ai_conversations")
      .select(CONVERSATION_COLUMNS)
      .eq("user_id", userId)
      .eq("id", id)
      .maybeSingle();
    check(error);
    if (!data)
      throw new ApiError(404, "NOT_FOUND", "Percakapan tidak ditemukan.");
    return data;
  }
  async function save(conversationId, messageId, content, create) {
    const { data, error } = await supabase.rpc("save_ai_user_message", {
      p_conversation_id: conversationId,
      p_message_id: messageId,
      p_content: content,
      p_create: create,
    });
    check(error);
    return data;
  }
  return {
    async list(query) {
      const { q, page } = listConversationsSchema.parse(query);
      let request = supabase
        .from("ai_conversations")
        .select(CONVERSATION_COLUMNS)
        .eq("user_id", userId);
      if (q)
        request = request.ilike("title", `%${q.replace(/[\\%_]/g, "\\$&")}%`);
      const { data, error } = await request
        .order("updated_at", { ascending: false })
        .order("id", { ascending: false })
        .range((page - 1) * 20, page * 20);
      check(error);
      return {
        data: data.slice(0, 20),
        meta: { page, hasMore: data.length > 20 },
      };
    },
    create(body) {
      const { id, message_id, content } = createConversationSchema.parse(body);
      return save(id, message_id, content, true);
    },
    async rename(id, body) {
      await get(id);
      const { title } = renameConversationSchema.parse(body);
      const { data, error } = await supabase
        .from("ai_conversations")
        .update({ title })
        .eq("user_id", userId)
        .eq("id", id)
        .select(CONVERSATION_COLUMNS)
        .maybeSingle();
      check(error);
      if (!data)
        throw new ApiError(404, "NOT_FOUND", "Percakapan tidak ditemukan.");
      return data;
    },
    async remove(id) {
      uuidSchema.parse(id);
      const { data, error } = await supabase
        .from("ai_conversations")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle();
      check(error);
      if (!data) throw new ApiError(404, "NOT_FOUND", "Sesi tidak ditemukan.");
      return data;
    },
    async messages(id, query) {
      const conversation = await get(id);
      const cursor = parseMessageCursor(query);
      let request = supabase
        .from("ai_messages")
        .select(MESSAGE_COLUMNS)
        .neq("content", "")
        .eq("user_id", userId)
        .eq("conversation_id", id);
      if (cursor)
        request = request.or(
          `created_at.lt.${cursor.before_at},and(created_at.eq.${cursor.before_at},id.lt.${cursor.before_id})`,
        );
      const { data, error } = await request
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(51);
      check(error);
      const rows = data.slice(0, 50);
      const oldest = rows.at(-1);
      return {
        data: { conversation, messages: rows.toReversed() },
        meta: {
          nextCursor:
            data.length > 50
              ? { before_at: oldest.created_at, before_id: oldest.id }
              : null,
        },
      };
    },
    async send(id, body) {
      uuidSchema.parse(id);
      const { id: messageId, content } = sendMessageSchema.parse(body);
      return save(id, messageId, content, false);
    },
  };
}
