import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import { supabaseServerFetch } from "./fetch";

export async function updateSession(request) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const pathname = request.nextUrl.pathname;
  const isDashboard =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isOnboarding = pathname === "/onboarding";
  const isLogin = pathname === "/login";
  const protectedPage = isDashboard || isOnboarding;
  const redirectTo = (path, error) => {
    const destination = request.nextUrl.clone();
    const host = request.headers.get("host");
    if (host) destination.host = host;
    destination.pathname = path;
    destination.search = "";
    if (error) destination.searchParams.set("error", error);
    const redirect = NextResponse.redirect(destination);
    for (const cookie of response.cookies.getAll())
      redirect.cookies.set(cookie);
    for (const name of ["cache-control", "pragma", "expires"]) {
      const value = response.headers.get(name);
      if (value !== null) redirect.headers.set(name, value);
    }
    redirect.headers.set("cache-control", "private, no-store");
    return redirect;
  };
  if (!url || !key)
    return protectedPage ? redirectTo("/login", "unavailable") : response;
  const pendingCookies = new Map();
  const pendingHeaders = new Headers();
  const supabase = createServerClient(url, key, {
    global: { fetch: supabaseServerFetch },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value, options } of cookiesToSet) {
          request.cookies.set(name, value);
          pendingCookies.set(name, { name, value, options });
        }
        for (const [name, value] of Object.entries(headers || {}))
          pendingHeaders.set(name, value);
        response = NextResponse.next({ request });
        for (const cookie of pendingCookies.values())
          response.cookies.set(cookie);
        pendingHeaders.forEach((value, name) =>
          response.headers.set(name, value),
        );
      },
    },
  });
  try {
    const { data, error } = await supabase.auth.getClaims();
    if (
      error?.status >= 500 ||
      error?.name === "AuthRetryableFetchError" ||
      error?.name === "TimeoutError" ||
      error?.name === "AbortError"
    )
      return protectedPage ? redirectTo("/login", "unavailable") : response;
    if (
      error ||
      !data?.claims?.sub ||
      !data.claims.email ||
      data.claims.is_anonymous
    )
      return protectedPage ? redirectTo("/login", "denied") : response;
    // Preliminary page routing only. Server guards and RLS still verify every access.
    if (protectedPage || isLogin) {
      const config = await supabase
        .from("config")
        .select("user_id")
        .eq("user_id", data.claims.sub)
        .maybeSingle();
      if (config.error)
        return protectedPage ? redirectTo("/login", "profile") : response;
      if (isLogin)
        return redirectTo(config.data ? "/dashboard" : "/onboarding");
      if (isDashboard && !config.data) return redirectTo("/onboarding");
      if (isOnboarding && config.data) return redirectTo("/dashboard");
    }
  } catch {
    if (protectedPage) return redirectTo("/login", "unavailable");
  }
  return response;
}
