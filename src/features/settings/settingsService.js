import { z } from "zod";
import { ApiError } from "@/lib/api/errors";

const settingsFields =
  "user_id,name,description,preference,ai_base_url,ai_model";

export const settingsSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Nama usaha wajib diisi.")
      .max(160, "Nama usaha maksimal 160 karakter.")
      .optional(),
    description: z
      .string()
      .trim()
      .max(5000, "Deskripsi maksimal 5000 karakter.")
      .optional(),
    preference: z
      .string()
      .trim()
      .max(5000, "Preferensi maksimal 5000 karakter.")
      .optional(),
    ai_base_url: z
      .string()
      .trim()
      .max(500, "URL maksimal 500 karakter.")
      .optional(),
    ai_model: z
      .string()
      .trim()
      .max(160, "Nama model maksimal 160 karakter.")
      .optional(),
  })
  .strict()
  .refine((values) => Object.keys(values).length > 0, {
    message: "Tidak ada pengaturan untuk disimpan.",
  });

function check(error) {
  if (!error) return;
  throw new ApiError(
    503,
    "SETTINGS_UNAVAILABLE",
    "Pengaturan belum dapat disimpan. Silakan coba lagi.",
  );
}

export function createSettingsService(supabase, userId) {
  return {
    async update(body) {
      const values = settingsSchema.parse(body);
      const { data, error } = await supabase
        .from("config")
        .update(values)
        .eq("user_id", userId)
        .select(settingsFields)
        .maybeSingle();
      check(error);
      if (!data)
        throw new ApiError(
          409,
          "SETTINGS_NOT_FOUND",
          "Profil usaha tidak ditemukan. Muat ulang halaman lalu coba lagi.",
        );
      return data;
    },
  };
}
