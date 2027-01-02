import { Link } from "react-router-dom";
import { menu } from "../menu";

const ISI: Record<string, string> = {
  "/": "Sekilas hari ini: kebiasaan, kalender, progres bulan, dan evaluasi minggu ini.",
  "/ruang": "Ringkasan hari ini: tugas, kebiasaan, kalender, dan refleksi harian atau bulanan.",
  "/agenda": "Tekan Tambah tugas. Pilih hari pengulangan kalau tugasnya rutin (paling lama 90 hari).",
  "/kebiasaan": "Pilih hari yang dipantau, lalu tandai setiap selesai. Kebiasaan yang diarsipkan tetap menyimpan riwayat.",
  "/jurnal": "Tulis cerita dan suasana hati. Cari lewat kata, tag, atau tanggal di kalender.",
  "/tujuan": "Buat tujuan, lalu geser progresnya sedikit demi sedikit.",
  "/quran": "Catat surah, ayat, dan halaman yang dibaca. Atur target harian untuk melihat progres khatam.",
  "/pengingat": "Pesan untuk dirimu. Pengingat berjam hanya muncul selama aplikasi terbuka.",
  "/kesehatan": "Fitur kesehatan opsional. Aktifkan kalau perlu; bisa dinonaktifkan dan riwayatnya dihapus kapan saja.",
  "/profil": "Atur suara dan keluar dari akun.",
};

export default function Panduan() {
  return (<><h1 className="mb-4 text-3xl">Panduan</h1>
    <p className="mb-4">Tidak perlu memakai semuanya. Mulai dari satu kebiasaan kecil.</p>
    <ul className="kartu divide-y divide-dashed divide-sage">
      {menu.filter(m => ISI[m.path]).map(({ path, label, Icon }) => (
        <li key={path} className="py-3">
          <Link to={path} className="flex min-h-11 items-center gap-2 font-bold underline"><Icon size={20} />{label}</Link>
          <p>{ISI[path]}</p>
        </li>
      ))}
    </ul>
  </>);
}
