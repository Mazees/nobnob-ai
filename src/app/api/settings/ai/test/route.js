import { requireUser } from "@/lib/auth/requireUser";
import { failure, success, verifyOrigin } from "@/lib/api/errors";
import { createProviderSettings, testProviderConnection } from "@/features/settings/providerSettings";

export async function POST(request) {
  try {
    verifyOrigin(request);
    const { user } = await requireUser();
    const config = await createProviderSettings(user.id).credentials();
    return success(await testProviderConnection(config, request.signal));
  } catch (error) {
    return failure(error);
  }
}
