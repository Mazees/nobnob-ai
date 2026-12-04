# S2-06 — Calendar (Tampilan Bulan, Agenda WIB, & Ubah Jadwal)

- **Acuan kartu Trello:** `S2-06 · Calendar` (`PIC: Cleo`, list `Sprint 02 - FS`)
- **Padanan draf rancangan:** `S2-C01` pada [`Rancangan_Teknis_dan_Sprint_NobNob.md`](../../Rancangan_Teknis_dan_Sprint_NobNob.md)
- **Branch kerja lokal:** `dev-cleo` (tersinkron dengan `origin/staging`)
- **Tanggal pembaruan:** 2026-11-23

## Ringkasan implementasi

- **Helper zona waktu WIB (`Asia/Jakarta`, UTC+7):**
  - Menangani batas hari & bulan WIB terhadap `timestamptz` UTC menggunakan interval setengah terbuka `[start_utc, end_exclusive_utc)`, format tanggal/jam WIB, validasi tanggal/jam, dan penyusun grid kalender 7 kolom (Senin–Minggu).
- **Route Handler `GET /api/calendar`:**
  - Menggunakan `requireUser()` dari `src/lib/auth/requireUser.js` (sesuai arsitektur login Google publik + onboarding di `staging`) dan helper respons `success`/`failure` dari `src/lib/api/errors.js` dengan header `Cache-Control: private, no-store`.
  - Menerapkan filter kepemilikan eksplisit `.eq("user_id", user.id)` di `createCalendarService` selain perlindungan RLS PostgreSQL.
  - Menerima query `?from=YYYY-MM-DD&to=YYYY-MM-DD` (maksimal 62 hari) atau `?month=YYYY-MM`, serta filter opsional `?statuses=scheduled,uploaded`.
  - Mengembalikan jadwal `scheduled` dan `uploaded` (yang memiliki `scheduled_at`) dalam format kontrak `S1-07`, mempertahankan `video_id` sebagai `string` serta nilai mentah `updated_at` dari database untuk optimistic locking `PATCH /api/posts/[id]`.
- **Halaman `/dashboard/calendar` (`WorkspaceShell` + `WorkspaceQueryProvider`):**
  - Berada di bawah `src/app/dashboard/layout.jsx` sehingga otomatis mewarisi guard sesi/onboarding, `WorkspaceQueryProvider`, `WorkspaceShell` (dengan props `user` & `business`), serta perlindungan `src/utils/supabase/session.js` dan `src/proxy.js`.
  - Menggunakan TanStack Query (`useQuery` dengan key `[...queryKeys.calendar, gridFromWib, gridToWib]`) sehingga mutasi dari Posts otomatis menyegarkan Calendar dan sebaliknya.
  - Mode tampilan **Bulan** (grid 7 kolom desktop + daftar jadwal tanggal terpilih untuk desktop/ponsel) dan **Agenda** kronologis WIB.
  - Filter status (`Semua`, `Terjadwal`, `Sudah Upload`), navigasi bulan sebelumnya/berikutnya, dan tombol **Hari ini (WIB)**.
  - Dialog detail Post (`CalendarPostDialog`) menampilkan konsep/script, caption, hashtags, durasi, tautan video TikTok, tautan langsung ke `/dashboard/posts/[id]` dan `/dashboard/posts/[id]/edit`, serta form **Ubah Jadwal (WIB)** menggunakan `useMutation` + `postsRequest` ke `PATCH /api/posts/[id]` dengan `updated_at`, memperbarui cache `queryKeys.post(post.id)` dan memanggil `invalidatePosts(queryClient, user.id)` agar Calendar dan Posts langsung sinkron. Isian form tetap dipertahankan bila penyimpanan gagal.

## File yang dibuat / diubah

