export async function calendarRequest(params, { signal } = {}) {
  let response;
  try {
    const query = new URLSearchParams(params);
    response = await fetch(`/api/calendar?${query.toString()}`, {
      method: "GET",
      signal,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Tidak dapat terhubung ke server untuk memuat kalender.");
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || !result || !("data" in result)) {
    const error = new Error(
      result?.error?.message ||
        "Gagal memuat jadwal kalender. Silakan coba lagi.",
    );
    error.status = response.status;
    error.code = result?.error?.code;
    error.fields = result?.error?.fields;
    throw error;
  }

  return result;
}
