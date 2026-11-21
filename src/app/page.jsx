import Link from "next/link";
export const metadata = {
  title: "NobNob — Kelola konten usahamu",
  description:
    "Rencanakan, susun, dan kelola konten TikTok usaha Anda dalam satu tempat.",
};
const features = [
  {
    number: "01",
    title: "Susun konten dengan rapi",
    text: "Simpan konsep, script, caption, durasi, dan hashtag. Kembangkan ide menjadi Post yang siap dikerjakan.",
  },
  {
    number: "02",
    title: "Atur rencana unggah",
    text: "Tentukan tanggal dan jam, kelola Draft dan Terjadwal, lalu tandai konten setelah diunggah manual ke TikTok.",
  },
  {
    number: "03",
    title: "Satu akun, satu usaha",
    text: "Profil dan konten usahamu terpisah dari pengguna lain. Masuk dengan Google dan lengkapi profil untuk mulai.",
  },
];
export default function Home() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <nav
          aria-label="Navigasi publik"
          className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8"
        >
          <Link href="/" className="font-primary text-2xl font-bold">
            Nob<span className="text-primary">Nob</span>
          </Link>
          <Link
            href="/login"
            className="rounded-control border border-border px-4 py-3 text-sm font-semibold hover:bg-accent"
          >
            Masuk / Daftar
          </Link>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        <section className="grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="text-sm font-semibold text-primary">
              Ruang konten untuk usaha kecil
            </p>
            <h1 className="mt-5 max-w-3xl font-primary text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Konten lebih tertata.
              <br />
              Usahamu tetap jadi cerita utama.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-muted">
              Dari konsep sampai selesai diunggah, kelola rencana konten TikTok
              usahamu bersama NobNob. Mulai dari satu ide, simpan sebagai Draft,
              lalu tentukan jadwalnya.
            </p>
            <Link
              href="/login"
              className="mt-8 inline-block rounded-control bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              Mulai dengan Google
            </Link>
            <p className="mt-3 text-xs text-muted">
              Tanpa password NobNob. Tanpa persetujuan admin.
            </p>
          </div>
          <aside
            aria-label="Alur pengelolaan konten"
            className="rounded-[24px] border border-sidebar-border bg-sidebar p-7 sm:p-9"
          >
            <p className="font-primary text-2xl font-semibold text-sidebar-active-foreground">
              Dari ide ke unggahan
            </p>
            <ol className="mt-6 space-y-4">
              {[
                "Tulis konsep dan script",
                "Siapkan caption dan hashtag",
                "Tentukan jadwal unggah",
                "Upload di TikTok, lalu tautkan",
              ].map((step, index) => (
                <li
                  key={step}
                  className="flex items-center gap-4 rounded-card bg-surface p-4 text-sm"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent font-semibold text-primary">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </aside>
        </section>
        <section
          aria-labelledby="features-title"
          className="border-t border-border py-12"
        >
          <h2
            id="features-title"
            className="font-primary text-2xl font-semibold"
          >
            Mulai dari kebutuhan sehari-hari
          </h2>
          <div className="mt-7 grid gap-5 md:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.number}
                className="rounded-card border border-border bg-surface p-6"
              >
                <p className="text-sm font-semibold text-primary">
                  {feature.number}
                </p>
                <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted">
                  {feature.text}
                </p>
              </article>
            ))}
          </div>
        </section>
        <section
          aria-labelledby="start-title"
          className="grid gap-6 border-t border-border py-12 md:grid-cols-2"
        >
          <div>
            <h2
              id="start-title"
              className="font-primary text-2xl font-semibold"
            >
              Buat ruang untuk usahamu
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted">
              Masuk atau daftar melalui Google, isi nama dan deskripsi usaha,
              lalu buat Post pertama. Setiap akun memiliki satu profil usaha
              pribadi.
            </p>
          </div>
          <div className="rounded-card bg-lavender-soft p-6">
            <h3 className="font-semibold">Sedang dikembangkan</h3>
            <p className="mt-3 text-sm leading-7 text-muted">
              Integrasi akun TikTok resmi, Analytics, Calendar, AI Studio, dan
              prediksi performa belum tersedia. Jadwal saat ini dikelola melalui
              Posts; unggah tetap dilakukan manual. NobNob tidak menjanjikan
              jumlah views atau peningkatan penjualan.
            </p>
          </div>
        </section>
      </main>
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-sm sm:px-8">
          <p className="text-muted">NobNob · Dikelola Tim NobNob</p>
          <nav
            aria-label="Informasi legal"
            className="flex flex-wrap gap-x-6 gap-y-2"
          >
            <Link
              href="/terms"
              className="py-2 text-primary underline underline-offset-4"
            >
              Syarat &amp; Ketentuan
            </Link>
            <Link
              href="/privacy"
              className="py-2 text-primary underline underline-offset-4"
            >
              Kebijakan Privasi
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
