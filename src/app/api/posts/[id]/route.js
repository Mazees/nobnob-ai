import { connection } from "next/server";
import { requireUser } from "@/lib/auth/requireUser";
import { success, failure, readJson, verifyOrigin } from "@/lib/api/errors";
import { createPostsService } from "@/features/posts/postsService";

export async function GET(request, { params }) {
  await connection();
  try {
    const { supabase, user } = await requireUser();
    return success(
      await createPostsService(supabase, user.id).get((await params).id),
    );
  } catch (error) {
    return failure(error);
  }
}
export async function PATCH(request, { params }) {
  try {
    verifyOrigin(request);
    const { supabase, user } = await requireUser();
    return success(
      await createPostsService(supabase, user.id).patch(
        (await params).id,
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
    return success(
      await createPostsService(supabase, user.id).remove((await params).id),
    );
  } catch (error) {
    return failure(error);
  }
}