- `src/utils/time/wib.js` — Helper konversi WIB (`Asia/Jakarta`), rentang UTC, dan grid kalender bulan.
- `src/utils/calendar/service.js` — Validasi query kalender, mapper DTO `posts`, dan `createCalendarService(supabase, userId)` dengan filter eksplisit `user_id`.
- `src/utils/calendar/calendarApi.js` — Helper fetch klien `GET /api/calendar` yang selaras dengan penanganan error `WorkspaceQueryProvider`.
- `src/app/api/calendar/route.js` — Route Handler `GET /api/calendar` berbasis `requireUser()`, `success()`, dan `failure()`.
- `src/app/dashboard/calendar/page.jsx` — Halaman `/dashboard/calendar` di dalam `<Suspense>` + `connection()` mewarisi `src/app/dashboard/layout.jsx`.
- `src/components/calendar/CalendarWorkspace.jsx` — Orkestrasi tampilan Bulan/Agenda dengan TanStack Query, navigasi bulan, filter status, dan umpan balik loading/sukses/error.
- `src/components/calendar/MiniCalendar.jsx` — Kalender mini 7 kolom di panel samping (penanda titik status, lencana tanggal terpilih, cincin hari ini WIB, panah bulan).
- `src/components/calendar/CalendarSidePanel.jsx` — Panel samping kanan (`lg:`): kalender mini, dua ubin ringkasan bulan (Terjadwal / Sudah Upload dari item bulan aktif), CTA `+ Buat Post` ke `/dashboard/posts` (dialog pembuatan Post berada di halaman Posts; rute `/dashboard/posts/new` tidak ada), dan agenda tanggal terpilih yang membuka `CalendarPostDialog`.
- `src/components/calendar/MonthGrid.jsx` — Grid kalender 7 kolom (arsiran diagonal untuk hari di luar bulan, pil jadwal dengan aksen kiri `border-l-[3px]` per status, tombol `+N lagi` memilih tanggal; Senin–Minggu); daftar tanggal terpilih kini ada di `CalendarSidePanel`.
- `src/components/calendar/AgendaList.jsx` — Tampilan agenda kronologis dikelompokkan per tanggal WIB.
- `src/components/calendar/CalendarPostDialog.jsx` — Modal detail Post, tautan ke `/dashboard/posts/[id]` & `/edit`, dan form ubah jadwal via `PATCH /api/posts/[id]` + `invalidatePosts`.
- `src/components/WorkspaceShell.jsx` — Menambahkan `href: "/dashboard/calendar"` pada item menu Calendar.
- `tests/calendar.test.mjs` — Pengujian unit untuk helper WIB, kompatibilitas `updatePostSchema`, grid bulan, validasi query, `video_id` string, `updated_at` mentah, dan scoping `user_id` serta error DB pada `createCalendarService` *(folder `/tests` diabaikan `.gitignore` `staging`, tetap dijalankan `npm test`)*.

## Dependensi & keterbatasan saat ini

- Konfigurasi Supabase lokal (`.env.local`) masih kosong sehingga pengujian login Google, pembacaan/mutasi `public.posts` langsung di Supabase, dan screenshot UI browser terautentikasi belum dapat dijalankan pada lingkungan ini.

## Hasil verifikasi

- `npm.cmd ci`: **lolos** (381 paket terpasang sesuai `package-lock.json` `origin/staging`, termasuk `@tanstack/react-query` dan `zod`).
- `node --test tests/calendar.test.mjs`: **5/5 test lolos** (batas tengah malam WIB ↔ UTC, kompatibilitas `buildWibIsoTimestamp` dengan `updatePostSchema`, grid bulan Senin–Minggu, validasi query `422`, `video_id` 64-bit string + `updated_at` mentah, dan scoping `.eq("user_id", userId)` serta pemetaan error DB `403`/`503` pada `createCalendarService`).
- `npm.cmd run lint`: **lolos** tanpa error atau warning.
- `npm.cmd run build`: **lolos** (`next build` Next.js `16.4.6` Turbopack dengan `cacheComponents: true`, `partialPrefetching: true`, & `reactCompiler: true`; rute `◐ /dashboard/calendar` dan `ƒ /api/calendar` terdaftar).
- **Polesan UI (2026-11-23):** layout 2 kolom desktop (utama + panel samping, bertumpuk di ponsel dengan target sentuh >= 44px), tanpa drag-and-drop dan tanpa fitur di luar scope S2-06.
- **Belum diuji:** alur login Google + onboarding aktif dengan `.env.local` terisi, pembacaan/mutasi `public.posts` nyata di Supabase, verifikasi visual desktop/ponsel browser terautentikasi (screenshot `.png`), serta uji E2E `PATCH /api/posts/[id]` live.
