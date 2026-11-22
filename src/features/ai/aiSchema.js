import { z } from "zod";

export const uuidSchema = z.uuid();
const content = z
  .string()
  .trim()
  .min(1, "Pesan wajib diisi.")
  .max(10000, "Pesan maksimal 10.000 karakter.");
export const createConversationSchema = z
  .object({ id: uuidSchema, message_id: uuidSchema, content })
  .strict();
export const sendMessageSchema = z.object({ id: uuidSchema, content }).strict();
export const renameConversationSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Judul wajib diisi.")
      .max(160, "Judul maksimal 160 karakter."),
  })
  .strict();
export const listConversationsSchema = z
  .object({
    q: z.string().trim().max(160).default(""),
    page: z.coerce.number().int().min(1).max(100000).default(1),
  })
  .strict();
const timestamp = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/,
  )
  .refine((value) => Number.isFinite(Date.parse(value)));
export const messageCursorSchema = z
  .object({ before_at: timestamp, before_id: uuidSchema })
  .strict();
export function parseMessageCursor(query) {
  if (!Object.keys(query).length) return null;
  return messageCursorSchema.parse(query);
}
