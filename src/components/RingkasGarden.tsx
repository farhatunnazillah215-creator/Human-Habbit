import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { hitung } from "../lib/kebiasaan";
import { hariIni } from "../lib/waktu";
import { TAHAP } from "./Taman";
import Habi from "./Habi";

export default function RingkasGarden() {
  const [d, setD] = useState<{ habits: any[]; logs: any[] } | null>(null);
  useEffect(() => { void (async () => {
    const h = await supabase!.from("habits").select("*");
    const logs: any[] = [];
    for (let i = 0; ; i += 1000) {
      const { data, error } = await supabase!.from("habit_logs").select("habit_id,date").eq("done", true).order("id").range(i, i + 999);
      if (error) return;
      logs.push(...data);
      if (data.length < 1000) break;
    }
    if (!h.error) setD({ habits: h.data, logs });
  })(); }, []);
  if (!d) return null;
  const now = hariIni(), nilai = d.habits.length ? Math.max(1, new Set(d.logs.map(l => l.date)).size) : 0;
  const tahap = TAHAP.filter(t => nilai >= t[0]).pop()!;
  let total = 0, beres = 0;
  for (const h of d.habits.filter(x => !x.archived)) {
    const s = hitung(h, new Set(d.logs.filter(l => l.habit_id === h.id).map(l => l.date)), now.slice(0, 8) + "01", now);
    total += s.total; beres += s.beres;
  }
  return (
    <Link to="/kebiasaan" className="kartu flex items-center gap-3">
      <Habi size={56} /><span className="text-3xl" aria-hidden>{tahap[2]}</span>
      <span className="text-sm"><b className="block">{tahap[1]}</b>Konsistensi bulan ini {total ? `${Math.round((beres / total) * 100)}%` : "belum ada"}. Buka Habit Garden.</span>
    </Link>
  );
}
