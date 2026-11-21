import { Suspense } from "react";
import { redirect, unstable_rethrow } from "next/navigation";
import { requireUser } from "@/lib/auth/requireUser";
import { WorkspaceQueryProvider } from "@/components/WorkspaceQueryProvider";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import AuthProblem from "@/components/AuthProblem";
// Entry depends on the current session and may redirect to onboarding.
export const instant = false;
async function WorkspaceContent({ children }) {
  let context;
  try {
    context = await requireUser();
  } catch (error) {
    unstable_rethrow(error);
    if (error.status === 401) redirect("/login");
    if (error.code === "ONBOARDING_REQUIRED") redirect("/onboarding");
    return <AuthProblem retryPath="/dashboard" />;
  }
  return (
    <WorkspaceQueryProvider
      key={context.user.id}
      user={context.user}
      business={context.business}
    >
      <WorkspaceShell user={context.user} business={context.business}>
        {children}
      </WorkspaceShell>
    </WorkspaceQueryProvider>
  );
}
export default function WorkspaceLayout({ children }) {
  return (
    <Suspense
      fallback={
        <main className="p-6 text-sm text-muted" role="status">
          Memuat ruang kerja…
        </main>
      }
    >
      <WorkspaceContent>{children}</WorkspaceContent>
    </Suspense>
  );
}
