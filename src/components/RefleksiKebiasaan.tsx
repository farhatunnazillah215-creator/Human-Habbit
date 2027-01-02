import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { hariIni, tambah, urut } from "../lib/waktu";

const TANYA = ["Kebiasaan apa yang paling mudah dipertahankan?", "Kebiasaan apa yang paling sulit dilakukan?", "Apa kendala yang sering muncul?", "Apakah target yang ditentukan sudah realistis?", "Apa perubahan yang dirasakan setelah membangun kebiasaan ini?", "Apa yang ingin diperbaiki pada periode berikutnya?"];
type Baris = { period: string; date: string; answers: Record<string, string> };

export default function RefleksiKebiasaan() {
  const userId = useAuth().session!.user.id, now = hariIni();
  const [period, setPeriod] = useState("kebiasaan_mingguan");
  const [riwayat, setRiwayat] = useState<Baris[] | null>(null);
  const [draf, setDraf] = useState<Record<string, string> | null>(null);
  const [pesan, setPesan] = useState("");
  const date = period === "kebiasaan_mingguan" ? tambah(now, -urut(now)) : now.slice(0, 8) + "01";
  async function muat() {
    const { data, error } = await supabase!.from("reflections").select("period,date,answers").in("period", ["kebiasaan_mingguan", "kebiasaan_bulanan"]).order("date", { ascending: false }).limit(60);
    if (error) setPesan("Gagal memuat refleksi."); else setRiwayat(data as Baris[]);
  }
  useEffect(() => { void muat(); }, []);
  const ini = (x: Baris) => x.period === period && x.date === date;
  const isi = draf ?? riwayat?.find(ini)?.answers ?? {};
  async function simpan() {
    if (!Object.values(isi).some(v => v.trim())) return setPesan("Tulis minimal satu jawaban.");
    const { error } = await supabase!.from("reflections").upsert({ user_id: userId, period, date, answers: isi }, { onConflict: "user_id,period,date" });
    if (!error) await muat();
    setPesan(error ? "Gagal menyimpan. Pastikan 012_refleksi_kebiasaan.sql sudah dijalankan." : "Refleksi tersimpan.");
  }
  return (
    <details className="kartu"><summary className="min-h-11 cursor-pointer font-bold">Refleksi kebiasaan</summary>
      <div className="space-y-2 text-sm">
        <select aria-label="Periode refleksi" className="min-h-11 w-full border border-sage px-3" value={period} onChange={e => { setPeriod(e.target.value); setDraf(null); setPesan(""); }}><option value="kebiasaan_mingguan">Minggu ini</option><option value="kebiasaan_bulanan">Bulan ini</option></select>
        {riwayat && TANYA.map((q, i) => <label key={q} className="block">{q}<textarea rows={2} maxLength={2000} className="w-full border border-sage p-2 text-base" value={isi[i] ?? ""} onChange={e => { setDraf({ ...isi, [i]: e.target.value }); setPesan(""); }} /></label>)}
        <button className="tombol" onClick={simpan}>Simpan refleksi</button>
        <p role="status" className="font-bold">{pesan}</p>
        {riwayat?.filter(x => !ini(x)).map(x => <details key={x.period + x.date}><summary className="min-h-11 cursor-pointer py-2">{x.period === "kebiasaan_mingguan" ? "Minggu" : "Bulan"} mulai {x.date}</summary>
          {TANYA.map((q, i) => x.answers[i] && <p key={q} className="whitespace-pre-wrap"><b>{q}</b><br />{x.answers[i]}</p>)}</details>)}
      </div>
    </details>
  );
}
