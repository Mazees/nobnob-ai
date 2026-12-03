import { requireUser } from "@/lib/auth/requireUser";
import { failure, readJson, success, verifyOrigin } from "@/lib/api/errors";
import { createProviderSettings } from "@/features/settings/providerSettings";

export async function GET() {
  try {
    const { user } = await requireUser();
    return success(await createProviderSettings(user.id).get());
  } catch (error) {
    return failure(error);
  }
}

export async function PUT(request) {
  try {
    verifyOrigin(request);
    const { user } = await requireUser();
    const body = await readJson(request);
    return success(await createProviderSettings(user.id).save(body));
  } catch (error) {
    return failure(error);
  }
}
