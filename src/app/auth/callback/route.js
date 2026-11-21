import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { createAuthService } from "@/lib/auth/authService";

export async function GET(request) {
  const redirect = (path) => {
    const destination = new URL(path, request.url);
    const host = request.headers.get("host");
    if (host) destination.host = host;
    const response = NextResponse.redirect(destination, 303);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  };
  let supabase;
  try {
    const code = request.nextUrl.searchParams.get("code");
    if (!code || request.nextUrl.searchParams.has("error"))
      return redirect("/login?error=oauth");
    supabase = await createClient();
    const flowId = request.nextUrl.searchParams.get("sb_flow_id");
    const { error } = await supabase.auth.exchangeCodeForSession(
      code,
      flowId ? { flowId } : undefined,
    );
    if (error) return redirect("/login?error=oauth");
  } catch {
    return redirect("/login?error=oauth");
  }
  try {
    const context = await createAuthService(supabase).getContext({
      onboarding: false,
    });
    return redirect(context.onboardingCompleted ? "/dashboard" : "/onboarding");
  } catch {
    return redirect("/login?error=profile");
  }
}
