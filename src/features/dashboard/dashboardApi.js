export async function dashboardRequest(params, signal) {
  let response;
  try {
    response = await fetch("/api/dashboard?" + new URLSearchParams(params), {
      credentials: "same-origin", cache: "no-store", signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Tidak dapat terhubung. Periksa koneksi lalu coba lagi.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result || !("data" in result)) {
    const error = new Error(result?.error?.message || "Ringkasan belum dapat dimuat. Silakan coba lagi.");
    error.status = response.status;
    error.code = result?.error?.code;
    throw error;
  }
  return result;
}
