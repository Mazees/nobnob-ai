import { connection } from "next/server";
import { requireUser } from "@/lib/auth/requireUser";
import { success, failure } from "@/lib/api/errors";
import { createDashboardService } from "@/features/dashboard/dashboardService";

export async function GET(request) {
  await connection();
  try {
    const { supabase, user } = await requireUser();
    const result = await createDashboardService(supabase, user.id).overview(
      Object.fromEntries(new URL(request.url).searchParams), request.signal,
    );
    return success(result.data, result.meta);
  } catch (error) {
    return failure(error);
  }
}
