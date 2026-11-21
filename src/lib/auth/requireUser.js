import { cache } from "react";
import { connection } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { createAuthService } from "./authService";
import { ApiError } from "@/lib/api/errors";

const currentContext = cache(async () => {
  await connection();
  try {
    return await createAuthService(await createClient()).getContext({
      onboarding: false,
    });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      503,
      "AUTH_UNAVAILABLE",
      "Layanan akun belum tersedia. Silakan coba lagi.",
    );
  }
});
export async function requireUser({ onboarding = true } = {}) {
  const context = await currentContext();
  if (onboarding && !context.onboardingCompleted)
    throw new ApiError(
      409,
      "ONBOARDING_REQUIRED",
      "Lengkapi profil usaha terlebih dahulu.",
    );
  return context;
}
export async function optionalUser() {
  try {
    return await requireUser({ onboarding: false });
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}
