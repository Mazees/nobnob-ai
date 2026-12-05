import { Suspense } from "react";
import { AccountsSkeleton } from "@/components/PageSkeletons";
import { connection } from "next/server";
import AccountsWorkspace from "@/features/accounts/AccountsWorkspace";
export const metadata = { title: "Accounts | NobNob" };
async function Content({ searchParams }) {
  await connection();
  const params = await searchParams;
  return <AccountsWorkspace connectionResult={typeof params.connection === "string" ? params.connection : ""} />;
}
export default function AccountsPage({ searchParams }) {
  return <Suspense fallback={<AccountsSkeleton />}><Content searchParams={searchParams} /></Suspense>;
}
