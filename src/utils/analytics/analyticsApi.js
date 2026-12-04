export async function analyticsRequest(params = {}, { signal } = {}) {
  let response;
  try {
    const query = new URLSearchParams();
    if (params instanceof URLSearchParams) {
      for (const [key, value] of params.entries()) {
        if (value !== undefined && value !== null && value !== "") {
          query.set(key, String(value));
        }
      }
    } else if (params && typeof params === "object") {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== "") {
          query.set(key, String(value));
        }
      }
    }
    const queryString = query.toString();
    const url = queryString
      ? `/api/analytics?${queryString}`
      : "/api/analytics";

    response = await fetch(url, {
      method: "GET",
      signal,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Tidak dapat terhubung ke server untuk memuat analitik.");
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || !result || !("data" in result)) {
    const error = new Error(
      result?.error?.message ||
        "Gagal memuat data analitik. Silakan coba lagi.",
    );
    error.status = response.status;
    error.code = result?.error?.code;
    error.fields = result?.error?.fields;
    throw error;
  }

  return result;
}

export function analyticsQueryOptions(queryKeys, params) {
  return {
    queryKey: queryKeys.analyticsReport(params),
    queryFn: ({ signal }) => analyticsRequest(params, { signal }),
  };
}
