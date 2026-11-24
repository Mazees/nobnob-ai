import { requireUser } from "@/lib/auth/requireUser";
import {
  failure,
  readJson,
  success,
  verifyOrigin,
} from "@/lib/api/errors";
import { createSettingsService } from "@/features/settings/settingsService";

export async function PATCH(request) {
  try {
    verifyOrigin(request);
    const { supabase, user } = await requireUser();
    const settings = await createSettingsService(supabase, user.id).update(
      await readJson(request),
    );
    return success(settings);
  } catch (error) {
    return failure(error);
  }
}
