import Link from "next/link";
import NobNobBrand from "./NobNobBrand";
export default function AuthProblem({ retryPath = "/login" }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-5 py-10">
      <section className="w-full max-w-md rounded-card border border-border bg-surface p-7">
        <NobNobBrand className="text-xl" />
        <h1 className="mt-5 text-xl font-semibold">Akun belum dapat dimuat</h1>
        <p role="alert" className="mt-3 text-sm leading-7 text-muted">
          Kami belum dapat memeriksa profil usaha Anda. Data tidak dihapus.
          Silakan coba lagi.
        </p>
        <a
          href={retryPath}
          className="mt-5 inline-block rounded-control bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
        >
          Coba lagi
        </a>
        <Link
          href="/"
          className="ml-4 inline-block py-3 text-sm text-primary underline"
        >
          Halaman utama
        </Link>
      </section>
    </main>
  );
}
