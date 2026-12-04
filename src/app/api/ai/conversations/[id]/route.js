import { requireUser } from "@/lib/auth/requireUser";
import { success, failure, readJson, verifyOrigin } from "@/lib/api/errors";
import { createAiService } from "@/features/ai/aiService";

export async function PATCH(request, { params }) {
  try {
    verifyOrigin(request);
    const { supabase, user } = await requireUser();
    const { id } = await params;
    return success(
      await createAiService(supabase, user.id).rename(
        id,
        await readJson(request),
      ),
    );
  } catch (error) {
    return failure(error);
  }
}

export async function DELETE(request, { params }) {
  try {
    verifyOrigin(request);
    const { supabase, user } = await requireUser();
    const { id } = await params;
    return success(await createAiService(supabase, user.id).remove(id));
  } catch (error) {
    return failure(error);
  }
}
