import Link from "next/link";
import LegalPage from "@/components/LegalPage";

export const metadata = {
  title: "Syarat & Ketentuan | NobNob",
  description: "Syarat penggunaan NobNob untuk pengelolaan konten media sosial UMKM.",
};

const sections = [
  { id: "pengelola", title: "Pengelola dan layanan", content: <>
    <p>NobNob dikelola oleh Tim NobNob sebagai proyek capstone untuk membantu UMKM mengelola konten media sosial. Layanan mencakup pembuatan dan pengelolaan Post, konsep dan script, caption, hashtag, jadwal, serta penautan postingan TikTok.</p>
    <p>Dengan menggunakan layanan, Anda menyetujui ketentuan ini. Pengolahan data dijelaskan dalam <Link href="/privacy">Kebijakan Privasi</Link>. Jika tidak menyetujui ketentuan, hentikan penggunaan dan hubungi pengelola untuk membahas data Anda.</p>
  </> },
  { id: "akses", title: "Akun dan akses", content: <>
    <p>Login menggunakan akun Google melalui Supabase Auth. Akses ruang kerja diberikan kepada alamat email dalam daftar pengguna yang diizinkan. Login Google dan pemberian akses ruang kerja merupakan dua proses yang berbeda; memiliki akun Google tidak otomatis memberikan akses.</p>
    <p>Gunakan identitas yang benar, jaga keamanan akun Google dan perangkat Anda, serta beri tahu pengelola jika menduga terjadi akses tanpa izin. Admin bertanggung jawab mengatur anggota yang berhak mengakses ruang kerja.</p>
  </> },
  { id: "konten", title: "Konten dan tanggung jawab pengguna", content: <>
    <p>Anda tetap memiliki hak atas konten yang Anda masukkan. Anda memberikan izin kepada Tim NobNob untuk menyimpan, memproses, dan menampilkan konten tersebut sejauh diperlukan untuk menjalankan layanan bagi ruang kerja Anda.</p>
    <p>Pastikan Anda memiliki hak atau izin atas materi, tautan, dan informasi usaha yang dimasukkan. Periksa kembali script, caption, hashtag, jadwal, serta kebenaran informasi sebelum digunakan atau dipublikasikan. Konten ruang kerja dapat diakses anggota aktif sesuai hak akses aplikasi.</p>
    <p>Penjadwalan di NobNob adalah pencatatan rencana unggah. Pengguna tetap mengunggah konten secara manual di TikTok, lalu menautkannya di NobNob. Menyimpan jadwal atau mengubah status Post tidak otomatis menerbitkan konten ke TikTok.</p>
  </> },
  { id: "larangan", title: "Penggunaan yang dilarang", content: <>
    <ul><li>Mengakses akun, ruang kerja, atau data pihak lain tanpa izin.</li><li>Memasukkan materi yang melanggar hukum, hak kekayaan intelektual, privasi, atau hak pihak lain.</li><li>Menyalahgunakan endpoint, mengirim permintaan berlebihan, mengganggu layanan, atau mencoba melewati pembatasan akses dan verifikasi platform lain.</li><li>Memasukkan kata sandi, token akses, atau data pribadi sensitif ke dalam kolom konten yang tidak ditujukan untuk informasi tersebut.</li></ul>
  </> },
  { id: "pihak-ketiga", title: "TikTok dan layanan pihak ketiga", content: <>
    <p>NobNob menggunakan layanan pihak ketiga, termasuk Google untuk login dan Supabase untuk autentikasi serta penyimpanan data. Pengguna juga tunduk pada ketentuan pihak ketiga ketika menggunakan layanan mereka.</p>
    <p>Pengambilan detail TikTok yang tersedia saat ini membaca metadata dan statistik dari tautan postingan publik yang diberikan pengguna. Hasil dapat tidak lengkap, tertunda, atau gagal diambil. Fitur ini tidak menjamin akses ke seluruh postingan akun, kepemilikan video, maupun angka secara realtime.</p>
    <p>Integrasi OAuth/API resmi TikTok belum aktif. NobNob tidak menyatakan telah mendapat persetujuan TikTok dan tidak mewakili TikTok. Jika integrasi resmi diaktifkan, pengguna akan diminta memberikan izin melalui alur resmi yang sesuai.</p>
  </> },
  { id: "ai-prediksi", title: "AI dan prediksi performa", content: <>
    <p>AI Studio dan model prediksi performa belum aktif. Penjelasan kemampuan tersebut merupakan rencana pengembangan, bukan janji bahwa fitur sudah tersedia.</p>
    <p>Apabila tersedia kemudian, hasil AI dan prediksi bersifat bantuan atau estimasi, dapat keliru, dan harus ditinjau pengguna. Hasilnya tidak menjamin jumlah views, peningkatan penjualan, atau keberhasilan promosi. Informasi pengolahan data terkait akan diperbarui sebelum fitur diaktifkan.</p>
  </> },
  { id: "ketersediaan", title: "Biaya, ketersediaan, dan keterbatasan", content: <>
    <p>Pada tahap ini, Tim NobNob tidak memungut biaya penggunaan aplikasi. Biaya internet dan layanan pihak ketiga yang Anda gunakan sendiri menjadi tanggung jawab Anda. Perubahan biaya layanan NobNob akan diinformasikan sebelum diberlakukan.</p>
    <p>Layanan bergantung pada jaringan, hosting, dan penyedia lain. Tim NobNob tidak menjamin layanan selalu tersedia, bebas kesalahan, atau data pihak ketiga selalu lengkap dan terbaru. Simpan salinan materi penting untuk kebutuhan usaha Anda.</p>
    <p>Tim NobNob akan menangani kendala sesuai kemampuan dan kewajiban yang berlaku. Ketentuan ini tidak dimaksudkan untuk menghapus hak pengguna atau tanggung jawab pengelola yang wajib dipenuhi menurut hukum yang berlaku.</p>
  </> },
  { id: "penghentian", title: "Penghentian akses dan data", content: <>
    <p>Pengguna dapat berhenti menggunakan layanan. Admin atau Tim NobNob dapat membatasi atau mencabut akses untuk menangani penyalahgunaan, masalah keamanan, perubahan keanggotaan ruang kerja, atau penghentian layanan.</p>
    <p>Pencabutan akses tidak otomatis menghapus seluruh data yang pernah dimasukkan. Permintaan mengenai akses atau penghapusan data dibahas melalui pengelola sesuai Kebijakan Privasi.</p>
  </> },
  { id: "perubahan", title: "Perubahan ketentuan", content: <>
    <p>Ketentuan dapat diperbarui mengikuti perubahan layanan. Tanggal pembaruan tercantum pada halaman ini. Perubahan yang memengaruhi penggunaan atau pengolahan data secara material akan diinformasikan kepada pengguna melalui kanal yang tersedia sebelum diberlakukan.</p>
  </> },
  { id: "kontak", title: "Kontak pengelola", content: <>
    <p>Penanggung jawab layanan: <strong>Tim NobNob</strong>.</p>
    <p className="break-words rounded-control bg-warning-soft px-4 py-3 text-warning"><strong>Email kontak: [ISI EMAIL KONTAK TIM NOBNOB]</strong><br />Placeholder ini belum merupakan alamat kontak aktif dan wajib diganti sebelum publikasi untuk pengajuan TikTok atau penggunaan kebijakan final.</p>
    <p>Selama kontak publik belum tersedia, pengguna mitra dapat menyampaikan pertanyaan atau keluhan melalui jalur komunikasi yang sudah digunakan dengan Tim NobNob.</p>
  </> },
];

export default function TermsPage() {
  return <LegalPage title="Syarat & Ketentuan" description="Ketentuan penggunaan layanan NobNob untuk membantu pengelolaan konten usaha Anda." current="terms" sections={sections} />;
}
