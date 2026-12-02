# AI Studio NobNob

AI Studio menyimpan percakapan dan jawaban. Tool baca memakai data pengguna yang terverifikasi. Tool perubahan Post menampilkan usulan yang harus disetujui melalui chat. Google Trends Indonesia memberi topik penelusuran. Model prediksi menggunakan histori TikTok akun yang terhubung.

## Aktivasi

1. Jalankan migrasi `sql/20261125000100_nobnob_ai_agent.sql` setelah migrasi penyimpanan chat. Aktifkan login role `nobnob_ai_backend` melalui SQL Editor dengan password tersendiri. Role memiliki izin terbatas untuk percakapan dan Post serta tidak mewarisi role lain.
2. Isi `AI_DATABASE_URL` di ENV server. Untuk transaction pooler Supabase, ganti username URI dari `postgres.PROJECT_REF` menjadi `nobnob_ai_backend.PROJECT_REF`, lalu pakai password role tersebut. TLS tetap memverifikasi sertifikat. `AI_DATABASE_CA` dapat diisi dengan PEM Supabase dan akan memakai `TIKTOK_DATABASE_CA` bila kosong.
3. Isi `AI_LLM_BASE_URL`, `AI_LLM_API_KEY`, dan `AI_LLM_MODEL` dengan provider Chat Completions yang mendukung function calling. Base URL mencakup prefiks API seperti `/v1`. Pesan, profil usaha, dan data tool yang diperlukan diproses oleh provider.
4. Isi `AI_PREDICTION_BASE_URL` ketika FastAPI tersedia. Adapter menambahkan `/predict-views-enriched`. Prediksi tetap dapat dijalankan di fixture selama pengembangan.
5. Jalankan aplikasi dan uji dari localhost. Untuk koneksi OAuth TikTok Sandbox gunakan origin HTTPS yang sudah didaftarkan. Uji chat SSE dari origin yang mendukung streaming.

## Perilaku

`POST /api/ai/conversations/[id]/run` menerima `{ "message_id": "UUID" }` untuk pesan terakhir pengguna yang sudah tersimpan. Stream mengirim event `status`, `done`, atau `error`. ID yang sama mengembalikan hasil tersimpan setelah sukses.

Google Trends diambil dari RSS Indonesia lewat HTTP dan disimpan dalam cache memori sepuluh menit. Jawaban menyebut sumber Google, dan volume yang tersedia berarti perkiraan penelusuran. Tool prediksi memerlukan histori lengkap dengan video yang memenuhi syarat. Hasil bisa disimpan melalui usulan Post. Label Terbatas, Stabil, dan Melonjak menunggu ambang dari tim AI.

Tekan tombol persetujuan pada bubble usulan aktif atau pilih `Batalkan`. Balasan persetujuan lewat chat tetap bisa digunakan. Post yang berubah sejak usulan dibuat membutuhkan usulan baru.

Setelah skema percakapan tersedia, jalankan migrasi `20261125000200_nobnob_ai_conversation_delete.sql` untuk mengaktifkan **Hapus sesi**. Penghapusan sesi membuang semua pesan dalam sesi tersebut. Post yang sudah dibuat tetap tersedia.