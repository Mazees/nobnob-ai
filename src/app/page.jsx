import Image from "next/image";
import Link from "next/link";
import NobNobBrand from "@/components/NobNobBrand";
import LandingMobileNavigation from "./LandingMobileNavigation";
import styles from "./landing.module.css";

export const metadata = {
  title: "NobNob — Ruang kerja konten media sosial",
  description: "Temukan ide, rencanakan unggahan, dan pelajari performa konten TikTok bersama NobNob.",
};

const previews = [
  {
    id: "fitur",
    name: "AI Studio",
    title: "Dari ide mentah jadi naskah",
    text: "Cari sudut cerita, tulis pembuka video, dan rapikan caption. Simpan ide yang siap dikerjakan sebagai draf.",
    image: "ai-studio", width: 2608, height: 1104,
    alt: "Percakapan AI Studio yang menyusun ide video di balik layar",
    color: "bg-accent",
  },
  {
    id: "posts",
    name: "Posts",
    title: "Semua draf mudah ditemukan",
    text: "Kumpulkan konsep, naskah, dan caption di satu tempat. Lihat mana yang masih dikerjakan dan mana yang sudah siap unggah.",
    image: "posts", width: 2296, height: 1012,
    alt: "Daftar Posts dengan draf dan rencana unggah konten",
    color: "bg-lavender-soft",
  },
  {
    id: "calendar",
    name: "Calendar",
    title: "Lihat rencana konten sebulan",
    text: "Tentukan kapan setiap konten akan tayang dan lihat hari yang masih kosong. Buka kembali draf dari jadwalnya.",
    image: "calendar", width: 2296, height: 1388,
    alt: "Kalender NobNob yang memperlihatkan jadwal konten dalam satu bulan",
    color: "bg-coral-soft",
  },
  {
    id: "performa",
    name: "Dashboard",
    title: "Pantau aktivitas dan performa konten",
    text: "Lihat draf, jadwal, dan unggahan dari Dashboard. Buka Analytics untuk meninjau tayangan dan interaksi video TikTok yang sudah ditautkan.",
    image: "dashboard", width: 2296, height: 1112,
    alt: "Dashboard NobNob dengan ringkasan draf, konten terjadwal, dan agenda",
    color: "bg-accent",
  },
];

const navigation = [
  { id: "beranda", label: "Beranda" },
  ...previews.map(({ id, name }) => ({ id, label: name })),
  { id: "cara-kerja", label: "Cara Kerja" },
  { id: "mulai", label: "Mulai" },
];

const steps = [
  { title: "Kenalkan akunmu", text: "Isi nama dan preferensi konten supaya ide yang kamu susun sesuai dengan gaya akunmu." },
  { title: "Siapkan unggahan", text: "Simpan naskah dan caption sebagai draf, lalu tentukan jadwal tayangnya." },
  { title: "Tinjau hasilnya", text: "Setelah video tayang di TikTok, tautkan videonya ke Post untuk melihat tayangan dan interaksi." },
];

function Arrow() {
  return <span aria-hidden="true">↗</span>;
}

function Preview({ image, width, height, alt }) {
  const src = "/landing/" + image + ".webp";

  return (
    <a
      href={src}
      target="_blank"
      rel="noopener"
      aria-label={alt + " · Buka gambar ukuran penuh di tab baru"}
      className="block cursor-zoom-in focus-visible:outline-offset-[-3px]"
    >
      <Image src={src} width={width} height={height} unoptimized alt={alt} className="block h-auto w-full" />
    </a>
  );
}

