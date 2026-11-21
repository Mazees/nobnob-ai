import Link from "next/link";
import LegalPage from "@/components/LegalPage";

export const metadata = {
  title: "Kebijakan Privasi | NobNob",
  description:
    "Informasi data yang diproses NobNob, tujuan penggunaan, penyimpanan, dan permintaan terkait data.",
};

const sections = [
  {
    id: "pengelola",
    title: "Tentang kebijakan ini",
    content: (
      <>
        <p>
          Kebijakan ini menjelaskan pengolahan data oleh Tim NobNob saat Anda
          menggunakan aplikasi. Kebijakan ini dibaca bersama{" "}
          <Link href="/terms">Syarat & Ketentuan</Link> dan menjelaskan fitur
          yang tersedia saat ini. Fitur yang belum aktif ditandai secara
          terpisah.
        </p>
      </>
    ),
  },
  {
    id: "data",
    title: "Data yang diproses",
    content: (
      <>
        <ul>
          <li>
            <strong>Akun dan autentikasi:</strong> alamat email Google,
            identitas akun autentikasi, serta informasi profil yang dikembalikan
            Google sesuai izin login, seperti nama dan foto profil. UUID
            Supabase Auth dan email digunakan untuk mengenali pemilik data.
            Setiap pengguna dapat mendaftar melalui Google dan membuat satu
            profil usaha. Kata sandi Google tidak dimasukkan ke NobNob.
          </li>
          <li>
            <strong>Informasi usaha:</strong> nama, deskripsi, dan preferensi
            usaha yang Anda masukkan ketika fitur terkait digunakan.
          </li>
          <li>
            <strong>Konten:</strong> judul, konsep dan script, durasi, caption,
            hashtag, jadwal unggah, status Post, tautan TikTok, serta hasil
            prediksi tersimpan apabila fitur tersebut tersedia dan digunakan.
          </li>
          <li>
            <strong>Detail TikTok publik:</strong> ID dan URL postingan,
            username pembuat, caption, hashtag, tanggal unggah, thumbnail,
            durasi bila tersedia, serta statistik publik seperti views, likes,
            komentar, shares, dan saves apabila dapat dibaca dari halaman.
          </li>
          <li>
            <strong>Data teknis:</strong> cookie sesi untuk autentikasi.
            Infrastruktur hosting dan penyedia layanan juga dapat memproses
            informasi permintaan, seperti alamat IP, waktu akses, dan log
            kesalahan, untuk mengoperasikan serta menjaga layanan.
          </li>
        </ul>
        <p>
          Hindari memasukkan data pribadi pelanggan, informasi pembayaran, kata
          sandi, atau informasi sensitif lain yang tidak diperlukan untuk
          pengelolaan konten.
        </p>
      </>
    ),
  },
  {
    id: "tujuan",
    title: "Tujuan penggunaan data",
    content: (
      <>
        <ul>
          <li>
            Memverifikasi login, membuat profil pengguna, dan membatasi data
            usaha ke pemilik akun.
          </li>
          <li>
            Menyimpan dan menampilkan informasi usaha, mengelola Post serta
            rencana jadwal unggah.
          </li>
          <li>
            Mengambil dan menampilkan detail postingan TikTok yang diminta
            pengguna.
          </li>
          <li>
            Menangani masalah teknis, keamanan, dukungan, dan permintaan terkait
            data.
          </li>
        </ul>
        <p>
          Data usaha diproses untuk menyediakan layanan kepada akun pemiliknya.
          Data pengguna lain tidak digunakan sebagai konteks konten atau
          ditampilkan pada akun Anda.
        </p>
      </>
    ),
  },
  {
    id: "tiktok",
    title: "Pengambilan data dari TikTok",
    content: (
      <>
        <p>
          Saat ini, endpoint pengambilan detail membaca halaman publik dari
          tautan TikTok yang diberikan pengguna. Link dapat disimpan sebagai
          bagian dari Post; hasil metadata dan statistik dari endpoint tersebut
          belum disimpan ke database aplikasi. Endpoint tidak meminta kata sandi
          atau cookie login TikTok Anda.
        </p>
        <p>
          Permintaan pengambilan diteruskan dari server NobNob ke TikTok. Data
          yang tersedia bergantung pada akses publik dan respons TikTok,
          sehingga tidak dijamin lengkap atau realtime. Menghapus data di NobNob
          tidak menghapus postingan asli di TikTok.
        </p>
        <p>
          OAuth dan integrasi API resmi TikTok belum aktif. Aplikasi belum
          menggunakan koneksi tersebut untuk mengakses data akun atas nama
          pengguna. Sebelum diaktifkan, kebijakan akan diperbarui untuk
          menjelaskan izin, data, penyimpanan token, serta pemutusan koneksinya.
        </p>
      </>
    ),
  },
  {
    id: "ai",
    title: "AI dan model prediksi yang belum aktif",
    content: (
      <>
        <p>
          AI Studio dan model prediksi belum aktif; aplikasi saat ini belum
          mengirim konten atau histori Anda ke layanan AI melalui fitur
          tersebut. Jika diaktifkan nanti, data yang mungkin diperlukan mencakup
          profil usaha, input konten, percakapan, dan histori performa yang
          relevan.
        </p>
        <p>
          Penyedia AI, data yang dikirim, tujuan penggunaan, dan pengaturan
          terkait harus dijelaskan sebelum fitur digunakan. Kebijakan penyedia
          yang dipilih juga perlu diperhatikan. Aplikasi tidak menjanjikan
          perlakuan data oleh penyedia AI yang belum ditentukan.
        </p>
      </>
    ),
  },
  {
    id: "penyedia",
    title: "Pihak yang terlibat",
    content: (
      <>
        <ul>
          <li>
            <strong>Tim NobNob dan pemilik akun:</strong> Tim NobNob
            mengoperasikan layanan, sementara pemilik akun mengakses data
            usahanya sendiri. Tidak ada fitur berbagi data usaha atau undangan
            anggota pada versi saat ini.
          </li>
          <li>
            <strong>Supabase:</strong> menyediakan autentikasi dan database
            aplikasi. Lihat{" "}
            <a
              href="https://supabase.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
            >
              Kebijakan Privasi Supabase
            </a>
            .
          </li>
          <li>
            <strong>Google:</strong> menangani autentikasi akun Google. Lihat{" "}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
            >
              Kebijakan Privasi Google
            </a>
            .
          </li>
          <li>
            <strong>TikTok:</strong> menerima permintaan halaman publik untuk
            memperoleh detail postingan. TikTok mengatur data pada layanannya
            sendiri melalui{" "}
            <a
              href="https://www.tiktok.com/legal/page/row/privacy-policy/en"
              target="_blank"
              rel="noopener noreferrer"
            >
              Kebijakan Privasi TikTok
            </a>
            .
          </li>
          <li>
            <strong>Penyedia hosting:</strong> memproses permintaan web dan data
            teknis yang diperlukan untuk menjalankan aplikasi. Penyedia dan
            konfigurasi produksi akan dikonfirmasi ketika deployment ditetapkan.
          </li>
        </ul>
        <p>
          Pemrosesan oleh penyedia dapat melibatkan infrastruktur di luar lokasi
          pengguna, sesuai wilayah layanan dan pengaturan penyedia. Kebijakan
          ini tidak menjanjikan seluruh data disimpan di Indonesia.
        </p>
      </>
    ),
  },
  {
    id: "cookie",
    title: "Cookie dan sesi",
    content: (
      <>
        <p>
          NobNob menggunakan cookie autentikasi untuk menjaga sesi login. Keluar
          dari akun mengakhiri sesi aplikasi, tetapi tidak menghapus Post atau
          data akun dari database. Memblokir cookie yang diperlukan dapat
          mengganggu login dan akses ruang kerja.
        </p>
      </>
    ),
  },
  {
    id: "penyimpanan",
    title: "Penyimpanan dan keamanan",
    content: (
      <>
        <p>
          Data aplikasi disimpan sesuai kebutuhan operasional ruang kerja. Belum
          ada jadwal penghapusan otomatis yang seragam untuk seluruh jenis data.
          Logout mengakhiri sesi dan membersihkan cache tampilan, tetapi bukan
          penghapusan data yang tersimpan di database.
        </p>
        <p>
          NobNob menggunakan pemeriksaan sesi, pembatasan pemilik, dan kebijakan
          akses database untuk membatasi akses. Tidak ada sistem yang dapat
          menjamin keamanan mutlak. Jaga keamanan perangkat dan akun Anda, lalu
          laporkan dugaan penyalahgunaan kepada pengelola.
        </p>
        <p>
          Salinan cadangan dan log infrastruktur dikelola sesuai pengaturan
          penyedia terkait; penghapusan pada data aktif tidak selalu berarti
          salinan tersebut langsung hilang.
        </p>
      </>
    ),
  },
  {
    id: "permintaan",
    title: "Permintaan akses, koreksi, atau penghapusan",
    content: (
      <>
        <p>
          Anda dapat meminta informasi mengenai data Anda, koreksi data yang
          tidak tepat, penghentian penggunaan, atau penghapusan data dengan
          menghubungi Tim NobNob. Fitur permintaan penghapusan akun otomatis
          belum tersedia.
        </p>
        <p>
          Sertakan email akun serta penjelasan data yang dimaksud, tanpa
          mengirim kata sandi atau token. Tim akan memeriksa identitas dan
          kewenangan pemohon sebelum menangani permintaan, termasuk keterkaitan
          data dengan ruang kerja atau pengguna lain.
        </p>
        <p>
          Cakupan dan tindak lanjut permintaan akan dijelaskan setelah
          pemeriksaan. Halaman ini belum menetapkan tenggat penghapusan tertentu
          yang tidak didukung proses operasional. Permintaan atas akun Google
          atau postingan TikTok asli perlu ditangani melalui platform terkait.
        </p>
      </>
    ),
  },
  {
    id: "perubahan",
    title: "Pembaruan kebijakan",
    content: (
      <>
        <p>
          Kebijakan akan diperbarui ketika cara pengolahan data berubah,
          termasuk sebelum integrasi TikTok resmi atau fitur AI diaktifkan.
          Tanggal pembaruan ditampilkan di atas. Perubahan material akan
          diinformasikan melalui kanal komunikasi yang tersedia.
        </p>
      </>
    ),
  },
  {
    id: "kontak",
    title: "Kontak privasi",
    content: (
      <>
        <p>
          Pengelola: <strong>Tim NobNob</strong>.
        </p>
        <p className="break-words rounded-control bg-warning-soft px-4 py-3 text-warning">
          <strong>Email kontak: [ISI EMAIL KONTAK TIM NOBNOB]</strong>
          <br />
          Placeholder ini belum merupakan alamat kontak aktif dan wajib diganti
          sebelum publikasi untuk pengajuan TikTok atau penggunaan kebijakan
          final.
        </p>
        <p>
          Selama email kontak belum diisi, pengguna mitra dapat menggunakan
          jalur komunikasi yang sudah digunakan dengan Tim NobNob untuk
          menyampaikan permintaan mengenai data.
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Kebijakan Privasi"
      description="Penjelasan mengenai data yang diproses NobNob, tujuan penggunaannya, serta cara menyampaikan permintaan terkait data Anda."
      current="privacy"
      sections={sections}
    />
  );
}
