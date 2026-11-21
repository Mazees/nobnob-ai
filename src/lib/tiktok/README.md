# Pengambilan detail postingan TikTok

Endpoint: POST /api/tiktok/import. Memerlukan sesi Supabase terverifikasi dan onboarding usaha selesai. Tidak menyimpan hasil ke database.

Body JSON:

```json
{
  "username": "masakanmbakanasingratdin",
  "urls": ["https://www.tiktok.com/@masakanmbakanasingratdin/video/7709482762062908692"]
}
```

Maksimal 3 URL penuh per request, dari username yang sama. Mendukung jalur /video/ID dan /photo/ID. Tautan pendek belum didukung. Query string dan fragmen dibuang; ID dideduplikasi. Username dalam input belum membuktikan kepemilikan postingan.

Respons: { data: { status, posts }, meta }. Detail berada pada data.posts[].video: ID, URL, jenis, author, tanggal upload ISO UTC, caption, hashtag, thumbnail, durasi bila tersedia dan statistik. Statistik berupa string angka; nilai yang tidak tersedia null.

Status ok berarti seluruh detail dalam request lengkap. Status partial berarti sebagian gagal atau tidak lengkap; periksa error per postingan serta meta.not_processed. HTTP 200 tidak selalu berarti seluruh detail berhasil. HTTP 401/403 untuk akses aplikasi, 413 untuk body di atas 8 KB, 422 untuk input tidak valid. Respons private, no-store.

HTTP helper hanya mengakses HTTPS TikTok, membatasi redirect dan ukuran HTML 5 MB, serta memakai timeout 10 detik per postingan. Pengambilan berurutan dengan jeda 1,8 detik; pemblokiran TikTok menghentikan batch tanpa retry. maxDuration endpoint 60 detik. Tidak membutuhkan browser, Playwright, API key TikTok atau service_role.

Endpoint ini tidak menemukan daftar postingan dari username. Tidak ada CLI scraping akun, ekspor Chrome, bookmarklet ataupun sinkronisasi otomatis seluruh akun. Pengambilan dari IP Vercel masih perlu diuji setelah deployment; keberhasilan lokal tidak menjamin akses dari hosting. Struktur HTML TikTok dapat berubah. URL thumbnail dapat kedaluwarsa.

Pengujian lokal:

```powershell
node --test tests/tiktok-api.test.mjs tests/tiktok-parser.test.mjs
npm run lint
npm run build
```
