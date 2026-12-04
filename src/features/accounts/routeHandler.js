import "server-only";
import { connection } from "next/server";
import { requireUser } from "@/lib/auth/requireUser";
import { getTikTokConfig } from "./config";
import { accountsService } from "./server";
import { createAccountsHandlers } from "./handlers";
import { ApiError } from "@/lib/api/errors";
const handle = createAccountsHandlers({ authenticate: requireUser, configFor: getTikTokConfig, serviceFor: accountsService,
  sessionFor: async ({ supabase }) => {
    const { data, error } = await supabase.auth.getClaims();
    const sessionId = data?.claims?.session_id;
    if (error || typeof sessionId !== "string" || !sessionId) throw new ApiError(401, "UNAUTHENTICATED", "Silakan masuk kembali ke NobNob.");
    return sessionId;
  },
});
export async function handleAccounts(request, action) {
  await connection();
  return handle(request, action);
}
