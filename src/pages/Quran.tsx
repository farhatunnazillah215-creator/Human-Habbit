import { useEffect, useState } from "react";
import Catatan from "../components/Catatan";
import { supabase } from "../lib/supabase";
import { hariIni, tambah, urut } from "../lib/waktu";

// Halaman awal tiap juz, mushaf Madinah 604 halaman
const JUZ = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582, 605];
const halaman = (rows: any[]) => rows.flatMap(r => Array.from({ length: r.page_end - r.page_start + 1 }, (_, i) => r.page_start + i));

function Ringkasan({ data }: { data: any[] }) {
  const [atur, setAtur] = useState({ quran_target: 2, khatam_start: "" });
  const [pesan, setPesan] = useState("");
  useEffect(() => { void supabase!.from("user_settings").select("quran_target,khatam_start").maybeSingle().then(({ data }) => data && setAtur({ quran_target: data.quran_target, khatam_start: data.khatam_start ?? "" })); }, []);
  async function simpan() {
    const { error } = await supabase!.from("user_settings").upsert({ ...atur, khatam_start: atur.khatam_start || null, user_id: (await supabase!.auth.getUser()).data.user?.id }, { onConflict: "user_id" });
    setPesan(error ? "Gagal menyimpan target." : "Target tersimpan.");
  }
  const now = hariIni();
  const sejak = (t: string) => halaman(data.filter(r => r.date >= t && r.date <= now)).length;
  const unik = new Set(halaman(data.filter(r => !atur.khatam_start || r.date >= atur.khatam_start)));
  const sisa = 604 - unik.size;
  return (
    <div className="kartu space-y-2">
      <p>Hari ini {sejak(now)} dari {atur.quran_target} halaman. Minggu ini {sejak(tambah(now, -urut(now)))}, bulan ini {sejak(now.slice(0, 8) + "01")}, total {halaman(data).length} halaman.</p>
      <label className="block">Khatam {Math.floor((unik.size / 604) * 100)}%<progress className="block w-full accent-zaitun" max={604} value={unik.size} /></label>
      <p className="text-sm">Sisa {sisa} halaman, sekitar {Math.ceil(sisa / (atur.quran_target || 1))} hari membaca sesuai targetmu.</p>
      <details><summary className="min-h-11 cursor-pointer">Progres per juz</summary>
        {JUZ.slice(0, 30).map((a, i) => { const n = JUZ[i + 1] - a; return <label key={a} className="flex items-center gap-2 text-sm">Juz {i + 1}<progress className="flex-1 accent-zaitun" max={n} value={[...unik].filter(p => p >= a && p < a + n).length} /></label>; })}
      </details>
      <label className="block text-sm">Target halaman per hari<input type="number" min={1} max={604} className="min-h-12 w-full rounded-lg border border-sage px-3" value={atur.quran_target} onChange={e => setAtur({ ...atur, quran_target: Number(e.target.value) })} /></label>
      <label className="block text-sm">Mulai putaran khatam<input type="date" className="min-h-12 w-full rounded-lg border border-sage px-3" value={atur.khatam_start} onChange={e => setAtur({ ...atur, khatam_start: e.target.value })} /></label>
      <button className="tombol" onClick={simpan}>Simpan target</button><p role="status" className="text-sm">{pesan}</p>
    </div>
  );
}
export default function Quran() {
  return (<><h1 className="mb-4 text-3xl">Catatan Al-Qur’an</h1>
    <Catatan tabel="quran_logs"
      awal={() => ({ date: hariIni(), surah: "", ayah_start: "", ayah_end: "", juz: "", page_start: "", page_end: "", notes: "", reflection: "" })}
      bidang={[{ k: "date", label: "Tanggal", type: "date", wajib: true }, { k: "surah", label: "Surah", wajib: true }, { k: "ayah_start", label: "Ayat awal", type: "number", wajib: true }, { k: "ayah_end", label: "Ayat akhir (di surah tempat berhenti)", type: "number", wajib: true }, { k: "juz", label: "Juz", type: "number", wajib: true }, { k: "page_start", label: "Halaman awal", type: "number", wajib: true }, { k: "page_end", label: "Halaman akhir", type: "number", wajib: true }, { k: "notes", label: "Catatan", type: "area" }, { k: "reflection", label: "Tadabbur: pelajaran dari ayat ini", type: "area" }]}
      cek={f => f.juz > 30 ? "Juz hanya 1 sampai 30." : f.page_end > 604 || f.page_end < f.page_start ? "Periksa nomor halaman (1–604)." : ""}
      atas={data => <Ringkasan data={data} />}
      item={r => <><h3 className="font-bold">{r.surah}, ayat {r.ayah_start}–{r.ayah_end}</h3><p className="text-sm">{r.date}. Juz {r.juz}, halaman {r.page_start}–{r.page_end}.</p><p className="whitespace-pre-wrap text-sm">{[r.notes, r.reflection].filter(Boolean).join("\n")}</p></>} />
  </>);
}
