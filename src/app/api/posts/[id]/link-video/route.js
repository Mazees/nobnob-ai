import { requireUser } from "@/lib/auth/requireUser";
import { success, failure, readJson, verifyOrigin } from "@/lib/api/errors";
import { createPostsService } from "@/features/posts/postsService";
import { accountsService } from "@/features/accounts/server";

export async function POST(request, { params }) {
  try {
    verifyOrigin(request);
    const { supabase, user } = await requireUser();
    return success(
      await createPostsService(supabase, user.id).link(
        (await params).id,
        await readJson(request),
        token => accountsService(user.id).resolveVideoSelection(token),
      ),
    );
  } catch (error) {
    return failure(error);
  }
}
