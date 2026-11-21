import Link from "next/link";

export default function LegalPage({ title, description, current, sections }) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 sm:px-8">
          <Link
            href="/"
            aria-label="NobNob — halaman utama"
            className="py-2 font-primary text-2xl font-bold tracking-tight"
          >
            Nob<span className="text-primary">Nob</span>
          </Link>
          <nav
            aria-label="Halaman legal"
            className="flex flex-wrap gap-x-5 text-sm"
          >
            <Link
              href="/terms"
              aria-current={current === "terms" ? "page" : undefined}
              className="py-3 underline-offset-4 hover:underline aria-[current=page]:font-semibold aria-[current=page]:text-primary"
            >
              Syarat & Ketentuan
            </Link>
            <Link
              href="/privacy"
              aria-current={current === "privacy" ? "page" : undefined}
              className="py-3 underline-offset-4 hover:underline aria-[current=page]:font-semibold aria-[current=page]:text-primary"
            >
              Kebijakan Privasi
            </Link>
          </nav>
        </div>
      </header>
      <main
        id="main-content"
        className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12"
      >
        <p className="text-sm font-medium text-primary">
          Informasi layanan NobNob
        </p>
        <h1 className="mt-3 font-primary text-3xl font-semibold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
          {description}
        </p>
        <p className="mt-4 text-sm text-muted">
          Terakhir diperbarui:{" "}
          <time dateTime="2026-11-21">21 November 2026</time>
        </p>
        <aside
          aria-label="Informasi kontak belum lengkap"
          className="mt-6 rounded-card border border-warning/25 bg-warning-soft px-5 py-4 text-sm leading-6 text-warning"
        >
          <strong>Kontak pengelola belum dilengkapi.</strong> Halaman ini
          disiapkan oleh Tim NobNob. Email kontak harus diisi sebelum halaman
          dipublikasikan untuk pengajuan TikTok atau digunakan sebagai kebijakan
          final.
        </aside>
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav
            aria-label="Daftar isi"
            className="rounded-card border border-border bg-surface p-5 lg:sticky lg:top-6"
          >
            <p className="text-sm font-semibold">Di halaman ini</p>
            <ol className="mt-3 space-y-1 text-sm text-muted">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a
                    href={"#" + section.id}
                    className="block py-2 leading-6 underline-offset-4 hover:text-primary hover:underline"
                  >
                    {index + 1}. {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <article
            aria-label={title}
            className="min-w-0 rounded-card border border-border bg-surface p-5 sm:p-8"
          >
            <div className="space-y-9">
              {sections.map((section, index) => (
                <section
                  id={section.id}
                  key={section.id}
                  aria-labelledby={section.id + "-title"}
                  className="scroll-mt-6"
                >
                  <h2
                    id={section.id + "-title"}
                    className="text-lg font-semibold leading-7"
                  >
                    {index + 1}. {section.title}
                  </h2>
                  <div className="mt-3 space-y-3 text-sm leading-7 text-muted [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
                    {section.content}
                  </div>
                </section>
              ))}
            </div>
          </article>
        </div>
      </main>
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-sm text-muted sm:px-8">
          <p>Dikelola oleh Tim NobNob.</p>
          <Link
            href="/login"
            className="py-2 text-primary underline underline-offset-4"
          >
            Kembali ke halaman masuk
          </Link>
        </div>
      </footer>
    </div>
  );
}
