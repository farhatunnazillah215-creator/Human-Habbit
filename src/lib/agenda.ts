import { tambah, urut } from "./waktu";

export type Status = "menunggu" | "berlangsung" | "selesai" | "sebagian" | "tidak" | "dijadwalkan_ulang" | "batal";
export type Lampiran = { path: string; name: string };
export type Agenda = {
  id: string; title: string; description: string; date: string; start_time: string | null; end_time: string | null; deadline: string | null;
  priority: "rendah" | "sedang" | "tinggi"; category: string; status: Status; remind_minutes: number | null;
  subtasks: { t: string; d: boolean }[]; estimate_minutes: number | null; actual_minutes: number | null;
  reflection: Record<string, string>; focus?: boolean; attachments: Lampiran[]; series_id: string | null; rescheduled_from: string | null;
};

export const STATUS: Record<Status, { label: string; ikon: string; warna: string; titik: string }> = {
  menunggu: { label: "Belum dimulai", ikon: "○", warna: "bg-slate-100 text-slate-700", titik: "#94a3b8" },
  berlangsung: { label: "Sedang berlangsung", ikon: "▶", warna: "bg-violet-100 text-violet-900", titik: "#8b5cf6" },
  selesai: { label: "Tercapai", ikon: "✓", warna: "bg-emerald-100 text-emerald-900", titik: "#10b981" },
  sebagian: { label: "Sebagian", ikon: "◐", warna: "bg-yellow-100 text-yellow-900", titik: "#eab308" },
  tidak: { label: "Tidak tercapai", ikon: "✕", warna: "bg-rose-100 text-rose-900", titik: "#f43f5e" },
  dijadwalkan_ulang: { label: "Dijadwalkan ulang", ikon: "↻", warna: "bg-sky-100 text-sky-900", titik: "#0ea5e9" },
  batal: { label: "Dibatalkan", ikon: "–", warna: "bg-stone-200 text-stone-600", titik: "#a8a29e" },
};
export const KATEGORI: Record<string, string> = { Belajar: "#bae6fd", Pekerjaan: "#fde68a", Personal: "#fed7aa", Kreativitas: "#e9d5ff", Ibadah: "#a7f3d0", Kesehatan: "#fbcfe8", Sosial: "#c7d2fe", Lainnya: "#e7e5e4" };
export const TANYA_AKTIVITAS: [string, string][] = [["pengalaman", "Bagaimana pengalamanmu melakukan aktivitas ini?"], ["berhasil", "Apa yang berhasil kamu lakukan atau pelajari?"], ["kendala", "Apa kendala yang kamu hadapi?"], ["perbaikan", "Apa yang ingin diperbaiki ke depannya?"]];
export const TANYA_HARIAN: [string, string][] = [["rasa", "Bagaimana perasaanmu hari ini?"], ["terbaik", "Apa hal terbaik yang berhasil kamu lakukan?"], ["belum", "Apa yang belum berjalan sesuai rencana?"], ["pelajaran", "Apa yang kamu pelajari hari ini?"], ["besok", "Apa yang ingin kamu prioritaskan besok?"]];

export const jam = (t: string | null) => t?.slice(0, 5) ?? "";
export const urutWaktu = (a: Agenda, b: Agenda) => (a.start_time ?? "99").localeCompare(b.start_time ?? "99") || a.title.localeCompare(b.title);

/** Tingkat penyelesaian: tercapai dihitung 1, sebagian ½. Yang dibatalkan atau dijadwalkan ulang tidak masuk pembagi. */
export function ringkas(list: Agenda[]) {
  const n = (s: Status) => list.filter(a => a.status === s).length;
  const selesai = n("selesai"), sebagian = n("sebagian"), tidak = n("tidak"), ulang = n("dijadwalkan_ulang"), menunggu = n("menunggu") + n("berlangsung");
  const dasar = selesai + sebagian + tidak + menunggu;
  return { total: list.length - n("batal"), selesai, sebagian, tidak, ulang, menunggu, dasar, persen: dasar ? Math.round(((selesai + sebagian / 2) / dasar) * 100) : null };
}

