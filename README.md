# NobNob

Aplikasi web untuk membantu UMKM mengelola konten TikTok, mulai dari menyusun ide sampai menjadwalkan dan memantau performa konten.

## Prasyarat

- Git
- Node.js `>=20.9.0` dan npm
- `cloudflared` di PATH untuk Cloudflare Tunnel
- Akses ke repo GitHub dan konfigurasi Supabase pengembangan dari Mada

## Setup lokal

1. Clone repo dan masuk ke folder proyek.

   ```bash
   git clone https://github.com/Mazees/nobnob-ai.git
   cd nobnob-ai
   npm ci
   ```

2. Salin `.env.example` ke `.env.local` di root proyek.

   ```powershell
   Copy-Item .env.example .env.local
   ```

   Di macOS atau Linux, gunakan `cp .env.example .env.local`.

3. Isi `.env.local` dengan URL proyek dan publishable key Supabase pengembangan.

   ```env
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
   AI_PREDICTION_BASE_URL=http://127.0.0.1:8000
   AI_PREDICTION_API_KEY=<key-yang-sama-dengan-server-model>
   ```

   Simpan `.env.local` secara lokal. Gunakan `.env.example` untuk mencatat nama variabel yang dibutuhkan tim.

4. Jalankan server pengembangan.

   ```bash
   npm run dev
   ```

   Next.js dan Cloudflare Tunnel berjalan dalam satu terminal. Buka [localhost:3000](http://localhost:3000) atau URL HTTPS yang muncul pada log [tunnel]. URL tunnel bersifat sementara dan bisa berubah setiap kali dimulai. Tekan Ctrl+C untuk menghentikan keduanya.

   Gunakan `npm run dev:web` jika hanya perlu menjalankan Next.js. Gunakan `npm run dev:local` untuk menjalankan Next.js tanpa tunnel.

## Layanan prediksi lokal

Model FastAPI berada di repo terpisah `nobnob-prediction-api`. Jalankan layanan tersebut dari terminalnya sendiri sesuai README repo model. Saat berjalan di port 8000, gunakan `AI_PREDICTION_BASE_URL=http://127.0.0.1:8000` pada `.env.local` NobNob. Untuk deployment, isi `AI_PREDICTION_BASE_URL` dengan URL HTTPS layanan model dan `AI_PREDICTION_API_KEY` dengan key yang sama di kedua project Vercel. Isi key hanya di environment server.

## Branch tim

Sebelum mulai mengerjakan tugas, pindah ke branch masing-masing (`dev-mada`, `dev-cleo`, atau `dev-novan`) dan ambil perubahan terbaru dengan `git pull origin staging`. Buka PR ke `staging` setelah tugas selesai dan diuji.

## Auth publik dan onboarding

NobNob memakai satu akun Google untuk satu usaha. Website utama ada di /, login/daftar di /login, dan profil usaha awal di /onboarding. Pengguna baru tidak memerlukan whitelist atau seed admin. Pengguna Auth lama yang belum memiliki profil aplikasi dibuatkan profil idempoten saat sesi diperiksa.

Gunakan skema publik dari sql/20261120000100_nobnob_public_access_migration.sql; jangan menjalankan ulang SQL legacy atau posts_member_mutations setelahnya. Mada mengelola penerapan SQL dan konfigurasi Supabase. Pastikan provider Google aktif, pendaftaran diizinkan, Before User Created Hook whitelist dinonaktifkan, serta redirect callback Google/Supabase diizinkan untuk origin lokal atau deployment yang dipakai. Tidak menggunakan service_role.

GET /api/me mengembalikan identitas sendiri dan onboardingCompleted. POST /api/onboarding menerima nama wajib (maksimal 160 karakter) serta deskripsi dan preferensi konten opsional (masing-masing maksimal 5000 karakter). Pengulangan tidak membuat atau menimpa usaha. API fitur memerlukan onboarding; tanpa sesi 401 dan belum onboarding 409 ONBOARDING_REQUIRED.

## CRUD Posts

Halaman /dashboard/posts memakai sesi pengguna dan RLS pemilik. Service menambahkan filter UUID pemilik ke query dan tidak menerima user_id dari body. Cache UI memakai identitas pengguna; logout dan pergantian akun membersihkan data tampilan, termasuk pemberitahuan ke tab lain.

Tahap ini memvalidasi format link TikTok penuh. Kepemilikan video melalui API resmi, Analytics, Calendar dan prediksi baru belum aktif. AI Studio sudah menyimpan sesi/pesan dan judul setelah migrasi penyimpanan diterapkan; jawaban LLM belum aktif. Jadwal saat ini dikelola melalui Posts; unggah tetap manual.

## Pemeriksaan sebelum PR

```bash
npm run lint
npm run test
npm run build
npm run test:browser
```

`npm run test` menguji validasi, service Posts, dan policy RLS pada PostgreSQL lokal dalam memori (PGlite). `npm run test:browser` menjalankan aplikasi asli pada port 3101 serta fixture Auth/PostgREST lokal pada port 54329. Kedua pengujian tidak mengakses atau mengubah Supabase tim dan tidak memakai konfigurasi rahasia dari `.env.local`. Pastikan kedua port kosong. Browser test menggunakan Google Chrome; jika belum terpasang, pasang Chrome atau sesuaikan `channel` pada `playwright.config.mjs` dengan browser Playwright yang tersedia.

Pengujian browser memakai skema publik serta beberapa identitas fixture. Callback PKCE diuji dengan provider lokal, bukan login Google sungguhan. Tidak ada bypass auth fixture dalam kode produksi. Untuk memverifikasi Google asli, buka /login setelah konfigurasi Supabase siap, lalu cek onboarding, CRUD dan logout menggunakan dua akun yang berbeda. Tes legacy database tetap memverifikasi riwayat migrasi lama.

## Integrasi token TikTok (S1-10)

Panduan penerapan migrasi oleh Mada dan penggunaan fungsi backend oleh Novan tersedia pada [dokumentasi Vault TikTok](docs/features/s1-10-tiktok-vault.md). Dokumen memuat parameter, contoh hasil, setup role/database server, checklist staging, serta koreksi error izin fungsi internal Vault. Migrasi saja belum mengaktifkan OAuth atau endpoint Accounts.

## Accounts TikTok

Panduan setup sandbox, callback HTTPS, enkripsi token di backend dan kontrak histori tersedia di [Accounts TikTok sebagai sumber histori](docs/features/accounts-tiktok-history.md). Terapkan migrasi tambahan setelah S1-10 dan lengkapi ENV TikTok pada .env.example. Data video tidak dipersist. Saat konfigurasi belum tersedia, koneksi menampilkan pesan layanan belum tersedia; tidak memakai data simulasi sebagai data akun. Penautan/impor Post belum menjadi bagian tahap ini.

## AI Studio

Pengguna mengisi endpoint, model, dan API key sendiri di **Settings → AI Studio**. Lengkapi migrasi dan kunci enkripsi server sesuai panduan sebelum mengaktifkan fitur ini. Posts dan jadwal dapat digunakan setelah profil usaha dibuat.

Lihat [panduan aktivasi AI Studio](docs/features/ai-studio-agents.md) untuk konfigurasi model, role backend, persetujuan perubahan Post, dan Google Trends RSS.
