import { readEventStream } from "./eventStream";

export async function aiRequest(
  path = "",
  { method = "GET", body, signal } = {},
) {
  let response;
  try {
    response = await fetch(`/api/ai/conversations${path}`, {
      method,
      signal,
      credentials: "same-origin",
      cache: "no-store",
      ...(body !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Tidak dapat terhubung. Periksa koneksi lalu coba lagi.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result || !("data" in result)) {
    const error = new Error(
      result?.error?.message || "Permintaan gagal. Silakan coba lagi.",
    );
    error.status = response.status;
    error.code = result?.error?.code;
    error.fields = result?.error?.fields;
    throw error;
  }
  return result;
}

export async function runAiMessage(conversationId, messageId, { onStatus, onDelta, onReset, onCommentary, attemptId, signal }) {
  const response = await fetch(`/api/ai/conversations/${conversationId}/run`, {
    method: "POST", cache: "no-store", signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message_id: messageId, attempt_id: attemptId }),
  });
  if (!response.ok || !response.body) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.error?.message || "AI belum dapat menjawab. Coba lagi.");
  }
  for await (const { event, data } of readEventStream(response.body)) {
    const payload = JSON.parse(data);
    if (event === "status") onStatus?.(payload.tool);
    if (event === "delta" && typeof payload.text === "string") onDelta?.(payload.text);
    if (event === "reset") onReset?.();
    if (event === "commentary" && typeof payload.text === "string") onCommentary?.(payload.text);
    if (event === "done") return payload;
    if (event === "error") throw new Error(payload.message);
  }
  throw new Error("Koneksi terputus sebelum jawaban diterima. Coba lagi.");
}
