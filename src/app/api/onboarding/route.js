import { requireUser } from "@/lib/auth/requireUser";
import { createAuthService } from "@/lib/auth/authService";
import { success, failure, readJson, verifyOrigin } from "@/lib/api/errors";
export async function POST(request) {
  try {
    verifyOrigin(request);
    const { supabase } = await requireUser({ onboarding: false });
    return success(
      await createAuthService(supabase).completeOnboarding(
        await readJson(request),
      ),
    );
  } catch (error) {
    return failure(error);
  }
}
