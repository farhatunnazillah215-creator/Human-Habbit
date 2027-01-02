import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { hariIni, jamKini, urut } from "../lib/waktu";
import { pop } from "../lib/sound";

export default function PemeriksaPengingat() {
  const [muncul, setMuncul] = useState<string[]>([]);
  useEffect(() => {
    async function cek() {
      const { data } = await supabase!.from("reminders").select("*").not("time", "is", null);
      const now = hariIni(), jam = jamKini();
      for (const r of data ?? []) {
        const hariCocok = r.repeat === "harian" ? r.date <= now : r.repeat === "mingguan" ? r.date <= now && urut(r.date) === urut(now) : r.date === now;
        const kunci = `hh-ingat-${r.id}-${now}-${r.time}`;
        if (!hariCocok || r.time.slice(0, 5) > jam || localStorage.getItem(kunci)) continue;
        localStorage.setItem(kunci, "1");
        setMuncul(m => [...m, r.text]); pop();
        try { if (window.Notification?.permission === "granted") new Notification("Human Habbit", { body: r.text }); } catch { /* tetap tampil di aplikasi */ }
      }
      // Pengingat agenda hari ini yang belum ditandai.
      const agenda = await supabase!.from("tasks").select("id,title,start_time,remind_minutes").eq("date", now).eq("status", "menunggu").not("remind_minutes", "is", null);
      const menit = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
      for (const a of agenda.data ?? []) {
        if (!a.start_time || menit(jam) < menit(a.start_time) - a.remind_minutes) continue;
        const kunci = `hh-ingat-agenda-${a.id}-${now}-${a.start_time}`;
        if (localStorage.getItem(kunci)) continue;
        localStorage.setItem(kunci, "1");
        const teks = `Agenda ${a.start_time.slice(0, 5)}: ${a.title}`;
        setMuncul(m => [...m, teks]); pop();
        try { if (window.Notification?.permission === "granted") new Notification("Human Habbit", { body: teks }); } catch { /* tetap tampil di aplikasi */ }
      }
    }
    void cek();
    const t = setInterval(cek, 30000);
    return () => clearInterval(t);
  }, []);
  if (!muncul.length) return null;
  return (
    <div role="alert" className="kartu mb-4 bg-mentega/40">
      {muncul.map((t, i) => <p key={i} className="font-tulis text-2xl">{t}</p>)}
      <button className="min-h-11 underline" onClick={() => setMuncul([])}>Tutup</button>
    </div>
  );
}
