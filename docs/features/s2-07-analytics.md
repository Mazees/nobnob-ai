# S2-07 — Analytics (Modul Agregasi Bersama, Service WIB, & `GET /api/analytics`)

- **Acuan kartu Trello:** `S2-07 · Analytics` & `S1-07 · Kontrak Calendar dan Analytics` (`PIC: Cleo`)
- **Padanan draf rancangan:** `S2-C02`, `S2-C03`, `S2-C04`, `S2-C05` pada [`Rancangan_Teknis_dan_Sprint_NobNob.md`](../../Rancangan_Teknis_dan_Sprint_NobNob.md)
- **Kontrak pendamping:** [`docs/features/s1-07-kontrak-calendar-dan-analytics.md`](s1-07-kontrak-calendar-dan-analytics.md)
- **Fixture simulasi:** [`docs/features/fixtures/s1-07-calendar-analytics.fixture.json`](fixtures/s1-07-calendar-analytics.fixture.json)
- **Tanggal pembaruan:** 2026-11-23

---

## 1. Ringkasan Arsitektur & File

Implementasi backend dan modul agregasi murni untuk **S2-07 Analytics** (Wave 1) menyediakan:

1. **`src/utils/analytics/aggregation.js`** — Modul agregasi murni (zero side effects) yang dapat diimpor langsung oleh halaman/service **Analytics (`Cleo`, `S2-07`)** maupun **Dashboard (`Mada`, `S2-05`)** agar menghasilkan angka total, seri harian WIB, peringkat video tertaut, dan status cakupan yang identik pada rentang tanggal yang sama.
2. **`src/utils/analytics/service.js`** — Parser query WIB (`parseAnalyticsQuery`), builder data simulasi deterministik (`buildSimulationAnalyticsItems`), dan service terisolasi pemilik (`createAnalyticsService(supabase, userId, { fetchLiveMetrics })`) dengan filter eksplisit `.eq("user_id", userId)` di samping RLS PostgreSQL.
3. **`src/app/api/analytics/route.js`** — Route Handler `GET /api/analytics` menggunakan `await connection()`, `requireUser()`, `success()`, dan `failure()` dengan header `Cache-Control: private, no-store`.
4. **`src/utils/analytics/analyticsApi.js`** — Helper fetch klien `analyticsRequest(params, { signal })` yang kompatibel dengan `WorkspaceQueryProvider` dan `queryKeys.analytics` (`[userId, "analytics"]`).
5. **`tests/analytics.test.mjs`** — Suite pengujian `node:test` untuk konversi angka/null, batas tengah malam WIB, agregasi `totals` + `dailySeries` + `topPosts` + `coverage`, deduplikasi `videoId`, scoping `user_id`, validasi query `422`, dan pemisahan `source=live` vs `source=simulation`.

---

## 2. Kontrak Fungsi Agregasi Bersama (`src/utils/analytics/aggregation.js`)

Dirancang untuk diimpor langsung oleh **Dashboard (`S2-05` Mada)** maupun **Analytics UI (`S2-07` Cleo)**:

```js
import {
  CORE_METRIC_KEYS,
  extractTikTokVideoId,
  toSafeMetricNumber,
  resolveVideoMetricsStatus,
  normalizeLinkedVideoRecord,
  deduplicateAnalyticsItems,
  filterAnalyticsItemsByUploadDate,
  resolveAnalyticsPeriodRange,
  buildContinuousDailySeries,
  sortTopAnalyticsPosts,
  aggregateLinkedVideoStats,
} from "@/utils/analytics/aggregation";
```

### Tanda Tangan Fungsi Utama

- **`toSafeMetricNumber(val)`**
  - Menerima `number | string | null | undefined`.
  - Mengembalikan integer aman `>= 0` (mendukung angka string dari `src/lib/tiktok/parser.mjs` seperti `"12400"` atau `"0"`).
  - Mempertahankan `0` dan `"0"` sebagai angka sah `0` (`0 !== null` sesuai `S1-07`).
  - Mengembalikan `null` untuk `null`, `undefined`, string kosong, boolean, angka negatif, pecahan, `NaN`, atau integer di luar `Number.MAX_SAFE_INTEGER`.

