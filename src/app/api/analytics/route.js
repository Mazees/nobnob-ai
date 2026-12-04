import { connection } from "next/server";
import { requireUser } from "@/lib/auth/requireUser";
import { success, failure } from "@/lib/api/errors";
import { createAnalyticsService } from "@/utils/analytics/service";
import { accountsService } from "@/features/accounts/server";

export async function GET(request) {
  await connection();
  try {
    const { supabase, user } = await requireUser();
    const result = await createAnalyticsService(supabase, user.id, {
      fetchLiveMetrics: ({ videoIds, signal }) => accountsService(user.id).videoMetrics(videoIds, signal),
    }).getReport(new URL(request.url).searchParams, new Date(), request.signal);
    return success(result.data, result.meta);
  } catch (error) {
    return failure(error);
  }
}
