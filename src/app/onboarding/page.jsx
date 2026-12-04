import { Suspense } from "react";
import { redirect, unstable_rethrow } from "next/navigation";
import { requireUser } from "@/lib/auth/requireUser";
import AuthProblem from "@/components/AuthProblem";
import OnboardingForm from "@/features/auth/OnboardingForm";
// Auth-dependent redirects do not promise instant navigation.
export const instant = false;
export const metadata = { title: "Profil Usaha | NobNob" };
async function OnboardingContent() {
  let context;
  try {
    context = await requireUser({ onboarding: false });
  } catch (error) {
    unstable_rethrow(error);
    if (error.status === 401) redirect("/login");
    return <AuthProblem retryPath="/onboarding" />;
  }
  if (context.onboardingCompleted) redirect("/dashboard");
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-5 py-10">
      <OnboardingForm email={context.user.email} />
    </main>
  );
}
export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <main className="p-8" role="status">
          Memuat profil…
        </main>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
