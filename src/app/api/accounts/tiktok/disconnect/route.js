import { handleAccounts } from "@/features/accounts/routeHandler";
export const maxDuration = 60;
export async function POST(request) { return handleAccounts(request, "disconnect"); }
