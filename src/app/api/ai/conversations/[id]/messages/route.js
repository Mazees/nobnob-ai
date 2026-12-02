import { connection } from "next/server";
import { requireUser } from "@/lib/auth/requireUser";
import { success, failure, readJson, verifyOrigin } from "@/lib/api/errors";
import { createAiService } from "@/features/ai/aiService";
import { createAgentRepository } from "@/features/ai/agentRepository";

export async function GET(request, { params }) {
  await connection();
  try {
    const { supabase, user } = await requireUser();
    const { id } = await params;
    const result = await createAiService(supabase, user.id).messages(
      id,
      Object.fromEntries(new URL(request.url).searchParams),
    );
    const latest = result.data.messages.at(-1);
    let activeProposal = null;
    if (!new URL(request.url).searchParams.has("before_at") &&
        latest?.role === "assistant" && process.env.AI_DATABASE_URL) {
      try {
        activeProposal = await createAgentRepository(user.id, id).activeProposal(latest.id);
      } catch {
        // Saved messages remain readable during a backend outage.
      }
    }
    return success(result.data, { ...result.meta, activeProposal });
  } catch (error) {
    return failure(error);
  }
}
export async function POST(request, { params }) {
  try {
    verifyOrigin(request);
    const { supabase, user } = await requireUser();
    const { id } = await params;
    const result = await createAiService(supabase, user.id).send(
      id,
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
