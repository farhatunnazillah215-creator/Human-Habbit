import Habi from "./Habi";
import { hariIni, tambah, urut } from "../lib/waktu";
import { hitung, jadwal } from "../lib/kebiasaan";

export const TAHAP: [number, string, string][] = [[0, "Benih", "🌰"], [1, "First Seed", "🌱"], [7, "Growing Sprout", "🌿"], [30, "Growing Plant", "🪴"], [60, "Blooming", "🌸"], [100, "Flourishing Garden", "🌳"]];
type Log = { habit_id: string; date: string };

export default function Taman({ habits, logs }: { habits: any[]; logs: Log[] }) {
  const now = hariIni(), aktif = habits.filter(h => !h.archived);
  const hariBerhasil = new Set(logs.map(l => l.date)).size;
  // First Seed diraih saat kebiasaan pertama dibuat, tahap lain dari jumlah hari berhasil (tidak hangus kalau terlewat).
  const nilai = habits.length ? Math.max(1, hariBerhasil) : 0;
  const tahap = TAHAP.filter(t => nilai >= t[0]).pop()!, berikut = TAHAP.find(t => t[0] > nilai);
  const ada = new Set(logs.map(l => l.habit_id + l.date));
  const beres = aktif.filter(h => ada.has(h.id + now)).length;
  const konsisten = (dari: string, sampai: string) => {
    let total = 0, ok = 0;
    for (const h of aktif) {
      const s = hitung(h, new Set(logs.filter(l => l.habit_id === h.id).map(l => l.date)), dari, sampai);
      total += s.total; ok += s.beres;
    }
    return total ? `${Math.round((ok / total) * 100)}%` : "–";
  };
  const senin = tambah(now, -urut(now)), bulan = now.slice(0, 8) + "01", bulanLalu = tambah(bulan, -1).slice(0, 8) + "01";
  const petak = Array.from({ length: 84 }, (_, i) => tambah(senin, i - 77));
  return (
    <>
      <section className="kartu !bg-emerald-50 text-center" aria-label="My Habit Garden">
        <h2 className="text-xl">My Habit Garden</h2>
        <div key={tahap[1]} className="rayakan flex items-end justify-center gap-2 rounded-2xl bg-sky-100 p-3">
          <span className="text-3xl" aria-hidden>{aktif.slice(0, 4).map(h => h.icon).join(" ")}</span>
          <Habi size={96} ekspresi={beres && beres === aktif.length ? "semangat" : beres ? "senang" : "biasa"} />
          <span className="text-5xl" aria-hidden>{tahap[2]}</span>
        </div>
        <p className="font-bold">{tahap[1]}</p>
        <p className="text-sm">{aktif.length} kebiasaan aktif, {beres} dilakukan hari ini, {hariBerhasil} hari berhasil.</p>
        <p className="text-sm">Minggu ini {konsisten(senin, now)}. Bulan ini {konsisten(bulan, now)}, bulan lalu {konsisten(bulanLalu, tambah(bulan, -1))}.</p>
        {berikut && <><progress className="mt-2 w-full" aria-label="Menuju tahap berikutnya" value={nilai} max={berikut[0]} /><p className="text-xs">{berikut[0] - nilai} hari berhasil lagi menuju {berikut[1]}.</p></>}
      </section>
      <details className="kartu"><summary className="min-h-11 cursor-pointer font-bold">Kalender konsistensi (12 minggu)</summary>
        <div className="grid w-fit grid-flow-col grid-rows-7 gap-1">{petak.map(t => {
          const wajib = habits.filter(h => (!h.archived && h.measure_type !== "mingguan" && jadwal(h, t)) || ada.has(h.id + t));
          const n = wajib.filter(h => ada.has(h.id + t)).length;
          return <span key={t} title={`${t}: ${n} selesai`} className="h-4 w-4 rounded" style={{ background: !n ? "#e7e5e4" : n === wajib.length ? "#047857" : n * 2 >= wajib.length ? "#34d399" : "#a7f3d0" }} />;
        })}</div>
        <p className="text-xs">Makin hijau, makin banyak kebiasaan yang terlaksana.</p>
      </details>
      <details className="kartu"><summary className="min-h-11 cursor-pointer font-bold">Pencapaian</summary>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">{TAHAP.slice(1).map(([n, nama, ikon]) => <li key={nama} className={`rounded-2xl bg-yellow-100 p-2 text-center text-sm ${nilai >= n ? "" : "opacity-40"}`}><span className="block text-3xl">{ikon}</span>{nama}<span className="block text-xs">{nilai >= n ? "Diraih" : `${n} hari`}</span></li>)}</ul>
      </details>
    </>
  );
}