- **`normalizeLinkedVideoRecord(post, liveVideoMetrics = null)`**
  - Menggabungkan baris `public.posts` (berstatus `uploaded` dan memiliki `video_url`) dengan payload metrik TikTok opsional menjadi bentuk terstandar:
    ```json
    {
      "postId": "22222222-2222-4222-8222-222222222222",
      "title": "Review Menu Baru Kopi Susu",
      "status": "uploaded",
      "statusLabel": "Sudah Upload",
      "href": "/dashboard/posts/22222222-2222-4222-8222-222222222222",
      "videoId": "7438291045678901234",
      "videoUrl": "https://www.tiktok.com/@kedainobnob/video/7438291045678901234",
      "uploadedAt": "2026-11-18T19:00:00+07:00",
      "uploadDateWib": "2026-11-18",
      "uploadDateLabelId": "Rabu, 18 Nov 2026",
      "metrics": {
        "views": 12400,
        "likes": 850,
        "comments": 42,
        "shares": 19,
        "durationSeconds": 60
      },
      "metricsStatus": "available"
    }
    ```
  - `videoId` selalu bertipe `string` (ID 64-bit TikTok).
  - `metricsStatus` bernilai `"available"` (4 metrik inti tersedia), `"partial"` (1–3 metrik inti tersedia), atau `"unavailable"` (keempat metrik inti `null`).

- **`filterAnalyticsItemsByUploadDate(items, { from, to })`**
  - Menyaring item secara ketat berdasarkan **tanggal unggah WIB** (`uploadDateWib` berada di dalam `[from, to]` inklusif).

- **`aggregateLinkedVideoStats(items, { period, from, to, now })`**
  - Melakukan deduplikasi `videoId`, memfilter berdasarkan tanggal unggah WIB `[from, to]`, dan mengembalikan:
    - `period`: `{ period, from, to, fromWib, toWib, daysCount, timezone: "Asia/Jakarta" }`
    - `totals`: `{ linkedPostsCount, postsWithMetricsCount, views, likes, comments, shares }`
      - **Semantik `null` vs `0`:** Untuk setiap metrik (`views`, `likes`, `comments`, `shares`), bila minimal 1 Post tertaut pada periode memiliki angka valid (`>= 0`), nilainya adalah hasil penjumlahan integer (termasuk `0` jika angkanya memang `0`). Bila 0 Post pada periode memiliki angka untuk metrik tersebut (`linkedPostsCount === 0` atau seluruhnya `null`), nilainya adalah `null` (bukan `0` palsu).
    - `dailySeries`: array berurutan per hari kalender WIB dari `from` s.d. `to` (`{ dateWib, labelId, shortLabelId, views, likes, comments, shares, uploadsCount, postsWithMetricsCount, hasMetrics }`).
    - `topPosts`: daftar Post tertaut pada periode yang telah diurutkan berdasarkan `views` menurun (tie-breaker: `likes`, `comments`, `shares`, `uploadedAt` terbaru, `videoId` menaik; angka `0` selalu di atas `null`), lengkap dengan `rank`, `status`, `statusLabel`, dan `href: "/dashboard/posts/[id]"`.
    - `coverage`:
      - `status`: `"complete" | "partial" | "unavailable" | "empty"`
      - `totalLinkedPostsCount`, `linkedPostsCount`, `postsWithMetricsCount`, `completePostsCount`, `partialPostsCount`, `unavailablePostsCount`, `excludedOutsidePeriodCount`, `unresolvedDateCount`, `isComplete`, `labelId`, dan `metrics` (rincian `value`, `status`, `availableCount`, `missingCount` per metrik).
    - `coverageStatus`: alias string langsung dari `coverage.status`.
    - `items`: daftar item ternormalisasi yang lolos filter periode.

---

## 3. Kontrak Endpoint `GET /api/analytics`

### Parameter Query

| Parameter | Nilai yang didukung | Default | Aturan validasi |
| --- | --- | --- | --- |
| `period` (atau alias `preset`) | `"7d"` \| `"30d"` \| `"custom"` | `"30d"` | `7d` = `todayWib - 6 hari` s.d. `todayWib` (7 hari WIB inklusif); `30d` = `todayWib - 29 hari` s.d. `todayWib` (30 hari WIB inklusif). |
| `from` | `YYYY-MM-DD` | Otomatis untuk `7d`/`30d` | Wajib diisi dan valid saat `period=custom`. |
| `to` | `YYYY-MM-DD` | Otomatis untuk `7d`/`30d` | Wajib diisi dan valid saat `period=custom`. Wajib `from <= to` dan rentang maksimal `90` hari (`MAX_ANALYTICS_RANGE_DAYS`). |
| `source` | `"live"` \| `"simulation"` | `"live"` | `"live"` membaca `public.posts` milik pengguna sesi (`user_id = user.id`, `status = 'uploaded'`, `video_url IS NOT NULL`). `"simulation"` memuat fixture deterministik `S1-07` untuk pratinjau UI dengan penanda eksplisit `meta.isSimulation = true`. |

### Pemisahan Data Nyata vs Simulasi (`S2-11` & `S1-07`)

