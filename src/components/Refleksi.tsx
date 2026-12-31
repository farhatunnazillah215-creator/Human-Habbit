import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { hariIni } from "../lib/waktu";

const TANYA = ["Apa yang berhasil aku lakukan?", "Apa yang belum berjalan sesuai rencana?", "Apa tantangan yang aku hadapi?", "Apa hal yang aku syukuri?", "Apa yang ingin aku perbaiki?", "Perkembangan kecil apa yang patut aku apresiasi?"];

export default function Refleksi() {
  const id = useAuth().session?.user.id;
  const [period, setPeriod] = useState("harian");
  const [date, setDate] = useState(hariIni);
  const [isi, setIsi] = useState<Record<string, string>>({});
  const [data, setData] = useState<any[] | null>(null);
  const [pesan, setPesan] = useState("");
  const kunci = period === "bulanan" ? date.slice(0, 7) + "-01" : date;
  async function ambil() {
    const { data, error } = await supabase!.from("reflections").select("*").order("date", { ascending: false }).limit(100);
    if (error) return setPesan("Gagal memuat refleksi. Sudahkah 005_refleksi.sql dijalankan?");
    setData(data);
  }
  useEffect(() => { void ambil(); }, []);
  useEffect(() => { if (data) setIsi(data.find(r => r.period === period && r.date === kunci)?.answers ?? {}); }, [kunci, period, data === null]);
  async function simpan() {
    if (!Object.values(isi).some(v => v.trim())) return setPesan("Tulis minimal satu jawaban.");
    const { error } = await supabase!.from("reflections").upsert({ user_id: id, period, date: kunci, answers: isi }, { onConflict: "user_id,period,date" });
    if (error) return setPesan("Gagal menyimpan. Jawabanmu masih ada di sini.");
    setPesan("Refleksi tersimpan."); void ambil();
  }
  return (
    <section className="kartu space-y-3">
      <h2 className="text-2xl">Evaluasi dan refleksi</h2>
      <div className="flex flex-wrap gap-2">
        {["harian", "bulanan"].map(p => <button key={p} aria-pressed={p === period} onClick={() => { setPeriod(p); setPesan(""); }} className={`min-h-11 rounded-lg px-4 capitalize ${p === period ? "bg-sage/50 font-bold" : ""}`}>{p}</button>)}
        <input type="date" aria-label="Tanggal refleksi" className="min-h-11 rounded-lg border border-sage px-3" value={date} onChange={e => e.target.value && setDate(e.target.value)} />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {TANYA.map((q, i) => <label key={q} className="block font-tulis text-xl">{q}<textarea rows={3} disabled={!data} className="w-full rounded-md border border-sage/60 bg-krem p-2 font-sans text-base" value={isi[i] ?? ""} onChange={e => setIsi({ ...isi, [i]: e.target.value })} /></label>)}
      </div>
      <button className="tombol" disabled={!data} onClick={simpan}>Simpan refleksi</button>
      <p role="status" className="text-sm font-bold">{pesan}</p>
      <details><summary className="min-h-11 cursor-pointer">Riwayat evaluasi</summary>
        {data && !data.length && <p>Belum ada evaluasi.</p>}
        {data?.map(r => <button key={r.id} className="block min-h-11 underline" onClick={() => { setPeriod(r.period); setDate(r.date); setIsi(r.answers); }}>Ubah evaluasi {r.period} {r.period === "bulanan" ? r.date.slice(0, 7) : r.date}</button>)}
      </details>
    </section>
  );
}
