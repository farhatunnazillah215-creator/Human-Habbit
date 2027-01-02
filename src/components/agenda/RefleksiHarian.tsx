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
      {TANYA_HARIAN.map(([k, q]) => <label key={k} className="block text-sm font-bold">{q}<textarea rows={3} maxLength={2000} className="mt-1 w-full rounded-xl border border-orange-200 bg-white p-3 text-base font-normal" value={isi[k] ?? ""} onChange={e => tulis(k, e.target.value)} /></label>)}
      <button className="tombol" disabled={sibuk} onClick={simpan}>{sibuk ? "Menyimpan…" : "Simpan refleksi harian"}</button>
      <p role="status" className="text-sm font-bold">{pesan || (draf ? "Ada tulisan yang belum disimpan." : "")}</p>
    </div>
  );
}