- **`source=live` (default):**
  - Membaca Post tertaut nyata milik pengguna dari tabel `public.posts`.
  - Apabila adapter sinkronisasi TikTok Novan (`S2-10`) belum terhubung (`fetchLiveMetrics` belum disuplai), endpoint **tidak mengarang angka palsu**: Post nyata pengguna dikembalikan dengan `metricsStatus: "unavailable"`, nilai metrik `null`, dan `meta.dataSource = "pending_sync"` (atau `"empty"` bila pengguna belum memiliki Post berstatus `uploaded`).
  - Apabila `fetchLiveMetrics` tersedia, metrik nyata digabungkan berdasarkan `videoId` dan `meta.dataSource = "tiktok_live"`.
- **`source=simulation`:**
  - Hanya aktif bila diminta secara eksplisit (`?source=simulation`).
  - Memuat item simulasi dari `docs/features/fixtures/s1-07-calendar-analytics.fixture.json`, memfilternya sesuai rentang WIB `[from, to]` yang diminta, serta menandai `meta.dataSource = "simulation"`, `meta.isSimulation = true`, dan `meta.notice` berbahasa Indonesia.

### Contoh Respons Sukses (`200 OK`, `Cache-Control: private, no-store`)

```json
{
  "data": {
    "period": {
      "period": "7d",
      "from": "2026-11-13",
      "to": "2026-11-19",
      "fromWib": "2026-11-13",
      "toWib": "2026-11-19",
      "daysCount": 7,
      "timezone": "Asia/Jakarta"
    },
    "totals": {
      "linkedPostsCount": 3,
      "postsWithMetricsCount": 3,
      "views": 12700,
      "likes": 850,
      "comments": 42,
      "shares": 19
    },
    "dailySeries": [
      {
        "dateWib": "2026-11-13",
        "labelId": "Jumat, 13 Nov 2026",
        "shortLabelId": "13 Nov",
        "views": 0,
        "likes": 0,
        "comments": 0,
        "shares": 0,
        "uploadsCount": 0,
        "postsWithMetricsCount": 0,
        "hasMetrics": true
      }
    ],
    "topPosts": [
      {
        "rank": 1,
        "postId": "22222222-2222-4222-8222-222222222222",
        "title": "Review Menu Baru Kopi Susu",
        "status": "uploaded",
        "statusLabel": "Sudah Upload",
        "href": "/dashboard/posts/22222222-2222-4222-8222-222222222222",
        "videoId": "7438291045678901234",
        "videoUrl": "https://www.tiktok.com/@kedainobnob/video/7438291045678901234",
        "uploadedAt": "2026-11-18T19:00:00+07:00",
        "uploadDateWib": "2026-11-18",
        "uploadDateLabelId": "Rabu, 18 Nov 2026",
        "metrics": {
          "views": 12400,
          "likes": 850,
          "comments": 42,
          "shares": 19,
          "durationSeconds": 60
        },
        "metricsStatus": "available"
      }
    ],
    "coverage": {
      "status": "partial",
      "state": "partial",
      "totalLinkedPostsCount": 4,
      "linkedPostsCount": 3,
      "postsWithMetricsCount": 3,
      "completePostsCount": 2,
      "partialPostsCount": 1,
      "unavailablePostsCount": 0,
      "excludedOutsidePeriodCount": 1,
      "unresolvedDateCount": 0,
      "isComplete": false,
      "labelId": "Statistik tersedia sebagian (3 dari 3 video tertaut)."
    },
    "coverageStatus": "partial",
    "items": []
  },
  "meta": {
    "timezone": "Asia/Jakarta",
    "period": "7d",
    "from_wib": "2026-11-13",
    "to_wib": "2026-11-19",
    "days_count": 7,
    "range_start": "2026-11-13T00:00:00+07:00",
    "range_end_exclusive": "2026-11-20T00:00:00+07:00",
    "source": "simulation",
    "dataSource": "simulation",
    "isSimulation": true,
    "fetchedAt": "2026-11-19T16:00:00+07:00",
    "notice": "Menampilkan data simulasi kontrak S1-07 untuk pratinjau UI. Data ini terpisah dari statistik akun TikTok nyata milik usaha Anda."
  }
}
```

### Contoh Respons Error (`422 Unprocessable Entity`)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Parameter query analitik tidak valid.",
    "fields": {
      "from": "Parameter 'from' wajib diisi dengan format YYYY-MM-DD yang valid untuk rentang khusus.",
      "to": "Parameter 'to' wajib diisi dengan format YYYY-MM-DD yang valid untuk rentang khusus."
    }
  },
  "requestId": "c3b9f1d0-0000-4000-8000-000000000000"
}
```
