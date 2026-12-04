export const DEFAULT_SUPABASE_FETCH_TIMEOUT_MS = 10_000;

export function createTimedFetch({
  timeoutMs = DEFAULT_SUPABASE_FETCH_TIMEOUT_MS,
  fetchImpl = globalThis.fetch,
} = {}) {
  return (input, init = {}) => {
    const timeoutSignal = AbortSignal.timeout(timeoutMs);
    const upstreamSignal =
      init?.signal ??
      (typeof Request !== "undefined" && input instanceof Request
        ? input.signal
        : undefined);
    const signal =
      upstreamSignal && typeof AbortSignal.any === "function"
        ? AbortSignal.any([upstreamSignal, timeoutSignal])
        : upstreamSignal ?? timeoutSignal;

    return fetchImpl(input, { ...init, signal });
  };
}

export const supabaseServerFetch = createTimedFetch();
