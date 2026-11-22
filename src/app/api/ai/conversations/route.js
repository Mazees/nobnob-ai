import { connection } from "next/server";
import { requireUser } from "@/lib/auth/requireUser";
import { success, failure, readJson, verifyOrigin } from "@/lib/api/errors";
import { createAiService } from "@/features/ai/aiService";

export async function GET(request) {
  await connection();
  try {
    const { supabase, user } = await requireUser();
    const result = await createAiService(supabase, user.id).list(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    return success(result.data, result.meta);
  } catch (error) {
    return failure(error);
  }
}
export async function POST(request) {
  try {
    verifyOrigin(request);
    const { supabase, user } = await requireUser();
    const result = await createAiService(supabase, user.id).create(
      await readJson(request),
    );
    return success(
      { conversation: result.conversation, message: result.message },
      { replayed: !result.created },
      result.created ? 201 : 200,
    );
  } catch (error) {
    return failure(error);
  }
}
