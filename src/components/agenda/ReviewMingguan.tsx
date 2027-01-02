import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { tinjauMinggu, type Agenda } from "../../lib/agenda";
import { tambah } from "../../lib/waktu";

const TANYA: [string, string][] = [["capaian", "Apa pencapaian terbaik minggu ini?"], ["kendala", "Apa kendala yang paling sering muncul?"], ["perbaikan", "Apa yang ingin diperbaiki minggu depan?"]];
const tgl = (t: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(t + "T00:00:00Z"));
const hari = (t: string) => new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: "UTC" }).format(new Date(t + "T00:00:00Z"));
type Baris = { date: string; answers: Record<string, string> };

/** Dipasang dengan key={senin}, jadi isian tidak terbawa ke minggu lain. */
export default function ReviewMingguan({ data, senin, userId, hariIni }: { data: Agenda[]; senin: string; userId: string; hariIni: string }) {
  const [riwayat, setRiwayat] = useState<Baris[] | null>(null);
  const [draf, setDraf] = useState<Record<string, string> | null>(null);
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  async function muat() {
    const { data, error } = await supabase!.from("reflections").select("date,answers").eq("period", "agenda_mingguan").order("date", { ascending: false }).limit(52);
    if (error) setPesan("Gagal memuat refleksi mingguan."); else setRiwayat(data as Baris[]);
  }
  useEffect(() => { void muat(); }, []);
  const t = tinjauMinggu(data, senin, hariIni);
  const isi = draf ?? riwayat?.find(x => x.date === senin)?.answers ?? {};
  async function simpan() {
    if (!Object.values(isi).some(v => v.trim())) return setPesan("Tulis minimal satu jawaban.");
    setSibuk(true);
    const { error } = await supabase!.from("reflections").upsert({ user_id: userId, period: "agenda_mingguan", date: senin, answers: isi }, { onConflict: "user_id,period,date" });
    if (!error) await muat();
    setPesan(error ? "Gagal menyimpan. Pastikan 009_review_mingguan.sql sudah dijalankan." : "Refleksi mingguan tersimpan.");
    setSibuk(false);
  }
  return (
    <div className="space-y-3 text-sm">
      <p className="font-bold">{tgl(senin)} sampai {tgl(tambah(senin, 6))}</p>
      {!t.total ? <p>Belum ada agenda di minggu ini.</p> : <dl className="grid gap-2 sm:grid-cols-2">
        {[["Total aktivitas", `${t.total}`],
          ["Penyelesaian sampai hari ini", t.persen === null ? "Belum ada data" : `${t.persen}%`],
          ["Hari paling produktif", t.produktif.length ? t.produktif.map(hari).join(", ") : "Belum terlihat"],
          ["Kategori tersering", t.kategori ?? "Belum terlihat"],
          ["Sering tertunda", t.tertunda.length ? t.tertunda.join(", ") : "Tidak ada yang berulang"],
          ["Dibanding minggu lalu", t.selisih === null ? "Data belum cukup" : t.selisih === 0 ? "Sama" : `${t.selisih > 0 ? "Naik" : "Turun"} ${Math.abs(t.selisih)} poin`],
        ].map(([k, v]) => <div key={k} className="rounded-2xl bg-emerald-50 p-2"><dt>{k}</dt><dd className="break-words font-bold">{v}</dd></div>)}
      </dl>}
      {senin > hariIni ? <p>Refleksi bisa diisi setelah minggunya dimulai.</p> : riwayat && <>
        {TANYA.map(([k, q]) => <label key={k} className="block font-bold">{q}<textarea rows={2} maxLength={2000} className="mt-1 w-full border border-emerald-200 p-3 text-base font-normal" value={isi[k] ?? ""} onChange={e => { setDraf({ ...isi, [k]: e.target.value }); setPesan(""); }} /></label>)}
        <button className="tombol" disabled={sibuk} onClick={simpan}>Simpan refleksi mingguan</button>
      </>}
      <p role="status" className="font-bold">{pesan}</p>
      {riwayat?.filter(x => x.date !== senin).map(x => <details key={x.date}>
        <summary className="min-h-11 cursor-pointer py-2">Minggu {tgl(x.date)}</summary>
        {TANYA.map(([k, q]) => x.answers[k] && <p key={k} className="mb-1 whitespace-pre-wrap"><b>{q}</b><br />{x.answers[k]}</p>)}
      </details>)}
    </div>
  );
}
