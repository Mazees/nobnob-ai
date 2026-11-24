import { z } from "zod";
import { ApiError } from "../api/errors.js";

export const onboardingSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Nama usaha wajib diisi.")
      .max(160, "Nama usaha maksimal 160 karakter."),
    description: z
      .string()
      .trim()
      .max(5000, "Deskripsi maksimal 5000 karakter.")
      .optional()
      .default(""),
  })
  .strict();
function databaseError(error) {
  if (error)
    throw new ApiError(
      503,
      "PROFILE_UNAVAILABLE",
      "Data akun belum dapat diproses. Silakan coba lagi.",
    );
}
export function createAuthService(supabase) {
  async function getContext({ onboarding = true } = {}) {
    const { data, error } = await supabase.auth.getClaims();
    if (
      error?.status >= 500 ||
      error?.name === "AuthRetryableFetchError" ||
      error?.name === "TimeoutError" ||
      error?.name === "AbortError"
    )
      throw new ApiError(
        503,
        "AUTH_UNAVAILABLE",
        "Layanan login belum tersedia. Silakan coba lagi.",
      );
    const claims = data?.claims;
    const email =
      typeof claims?.email === "string"
        ? claims.email.trim().toLowerCase()
        : "";
    if (
      error ||
      !z.uuid().safeParse(claims?.sub).success ||
      !email ||
      claims.is_anonymous
    )
      throw new ApiError(
        401,
        "UNAUTHENTICATED",
        "Silakan masuk dengan akun Google.",
      );
    const user = { id: claims.sub, email };
    const [initialProfile, config] = await Promise.all([
      supabase
        .from("users")
        .select("id,email")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("config")
        .select("user_id,name,description,preference")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);
    let profile = initialProfile;
    databaseError(profile.error);
    if (!profile.data) {
      const inserted = await supabase
        .from("users")
        .upsert(user, { onConflict: "id", ignoreDuplicates: true });
      databaseError(inserted.error);
      profile = await supabase
        .from("users")
        .select("id,email")
        .eq("id", user.id)
        .maybeSingle();
      databaseError(profile.error);
      if (!profile.data)
        throw new ApiError(
          503,
          "PROFILE_UNAVAILABLE",
          "Profil belum berhasil dibuat. Silakan coba lagi.",
        );
    }
    if (profile.data.email !== email) {
      databaseError(
        (await supabase.from("users").update({ email }).eq("id", user.id))
          .error,
      );
    }
    databaseError(config.error);
    if (onboarding && !config.data)
      throw new ApiError(
        409,
        "ONBOARDING_REQUIRED",
        "Lengkapi profil usaha terlebih dahulu.",
      );
    return {
      supabase,
      user,
      business: config.data,
      onboardingCompleted: !!config.data,
    };
  }
  async function completeOnboarding(body) {
    const context = await getContext({ onboarding: false });
    const values = onboardingSchema.parse(body);
    if (!context.business) {
      const inserted = await supabase
        .from("config")
        .upsert(
          { user_id: context.user.id, ...values },
          { onConflict: "user_id", ignoreDuplicates: true },
        );
      databaseError(inserted.error);
    }
    const result = await supabase
      .from("config")
      .select("user_id,name,description,preference")
      .eq("user_id", context.user.id)
      .maybeSingle();
    databaseError(result.error);
    if (!result.data)
      throw new ApiError(
        503,
        "PROFILE_UNAVAILABLE",
        "Profil usaha belum berhasil disimpan. Silakan coba lagi.",
      );
    return result.data;
  }
  return { getContext, completeOnboarding };
}
