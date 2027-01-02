import { hariIni, tambah, urut } from "./waktu";

const HARI = [0, 1, 2, 3, 4, 5, 6];
export const jadwal = (h: any, t: string) => h.days.includes(urut(t)) && t >= h.start_date && (!h.target_date || t <= h.target_date);
/** Apakah kebiasaan masih perlu tampil pada hari t. Target mingguan yang sudah tercapai tidak ditagih lagi. */
export const jatuhTempo = (h: any, t: string, ada: Set<string>) => jadwal(h, t) && (h.measure_type !== "mingguan" || ada.has(h.id + t)
  || HARI.filter(i => i < urut(t) && ada.has(h.id + tambah(t, i - urut(t)))).length < h.target);

export function hitung(h: any, selesai: Set<string>, dari: string = h.start_date, sampai: string = hariIni()) {
  let total = 0, beres = 0, kini = 0, terpanjang = 0;
  const now = hariIni(), mingguan = h.measure_type === "mingguan";
  const awal = dari > h.start_date ? dari : h.start_date;
  const catat = (ok: boolean) => { if (ok) terpanjang = Math.max(terpanjang, ++kini); else kini = 0; };
  if (mingguan) {
    // Dinilai per minggu. Minggu berjalan atau terpotong hanya menambah yang sudah dilakukan.
    for (let m = tambah(awal, -urut(awal)); m <= sampai; m = tambah(m, 7)) {
      const n = Math.min(h.target, HARI.filter(i => { const t = tambah(m, i); return t >= awal && t <= sampai && selesai.has(t); }).length);
      const penuh = m >= awal && tambah(m, 6) < now && tambah(m, 6) <= sampai;
      total += penuh ? h.target : n; beres += n;
      if (penuh || n >= h.target) catat(n >= h.target);
    }
  } else for (let t = awal; t <= sampai; t = tambah(t, 1)) {
    const ok = selesai.has(t);
    if (!jadwal(h, t) || (!ok && t === now)) continue;
    total++; if (ok) beres++; catat(ok);
  }
  return { persen: total ? Math.round((beres / total) * 100) : 0, kini, terpanjang, total, beres };
}


type Catatan = { habit_id: string; date: string; created_at?: string };
/** Pola hanya disebut jika datanya cukup. */
export function wawasan(habits: any[], logs: Catatan[], now = hariIni()): string[] {
  const hasil: string[] = [];
  for (const h of habits.filter(x => !x.archived)) {
    const punya = logs.filter(l => l.habit_id === h.id), selesai = new Set(punya.map(l => l.date));
    // Waktu diambil dari saat dicentang, hanya untuk centang yang dibuat pada harinya sendiri.
    const jamCatat = punya.filter(l => l.created_at && new Date(l.created_at).toLocaleDateString("en-CA") === l.date).map(l => new Date(l.created_at!).getHours());
    const waktu = ([["pagi", 4, 11], ["siang", 11, 15], ["sore", 15, 18], ["malam", 18, 24]] as const).find(([, a, z]) => jamCatat.length >= 5 && jamCatat.filter(x => x >= a && x < z).length / jamCatat.length >= 0.6);
    if (waktu) hasil.push(`${h.name} paling sering dicatat pada ${waktu[0]} hari. Pertahankan waktu yang terasa nyaman.`);
    const kini = hitung(h, selesai, tambah(now, -27), now), lalu = hitung(h, selesai, tambah(now, -55), tambah(now, -28));
    if (kini.total >= 5 && lalu.total >= 5 && Math.abs(kini.persen - lalu.persen) >= 10)
      hasil.push(`Konsistensi ${h.name} ${kini.persen > lalu.persen ? "meningkat" : "menurun"} dari ${lalu.persen}% ke ${kini.persen}% dibanding 4 minggu sebelumnya.${kini.persen < lalu.persen ? " Target yang lebih ringan boleh dicoba." : ""}`);
    if (h.measure_type === "mingguan") continue;
    const hari = Array.from({ length: 56 }, (_, i) => tambah(now, -1 - i)).filter(t => jadwal(h, t));
    const lewat = (akhir: boolean) => { const d = hari.filter(t => (urut(t) >= 5) === akhir); return d.length >= 6 ? d.filter(t => !selesai.has(t)).length / d.length : null; };
    const pekan = lewat(true), biasa = lewat(false);
    if (pekan !== null && biasa !== null && pekan - biasa >= 0.25) hasil.push(`${h.name} lebih sering terlewat di akhir pekan. Mungkin versi yang lebih singkat bisa membantu.`);
  }
  return hasil;
}
