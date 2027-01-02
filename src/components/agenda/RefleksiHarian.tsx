import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { TANYA_HARIAN } from "../../lib/agenda";

type Props = { userId: string; tanggal: string; tersimpan: Record<string, string> | undefined; onSimpan: () => Promise<unknown> };

/** Dipasang dengan key={tanggal}. Draf bertahan di perangkat sampai disimpan. */
export default function RefleksiHarian({ userId, tanggal, tersimpan, onSimpan }: Props) {
  const kunci = `hh-draf-${userId}-agenda-${tanggal}`;
  const [draf, setDraf] = useState<Record<string, string> | null>(() => { try { return JSON.parse(localStorage.getItem(kunci) ?? "null"); } catch { return null; } });
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [lengkap, setLengkap] = useState(false);
  const isi = draf ?? tersimpan ?? {};
  function tulis(k: string, v: string) {
    const baru = { ...isi, [k]: v };
    setDraf(baru); setPesan("");
    try { localStorage.setItem(kunci, JSON.stringify(baru)); } catch { /* draf tidak tersimpan */ }
  }
  async function simpan() {
    if (!Object.values(isi).some(v => v.trim())) return setPesan("Tulis minimal satu jawaban.");
    setSibuk(true);
    const { error } = await supabase!.from("reflections").upsert({ user_id: userId, period: "agenda", date: tanggal, answers: isi }, { onConflict: "user_id,period,date" });
    if (!error) {
      await onSimpan();
      try { localStorage.removeItem(kunci); } catch { /* abaikan */ }
      setDraf(null);
    }
    setSibuk(false); setPesan(error ? "Gagal menyimpan. Tulisanmu masih ada." : "Refleksi tersimpan.");
  }
  return (
    <div className="space-y-3">
      <div className="flex gap-2">{["Refleksi cepat", "Refleksi lengkap"].map((n, i) => <button key={n} type="button" aria-pressed={lengkap === !!i} onClick={() => setLengkap(!!i)} className={`min-h-11 rounded-full px-4 text-sm ${lengkap === !!i ? "bg-orange-200 font-bold" : "bg-white"}`}>{n}</button>)}</div>
      {!lengkap && <fieldset><legend className="text-sm font-bold">Bagaimana perasaanmu hari ini?</legend>
        <div className="mt-1 flex flex-wrap gap-2">{["😄 Senang", "🙂 Baik", "😐 Biasa", "😮‍💨 Lelah", "😔 Sedih"].map(m => <button key={m} type="button" aria-pressed={isi.rasa === m} onClick={() => tulis("rasa", isi.rasa === m ? "" : m)} className={`min-h-11 rounded-2xl px-3 text-sm transition active:scale-95 ${isi.rasa === m ? "bg-yellow-200 font-bold" : "bg-white"}`}>{m}</button>)}</div>
      </fieldset>}
      {(lengkap ? TANYA_HARIAN : [["terbaik", "Apa satu hal yang berhasil kamu lakukan?"], ["perbaiki", "Apa satu hal yang ingin kamu perbaiki?"]]).map(([k, q]) => <label key={k} className="block text-sm font-bold">{q}<textarea rows={2} maxLength={2000} className="mt-1 w-full rounded-xl border border-orange-200 bg-white p-3 text-base font-normal" value={isi[k] ?? ""} onChange={e => tulis(k, e.target.value)} /></label>)}
      <button className="tombol" disabled={sibuk} onClick={simpan}>{sibuk ? "Menyimpan…" : "Simpan refleksi harian"}</button>
      <p role="status" className="text-sm font-bold">{pesan || (draf ? "Ada tulisan yang belum disimpan." : "")}</p>
    </div>
  );
}