export default function Home() {
  return (
    <div id="beranda" className="min-h-dvh bg-[#fffdfc] text-foreground">
      <header className="sticky top-0 z-30 border-b border-[#eadde7] bg-[#fffdfc]">
        <nav aria-label="Navigasi landing page" className="mx-auto grid max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-x-2 px-4 py-2 sm:px-9 lg:gap-x-4 lg:py-4">
          <LandingMobileNavigation links={navigation} />
          <a href="#beranda" className="col-start-2 row-start-1 flex h-11 items-center justify-self-start lg:col-start-1">
            <NobNobBrand className="text-[26px] [&_img]:size-7 [&_img]:-translate-y-0.5" />
          </a>
          <ul className="col-start-2 row-start-1 hidden flex-wrap justify-center gap-x-3 lg:flex">
            {navigation.map(({ id, label }) => (
              <li key={id}>
                <a href={`#${id}`} className="block rounded-full px-2 py-2 text-[13px] font-medium whitespace-nowrap text-muted transition-colors hover:bg-accent hover:text-primary sm:text-sm">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <Link href="/login" className="col-start-3 row-start-1 justify-self-end rounded-full border border-sidebar-border px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-accent sm:px-5">
            Masuk
          </Link>
        </nav>
      </header>

      <main>
        <section className="overflow-hidden bg-[linear-gradient(125deg,#fffaf7_18%,#fbf0f8_70%,#f2e9fa_100%)]">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pt-12 pb-12 sm:px-9 sm:pt-16 sm:pb-16 lg:grid-cols-[0.88fr_1.12fr] lg:gap-12 lg:py-20">
            <div className={styles.heroCopy}>
              <p className="text-sm font-semibold text-primary">Ruang kerja konten media sosial</p>
              <h1 className="mt-4 max-w-[12ch] font-primary text-[clamp(2.65rem,6.4vw,5.35rem)] leading-[0.98] font-bold tracking-[-0.06em]">
                Ide jalan terus. <span className="text-primary">Konten lebih terarah.</span>
              </h1>
              <p className="mt-6 max-w-[46ch] text-sm leading-7 text-muted sm:text-base sm:leading-8">
                Susun ide, atur jadwal unggah, dan lihat konten TikTok mana yang menarik perhatian audiens. Semua rencana tersimpan di NobNob.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 sm:mt-9">
                <Link href="/login" className="inline-flex min-h-12 items-center gap-3 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover">
                  Daftar dengan Google <Arrow />
                </Link>
                <a href="#cara-kerja" className="inline-flex min-h-12 items-center gap-2 px-1 text-sm font-semibold text-primary underline-offset-4 hover:underline">
                  Lihat cara kerjanya <span aria-hidden="true">↓</span>
                </a>
              </div>
            </div>

            <div className={styles.heroVisual}>
              <div className="aspect-video overflow-hidden rounded-[26px] bg-sidebar sm:rounded-[34px]">
                <Image
                  src="/landing/creator-recording.webp"
                  width={1440}
                  height={810}
                  sizes="(max-width: 1023px) 92vw, 640px"
                  preload
                  alt="Dua kreator merekam video dengan ponsel di tripod"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {previews.map(({ id, name, title, text, color, ...preview }, index) => (
          <section key={id} id={id} aria-labelledby={`${id}-title`} className="border-b border-border">
            <div className={styles.reveal + " mx-auto grid max-w-7xl items-center gap-6 px-5 py-12 sm:px-9 sm:py-16 lg:gap-12 " + (index % 2 === 1 ? "lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]")}>
              <div className={index % 2 === 1 ? "lg:order-last" : undefined}>
                <p className="text-xs font-semibold text-primary">{name}</p>
                <h2 id={`${id}-title`} className="mt-2 max-w-[22ch] font-primary text-3xl leading-tight font-bold tracking-tight sm:text-4xl">{title}</h2>
                <p className="mt-3 max-w-lg text-sm leading-7 text-muted">{text}</p>
              </div>
              <div className={color + " min-w-0 rounded-[25px] border border-black/5 p-3 sm:p-5"}>
                <div className="overflow-hidden rounded-[13px] border border-white bg-surface shadow-[0_10px_32px_-20px_#42234080]">
                  <Preview {...preview} />
                </div>
              </div>
            </div>
          </section>
        ))}

        <section id="cara-kerja" aria-labelledby="cara-kerja-title" className="mx-auto max-w-7xl px-5 py-12 sm:px-9 sm:py-16">
          <h2 id="cara-kerja-title" className="font-primary text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
            Cara memulai di NobNob
          </h2>
          <ol className="mt-6 grid gap-x-8 gap-y-4 md:grid-cols-3">
            {steps.map(({ title, text }, index) => (
              <li key={title} className="flex gap-3 border-t border-border pt-4">
                <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-primary">{index + 1}</span>
                <div>
                  <h3 className="font-primary text-xl font-bold">{title}</h3>
                  <p className="mt-2 text-sm leading-7 text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="mulai" aria-labelledby="mulai-title" className="mx-auto max-w-7xl px-5 pb-14 sm:px-9 sm:pb-20">
          <div className={styles.reveal + " grid overflow-hidden rounded-[26px] bg-[#36162f] text-white md:grid-cols-[1.35fr_0.65fr] sm:rounded-[32px]"}>
            <div className="p-7 sm:p-10 lg:p-14">
              <h2 id="mulai-title" className="max-w-[20ch] font-primary text-3xl leading-tight font-bold tracking-tight sm:text-5xl">
                Apa yang mau kamu unggah berikutnya?
              </h2>
              <p className="mt-4 max-w-[43ch] text-sm leading-7 text-[#edddeb]">
                Bawa satu ide. Buat draf pertamamu dan mulai susun rencana konten minggu ini.
              </p>
              <Link href="/login" className="mt-6 inline-flex min-h-12 items-center gap-3 rounded-full bg-white px-6 py-3 text-sm font-semibold text-primary transition-colors hover:bg-sidebar">
                Daftar dengan Google <Arrow />
              </Link>
            </div>
            <div className="relative aspect-[2/1] md:aspect-auto">
              <Image
                src="/landing/creator-editing.webp"
                fill
                sizes="(max-width: 767px) 92vw, 410px"
                alt="Kreator mengedit video dengan laptop"
                className="object-cover object-center"
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-6 text-sm sm:px-9">
          <Link href="/"><NobNobBrand className="text-xl" /></Link>
          <nav aria-label="Informasi legal" className="flex flex-wrap gap-x-5 gap-y-1 text-muted">
            <Link href="/terms" className="py-2 hover:text-primary">Syarat &amp; Ketentuan</Link>
            <Link href="/privacy" className="py-2 hover:text-primary">Kebijakan Privasi</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
