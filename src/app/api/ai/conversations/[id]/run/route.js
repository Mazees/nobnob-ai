import { z } from "zod";
import { requireUser } from "@/lib/auth/requireUser";
import { ApiError, failure, readJson, verifyOrigin } from "@/lib/api/errors";
import { createAgentRepository } from "@/features/ai/agentRepository";
import { runAgent } from "@/features/ai/agentRun";

export async function POST(request, { params }) {
  try {
    verifyOrigin(request);
    const context = await requireUser();
    const id = z.uuid().parse((await params).id);
    const { message_id: messageId } = z.object({ message_id: z.uuid() }).strict().parse(await readJson(request));
    const repository = createAgentRepository(context.user.id, id, messageId);
    const run = new AbortController();
    const signal = AbortSignal.any([request.signal, run.signal]);
    const lease = crypto.randomUUID();
    const turn = await repository.claim(lease);
    const encoder = new TextEncoder();
    let closed = false;
    const stream = new ReadableStream({
      async start(controller) {
        function send(type, data) {
          if (!closed) controller.enqueue(encoder.encode("event: " + type + "\ndata: " + JSON.stringify(data) + "\n\n"));
        }
        const heartbeat = setInterval(() => {
          if (!closed) controller.enqueue(encoder.encode(": heartbeat\n\n"));
        }, 10000);
        const leaseError = new ApiError(503, "AI_LEASE_LOST", "Koneksi ke penyimpanan AI terputus. Coba lagi.");
        let renewal;
        function scheduleRenewal() {
          renewal = setTimeout(async () => {
            try {
              if (!await repository.renew(lease)) throw leaseError;
              if (!signal.aborted) scheduleRenewal();
            } catch {
              run.abort(leaseError);
            }
          }, 20000);
        }
        if (!turn.replay) scheduleRenewal();
        try {
          send("status", { tool: null });
          const result = turn.replay ?? await runAgent({
            context, repository, turn, lease, signal,
            onStep: tool => send("status", { tool }),
            onDelta: text => send("delta", { text }),
            onReset: () => send("reset", {}),
            onRetry: () => send("status", { tool: "retry_provider" }),
          });
          send("done", result);
        } catch (error) {
          await repository.fail(lease).catch(() => {});
          const publicError = [run.signal.reason, error, error.cause].find(cause => cause instanceof ApiError);
          send("error", { message: publicError?.message ?? "AI belum dapat menjawab. Coba lagi." });
        } finally {
          clearInterval(heartbeat);
          run.abort();
          clearTimeout(renewal);
          if (!closed) controller.close();
        }
      },
      cancel() {
        closed = true;
        run.abort();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "private, no-cache, no-store, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    return failure(error);
  }
}
