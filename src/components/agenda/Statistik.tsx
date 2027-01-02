import { useState } from "react";
import { STATUS, TANYA_AKTIVITAS, TANYA_HARIAN, aktivitasTeratas, hariPeriode, jam, periodeSebelum, ringkas, type Agenda, type Periode, type Status } from "../../lib/agenda";

const format = (t: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("id-ID", { ...o, timeZone: "UTC" }).format(new Date(t + "T00:00:00Z"));
const GRAFIK: Status[] = ["selesai", "sebagian", "tidak", "berlangsung", "menunggu"];
const WAKTU: [string, (j: number) => boolean][] = [["Pagi (04–11)", j => j >= 4 && j < 11], ["Siang (11–15)", j => j >= 11 && j < 15], ["Sore (15–18)", j => j >= 15 && j < 18], ["Malam", j => j >= 18 || j < 4]];

type Props = { data: Agenda[]; tanggal: string; harian: { date: string; answers: Record<string, string> }[]; aktivitas: Agenda[]; onPilih: (t: string) => void };

export default function Statistik({ data, tanggal, harian, aktivitas, onPilih }: Props) {
  const [mode, setMode] = useState<Periode>("mingguan");
  const hari = hariPeriode(tanggal, mode), lalu = periodeSebelum(tanggal, mode);
  const dalam = (h: string[]) => data.filter(a => a.date >= h[0] && a.date <= h[h.length - 1]);
  const ini = dalam(hari), r = ringkas(ini), s = ringkas(dalam(lalu));
  const kolom = mode === "harian"
    ? [...new Set(ini.map(a => a.category || "Lainnya"))].map(k => ({ id: k, label: k, list: ini.filter(a => (a.category || "Lainnya") === k) }))
    : hari.map(h => ({ id: h, label: mode === "mingguan" ? format(h, { weekday: "short" }) : String(Number(h.slice(8))), list: ini.filter(a => a.date === h) }));
  const tinggi = Math.max(1, ...kolom.map(k => ringkas(k.list).dasar));
  const pola = WAKTU.map(([label, cocok]) => [label, ringkas(ini.filter(a => a.start_time && cocok(Number(a.start_time.slice(0, 2)))))] as const).filter(([, x]) => x.dasar);
  const banyak = aktivitasTeratas(ini).slice(0, 3);
  const estimasi = ini.filter(a => a.estimate_minutes && a.actual_minutes !== null);

  const perKategori = [...new Set(ini.map(a => a.category || "Lainnya"))].map(k => [k, ringkas(ini.filter(a => (a.category || "Lainnya") === k))] as const).filter(([, x]) => x.dasar).sort((a, b) => b[1].dasar - a[1].dasar);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">{(["harian", "mingguan", "bulanan"] as const).map(m => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)} className={`min-h-11 rounded-full px-4 capitalize ${mode === m ? "bg-emerald-200 font-bold" : "bg-slate-100"}`}>{m}</button>)}</div>
      {!r.total ? <p>Belum ada agenda pada periode ini, jadi belum ada statistik.</p> : (<>
        <p>Direncanakan <b>{r.dasar}</b>, terlaksana penuh <b>{r.selesai}</b>, sebagian <b>{r.sebagian}</b>. Penyelesaian <b>{r.persen ?? 0}%</b>.
          {s.dasar >= 3 && r.dasar >= 3 ? ` Periode sebelumnya ${s.persen}%.` : " Perbandingan muncul jika dua periode sama-sama punya minimal 3 agenda."}</p>
        <div>
          <p className="text-sm font-bold">Grafik penyelesaian {mode === "harian" ? "per kategori" : "per hari"}</p>
          <div role="img" aria-label={kolom.map(k => { const x = ringkas(k.list); return `${k.label}: ${x.selesai} dari ${x.dasar}`; }).join(", ")} className="mt-2 flex h-36 items-end gap-0.5 sm:gap-1">
            {kolom.map(k => (
              <div key={k.id} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center">
                <div className="flex flex-col-reverse overflow-hidden rounded-t-lg" style={{ height: `${(ringkas(k.list).dasar / tinggi) * 80}%` }}>
                  {GRAFIK.map(st => { const n = k.list.filter(a => a.status === st).length; return n ? <span key={st} style={{ flex: n, background: STATUS[st].titik }} /> : null; })}
                </div>
                <span className="truncate text-[10px]">{k.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-1 flex flex-wrap gap-x-3 text-xs">{GRAFIK.map(st => <span key={st}><span style={{ color: STATUS[st].titik }}>●</span> {STATUS[st].label}</span>)}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><p className="text-sm font-bold">Paling sering direncanakan</p>{banyak.map(([nama, n]) => <p key={nama} className="text-sm">{nama} · {n}×</p>)}</div>
          <div><p className="text-sm font-bold">Pola waktu</p>{!pola.length && <p className="text-sm">Belum ada agenda berjam.</p>}{pola.map(([l, x]) => <p key={l} className="text-sm">{l}: {x.selesai} dari {x.dasar} tercapai</p>)}</div>
        </div>
        {perKategori.length > 0 && <div><p className="text-sm font-bold">Analisis kategori</p>{perKategori.map(([k, x]) => <label key={k} className="block text-sm">{k}: {x.selesai} dari {x.dasar} tercapai<progress className="w-full" value={x.selesai} max={x.dasar} /></label>)}</div>}
        {estimasi.length > 0 && <details><summary className="min-h-11 cursor-pointer py-2 text-sm font-bold">Estimasi dan realisasi per aktivitas</summary>{estimasi.map(a => { const d = a.actual_minutes! - a.estimate_minutes!; return <p key={a.id} className="text-sm">{a.title}: perkiraan {a.estimate_minutes} menit, nyata {a.actual_minutes} menit ({d === 0 ? "pas" : `${Math.abs(d)} menit ${d > 0 ? "lebih lama" : "lebih cepat"}`})</p>; })}</details>}
        {estimasi.length > 0 && <p className="text-sm">Durasi {estimasi.length} agenda: estimasi {estimasi.reduce((n, a) => n + a.estimate_minutes!, 0)} menit, realisasi {estimasi.reduce((n, a) => n + a.actual_minutes!, 0)} menit.</p>}
      </>)}
      <div>
        <p className="font-bold">Riwayat refleksi</p>
        {!harian.length && !aktivitas.length && <p className="text-sm">Belum ada refleksi.</p>}
        {harian.map(h => (
          <details key={h.date} className="border-b border-slate-200">
            <summary className="min-h-11 cursor-pointer py-2 text-sm">Harian · {format(h.date, { day: "numeric", month: "long", year: "numeric" })}</summary>
            {[...TANYA_HARIAN, ["perbaiki", "Apa satu hal yang ingin kamu perbaiki?"]].map(([k, q]) => h.answers[k] && <p key={k} className="mb-1 whitespace-pre-wrap text-sm"><b>{q}</b><br />{h.answers[k]}</p>)}
            <button className="min-h-11 text-sm underline" onClick={() => onPilih(h.date)}>Buka dan ubah</button>
          </details>
        ))}
        {aktivitas.map(a => (
          <details key={a.id} className="border-b border-slate-200">
            <summary className="min-h-11 cursor-pointer py-2 text-sm">{a.title} · {format(a.date, { day: "numeric", month: "short" })} {jam(a.start_time)}</summary>
            {TANYA_AKTIVITAS.map(([k, q]) => a.reflection[k] && <p key={k} className="mb-1 whitespace-pre-wrap text-sm"><b>{q}</b><br />{a.reflection[k]}</p>)}
            <button className="min-h-11 text-sm underline" onClick={() => onPilih(a.date)}>Buka tanggalnya</button>
          </details>
        ))}
      </div>
    </div>
  );
}