const terbanyak = (nama: string[]) => [...nama.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
export const kategoriTeratas = (list: Agenda[]) => terbanyak(list.filter(a => a.status === "selesai" || a.status === "sebagian").map(a => a.category || "Lainnya"));
export const aktivitasTeratas = (list: Agenda[]) => terbanyak(list.filter(a => a.status !== "batal" && a.status !== "dijadwalkan_ulang").map(a => a.title.trim()));

/** Kalimat evaluasi hanya disusun dari data yang ada. */
export function evaluasi(list: Agenda[], tanggal: string, hariIni: string): { kalimat: string[]; saran: string } | null {
  const r = ringkas(list);
  if (!r.total) return null;
  if (tanggal > hariIni) return { kalimat: [`Ada ${r.total} agenda yang direncanakan.`], saran: "Evaluasi muncul setelah harinya berjalan." };
  const kalimat: string[] = [];
  const dinilai = r.selesai + r.sebagian + r.tidak;
  if (!dinilai) kalimat.push("Belum ada aktivitas yang ditandai pencapaiannya.");
  else if (dinilai < 2) kalimat.push("Baru satu aktivitas yang ditandai, jadi belum cukup untuk disimpulkan.");
  else kalimat.push(r.persen! >= 70 ? "Kamu menyelesaikan sebagian besar aktivitas yang direncanakan." : r.persen! >= 40 ? "Sekitar separuh rencanamu sudah berjalan." : r.persen! > 0 ? "Beberapa aktivitas sudah berjalan." : "Aktivitas yang ditandai belum terlaksana, dan itu tidak apa-apa.");
  const [teratas, kedua] = kategoriTeratas(list);
  if (teratas && teratas[1] >= 2 && teratas[1] > (kedua?.[1] ?? 0)) kalimat.push(`Kategori ${teratas[0]} paling banyak kamu kerjakan.`);
  if (r.menunggu) kalimat.push(`${r.menunggu} agenda belum ditandai.`);
  if (r.tidak) kalimat.push(`${r.tidak} agenda tidak tercapai.`);
  if (r.ulang) kalimat.push(`${r.ulang} agenda dijadwalkan ulang.`);
  const penting = list.find(a => a.priority === "tinggi" && (a.status === "tidak" || a.status === "sebagian"));
  const ukur = list.filter(a => a.estimate_minutes && a.actual_minutes !== null);
  const molor = ukur.length >= 2 && ukur.reduce((n, a) => n + a.actual_minutes!, 0) > ukur.reduce((n, a) => n + a.estimate_minutes!, 0) * 1.25;
  const saran = molor ? "Realisasi waktumu lebih panjang dari perkiraan. Besok, coba beri waktu yang lebih longgar."
    : dinilai < 2 ? "Tandai beberapa agenda dulu supaya sarannya sesuai dengan harimu."
    : r.menunggu ? "Tandai status agenda yang tersisa supaya evaluasinya lebih tepat."
    : penting ? `Besok, coba dahulukan “${penting.title}” saat energimu masih penuh.`
    : r.tidak ? "Besok, coba rencanakan lebih sedikit dulu, atau beri jeda antaragenda."
    : "Pertahankan ritmemu, dan jangan lupa beri waktu istirahat.";
  return { kalimat, saran };
}

export type Periode = "harian" | "mingguan" | "bulanan";
export function hariPeriode(tgl: string, mode: Periode): string[] {
  if (mode === "harian") return [tgl];
  const awal = mode === "mingguan" ? tambah(tgl, -urut(tgl)) : tgl.slice(0, 8) + "01";
  const n = mode === "mingguan" ? 7 : new Date(Date.UTC(Number(tgl.slice(0, 4)), Number(tgl.slice(5, 7)), 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => tambah(awal, i));
}
export function periodeSebelum(tgl: string, mode: Periode): string[] {
  return hariPeriode(tambah(hariPeriode(tgl, mode)[0], -1), mode);
}

export function tinjauMinggu(data: Agenda[], senin: string, hariIni: string) {
  const minggu = (awal: string) => data.filter(a => a.date >= awal && a.date <= tambah(awal, 6));
  const ini = minggu(senin), berjalan = ini.filter(a => a.date <= hariIni);
  const r = ringkas(berjalan), lalu = ringkas(minggu(tambah(senin, -7)));
  const perHari = terbanyak(berjalan.filter(a => a.status === "selesai").map(a => a.date));
  // Tertunda: tidak tercapai, dijadwalkan ulang, atau harinya lewat tanpa ditandai. Disebut jika minimal dua kali.
  const tertunda = terbanyak(berjalan.filter(a => a.status === "tidak" || a.status === "dijadwalkan_ulang" || (a.date < hariIni && (a.status === "menunggu" || a.status === "berlangsung"))).map(a => a.title.trim()));
  const kategori = terbanyak(ini.filter(a => a.status !== "batal" && a.status !== "dijadwalkan_ulang").map(a => a.category || "Lainnya"));
  return {
    total: ringkas(ini).total, persen: r.persen,
    produktif: perHari.filter(x => x[1] === perHari[0][1]).map(x => x[0]),
    kategori: kategori.filter(x => x[1] === kategori[0][1]).map(x => x[0]).join(", ") || null,
    tertunda: tertunda.filter(x => x[1] >= 2).slice(0, 3).map(x => `${x[0]} (${x[1]}×)`),
    selisih: r.dasar >= 3 && lalu.dasar >= 3 ? r.persen! - lalu.persen! : null,
  };
}
