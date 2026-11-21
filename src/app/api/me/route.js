import { connection } from "next/server";
import { requireUser } from "@/lib/auth/requireUser";
import { success, failure } from "@/lib/api/errors";
export async function GET() {
  await connection();
  try {
    const { user, onboardingCompleted } = await requireUser({
      onboarding: false,
    });
    return success({ user, onboardingCompleted });
  } catch (error) {
    return failure(error);
  }
}
