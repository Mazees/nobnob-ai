import { Suspense } from "react";
import { connection } from "next/server";
import AccountsWorkspace from "@/features/accounts/AccountsWorkspace";
export const metadata = { title: "Accounts | NobNob" };
async function Content({ searchParams }) {
  await connection();
  const params = await searchParams;
  return <AccountsWorkspace connectionResult={typeof params.connection === "string" ? params.connection : ""} />;
}
export default function AccountsPage({ searchParams }) {
  return <Suspense fallback={<p role="status" className="p-6 text-sm text-muted">Memuat Accounts…</p>}><Content searchParams={searchParams} /></Suspense>;
}
