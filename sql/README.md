# SQL NobNob

## Migrasi ke akses publik

File baru: [20261120000100_nobnob_public_access_migration.sql](20261120000100_nobnob_public_access_migration.sql).

Ini migrasi dari lima tabel legacy yang sudah terpasang, bukan SQL bootstrap database kosong. File SQL lama tetap disimpan sebagai riwayat, tidak diedit atau dijalankan ulang setelah migrasi publik.

### Apa yang berubah

- Mengosongkan data aplikasi lama sesuai keputusan: whitelist/profil lama, config global, dan maksimal satu Post percobaan. Akun Supabase Auth, identitas Google dan pengaturan OAuth dipertahankan.
- Mengubah users.id menjadi FK langsung ke auth.users.id; menghapus role, auth_user_id, revoked_at dan fungsi whitelist.
- Config memakai user_id sebagai primary key; Accounts maksimal satu per pengguna, open_id tetap unik.
- Posts memiliki user_id, indeks pemilik dan keunikan ID video per pengguna. Content, duration, caption, hashtag, jadwal/status, URL dan prediction tetap ada. Trigger updated_at tetap dipakai.
- Chat memakai pemilik UUID Auth dan indeks percakapan per pemilik. Role user/assistant pada pesan tetap ada.
- Mencabut table DAN column grant legacy, lalu memasang grant/RLS pemilik tanpa service_role.

SQL berjalan dalam satu transaksi dengan lock/statement timeout. Preflight membatalkan migrasi jika skema bukan legacy, migrasi sudah pernah diterapkan, ada lebih dari satu Post, koneksi TikTok/chat, lebih dari satu config, atau reference secret AI pada config. Jangan melewati pemeriksaan ini dengan menaikkan batas atau menghapus data tambahan tanpa review Mada.

### Urutan penerapan oleh Mada

1. Periksa database dan simpan salinan data percobaan jika masih diperlukan. Siapkan deployment perubahan auth publik; jangan menjalankan migrasi sementara pengguna masih memakai kode lama.
2. Pada dashboard Supabase, nonaktifkan **Before User Created Hook** yang menunjuk hook_check_signup_whitelist. SQL tidak dapat menonaktifkan konfigurasi dashboard tersebut.
3. Buka SQL Editor sebagai pemilik migrasi dan jalankan **seluruh file migrasi baru**, dari BEGIN sampai COMMIT. Jangan hanya memilih sebagian statement. Jangan menjalankan ulang skema awal atau posts_member_mutations sesudahnya.
4. Jika error, periksa penyebabnya. Transaksi harus di-rollback sebelum mencoba kembali; jangan melanjutkan statement sisanya. Setelah COMMIT, data aplikasi yang dikosongkan tidak dipulihkan hanya dengan ROLLBACK.
5. Verifikasi tabel/kolom/policy dan bahwa akun Auth tetap ada. Profil users dan config memang kosong; tidak ada seed admin. Profil dibuat saat callback publik sudah diimplementasikan, config lewat onboarding.
6. Ubah callback/guard/proxy dan service ke arsitektur publik serta uji dua akun Google sebelum membuka aplikasi. Kode auth publik/onboarding sudah tersedia setelah refaktor. Pastikan versi aplikasi yang dipakai sudah memuat perubahan tersebut; versi legacy masih tidak kompatibel dengan skema baru.

Tidak ada SQL dalam pekerjaan ini yang otomatis dijalankan ke Supabase.

### Batas grant tahap ini

CRUD Posts dan profil/config biasa dapat memakai client Supabase bersesi. Kolom pemilik tidak bisa dialihkan lewat UPDATE. Insert profil memeriksa UUID sesi dan email JWT yang dinormalisasi; email bukan penentu kepemilikan.

Accounts hanya mendapat SELECT kolom aman; token_secret_id dan ai_key_secret_id tidak bisa dibaca/ditulis browser. Token TikTok dan secret AI tidak diberi broad INSERT/UPDATE grant. Operasi penyimpanan/refresh token serta Vault akan dibuat sebagai fungsi server yang terbatasi dan memeriksa pemilik pada tugas integrasi berikutnya.

Chat boleh membaca pesan sendiri dan menambah pesan role user. Pesan assistant, state proses internal dan tindakan konfirmasi belum dibuka untuk penulisan browser. Fitur AI belum aktif; operasi servernya disiapkan saat integrasi AI. Tidak ada tabel statistik/video TikTok tambahan.

### Pemeriksaan setelah penerapan

Jalankan dengan kewenangan SQL Editor; ini query baca saja:

```sql
select count(*) as auth_users_retained from auth.users;
select table_name, column_name
from information_schema.columns
where table_schema = 'public'
  and table_name in ('users', 'config', 'accounts', 'posts', 'ai_messages')
order by table_name, ordinal_position;

select tablename, policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('users', 'config', 'accounts', 'posts', 'ai_messages')
order by tablename, policyname;
```

Jangan menguji RLS hanya sebagai postgres/SQL Editor: role pemilik dapat melewati RLS. Uji juga dengan sesi authenticated pengguna A/B dan anon. Akun A tidak boleh melihat, mengubah atau menghapus objek B, menulis user_id B, membaca reference secret atau menulis token koneksi secara langsung.

### Pengujian lokal

```powershell
node --test tests/public-access-migration.test.mjs
```

Menggunakan PGlite, PostgreSQL in-memory. Fixture memasang SQL legacy lalu migrasi baru, memeriksa preflight/rollback, preservasi Auth, isolasi dua pemilik, keunikan video, batas grant secret, dan penolakan migrasi ulang. Tidak tersambung ke Supabase. Tes legacy Posts tetap merepresentasikan skema lama sampai service/auth publik diimplementasikan.
