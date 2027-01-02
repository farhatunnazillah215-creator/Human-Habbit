import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { hariIni } from "../lib/waktu";

const TANYA = ["Apa yang berhasil aku lakukan?", "Apa yang belum berjalan sesuai rencana?", "Apa tantangan yang aku hadapi?", "Apa hal yang aku syukuri?", "Apa yang ingin aku perbaiki?", "Perkembangan kecil apa yang patut aku apresiasi?"];

export default function Refleksi() {
  const id = useAuth().session?.user.id;
  const [period, setPeriod] = useState("harian");
  const [date, setDate] = useState(hariIni);
  // Jawaban yang belum disimpan, per periode dan tanggal, supaya tidak hilang saat berpindah.
  const kunciDraf = `hh-draf-${id}-reflections`;
  const [draf, setDraf] = useState<Record<string, Record<string, string>>>(() => { try { return JSON.parse(localStorage.getItem(kunciDraf) ?? "{}"); } catch { return {}; } });
  useEffect(() => { try { localStorage.setItem(kunciDraf, JSON.stringify(draf)); } catch { /* draf tidak tersimpan */ } }, [draf]);
  const [sibuk, setSibuk] = useState(false);
  const [data, setData] = useState<any[] | null>(null);
  const [pesan, setPesan] = useState("");
  const kunci = period === "bulanan" ? date.slice(0, 7) + "-01" : date;
  const slot = `${period}|${kunci}`;
  const isi: Record<string, string> = draf[slot] ?? data?.find(r => r.period === period && r.date === kunci)?.answers ?? {};
  const lupakan = (k: string) => setDraf(d => { const { [k]: _, ...sisa } = d; return sisa; });
  async function ambil() {
    const semua: any[] = [];
    for (let i = 0; ; i += 1000) {
      const { data, error } = await supabase!.from("reflections").select("*").in("period", ["harian", "bulanan"]).order("date", { ascending: false }).order("id").range(i, i + 999);
      if (error) return setPesan("Gagal memuat refleksi. Sudahkah 005_refleksi.sql dijalankan?");
      semua.push(...data);
      if (data.length < 1000) break;
    }
    setData(semua);
  }
  useEffect(() => { void ambil(); }, []);
  async function simpan() {
    if (!Object.values(isi).some(v => v.trim())) return setPesan("Tulis minimal satu jawaban.");
    setSibuk(true);
    const dikirim = isi, slotKirim = slot;
    const { error } = await supabase!.from("reflections").upsert({ user_id: id, period, date: kunci, answers: dikirim }, { onConflict: "user_id,period,date" });
    if (error) { setSibuk(false); return setPesan("Gagal menyimpan. Jawabanmu masih ada di sini."); }
    await ambil();
    // Ketikan yang masuk selagi menyimpan tetap disimpan sebagai draf.
    setDraf(d => { if (d[slotKirim] !== dikirim) return d; const { [slotKirim]: _, ...sisa } = d; return sisa; });
    setSibuk(false); setPesan("Refleksi tersimpan.");
  }
  return (
    <section className="kartu space-y-3">
      <h2 className="text-2xl">Evaluasi dan refleksi</h2>
      <div className="flex flex-wrap gap-2">
        {["harian", "bulanan"].map(p => <button key={p} aria-pressed={p === period} onClick={() => { setPeriod(p); setPesan(""); }} className={`min-h-11 rounded-lg px-4 capitalize ${p === period ? "bg-sage/50 font-bold" : ""}`}>{p}</button>)}
        <input type="date" aria-label="Tanggal refleksi" className="min-h-11 rounded-lg border border-sage px-3" value={date} onChange={e => e.target.value && setDate(e.target.value)} />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {TANYA.map((q, i) => <label key={q} className="block font-tulis text-xl">{q}<textarea rows={3} disabled={!data} className="w-full rounded-md border border-sage/60 bg-krem p-2 font-sans text-base" value={isi[i] ?? ""} onChange={e => { setPesan(""); setDraf({ ...draf, [slot]: { ...isi, [i]: e.target.value } }); }} /></label>)}
      </div>
      <button className="tombol" disabled={!data || sibuk} onClick={simpan}>{sibuk ? "Menyimpan…" : "Simpan refleksi"}</button>
      {draf[slot] && <p className="text-sm">Ada jawaban yang belum disimpan. <button type="button" className="min-h-11 underline" onClick={() => lupakan(slot)}>Buang perubahan</button></p>}
      <p role="status" className="text-sm font-bold">{pesan}</p>
      <details><summary className="min-h-11 cursor-pointer">Riwayat evaluasi</summary>
        {data && !data.length && <p>Belum ada evaluasi.</p>}
        {data?.map(r => <button key={r.id} className="block min-h-11 underline" onClick={() => { setPeriod(r.period); setDate(r.date); setPesan(""); }}>Ubah evaluasi {r.period} {r.period === "bulanan" ? r.date.slice(0, 7) : r.date}</button>)}
      </details>
    </section>
  );
}
