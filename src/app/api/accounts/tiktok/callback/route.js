import { handleAccounts } from "@/features/accounts/routeHandler";
export const maxDuration = 60;
export async function GET(request) { return handleAccounts(request, "callback"); }
