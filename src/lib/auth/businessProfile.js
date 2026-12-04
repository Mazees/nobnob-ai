import { z } from "zod";

export const businessFields = {
  name: z.string().trim().min(1, "Nama usaha wajib diisi.").max(160, "Nama usaha maksimal 160 karakter."),
  description: z.string().trim().max(5000, "Deskripsi maksimal 5000 karakter."),
  preference: z.string().trim().max(5000, "Preferensi maksimal 5000 karakter."),
};

export const onboardingSchema = z.object({
  ...businessFields,
  description: businessFields.description.default(""),
  preference: businessFields.preference.default(""),
}).strict();
