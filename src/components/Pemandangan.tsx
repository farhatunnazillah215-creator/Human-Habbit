import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { jamKini } from "../lib/waktu";
import Habi, { type Ekspresi } from "./Habi";

type Waktu = "pagi" | "siang" | "sore" | "malam";
const WARNA: Record<Waktu, { langit: [string, string]; jauh: string; dekat: string; tanah: string; air: string; surya: string }> = {
  pagi: { langit: ["#F4D5D0", "#FBEBC8"], jauh: "#B9B4CC", dekat: "#A6B394", tanah: "#8C9D78", air: "#C5D8DA", surya: "#F6D88A" },
  siang: { langit: ["#BCD6E4", "#F3F1E3"], jauh: "#A9BCCB", dekat: "#96AC85", tanah: "#7F9669", air: "#A9CBD6", surya: "#FFE9A8" },
  sore: { langit: ["#E9A98F", "#F5D49A"], jauh: "#A98A9E", dekat: "#8D8A69", tanah: "#6F7152", air: "#D6A897", surya: "#FCE3A0" },
  malam: { langit: ["#232B45", "#4A5578"], jauh: "#3B4568", dekat: "#35503F", tanah: "#27392F", air: "#394D70", surya: "#F1EEDC" },
};
const otomatis = (): Waktu => { const j = Number(jamKini().slice(0, 2)); return j >= 4 && j < 11 ? "pagi" : j >= 11 && j < 15 ? "siang" : j >= 15 && j < 18 ? "sore" : "malam"; };

export default function Pemandangan({ children, senang, ekspresi }: { children: (salam: string) => ReactNode; senang: boolean; ekspresi?: Ekspresi }) {
  const meta = useAuth().session?.user.user_metadata;
  const [latar, setLatar] = useState<string>(meta?.latar ?? "gunung");
  const [mode, setMode] = useState<string>(meta?.waktu ?? "otomatis");
  const [kini, setKini] = useState(otomatis);
  const [galat, setGalat] = useState("");
  useEffect(() => { const t = setInterval(() => setKini(otomatis()), 60000); return () => clearInterval(t); }, []);
  const waktu = mode === "otomatis" ? kini : (mode as Waktu);
  const w = WARNA[waktu];
  const malam = waktu === "malam";

  async function pilih(data: { latar?: string; waktu?: string }) {
    if (data.latar) setLatar(data.latar);
    if (data.waktu) setMode(data.waktu);
    const { error } = await supabase!.auth.updateUser({ data });
    setGalat(error ? "Pilihan belum tersimpan." : "");
  }
  const gaya = "min-h-11 rounded-full border border-sage/50 bg-kertas px-3 text-sm capitalize";

  return (
    <header className="lg:col-span-6">
      <div className={`relative overflow-hidden rounded-3xl ${malam ? "text-kertas" : "text-arang"}`} style={{ background: `linear-gradient(${w.langit[0]}, ${w.langit[1]})` }}>
        <div className="relative z-10 p-4 md:p-6">{children(`Selamat ${waktu}`)}</div>
        <svg viewBox="0 0 800 260" preserveAspectRatio="xMidYMax slice" className="block h-24 w-full md:h-32" aria-hidden>
          <circle cx="610" cy={waktu === "siang" ? 45 : 80} r="30" fill={w.surya} />
          {malam && <><circle cx="622" cy="72" r="27" fill={w.langit[0]} />{[60, 150, 260, 340, 450, 520, 700, 760].map((x, i) => <circle key={x} cx={x} cy={20 + ((i * 37) % 70)} r="2" fill="#FFF" />)}</>}
          {!malam && [[140, 60], [430, 40]].map(([x, y]) => <path key={x} d={`M${x} ${y}h70a14 14 0 0 0-18-18a22 22 0 0 0-38 2a14 14 0 0 0-14 16Z`} fill="#FFF" opacity=".8" />)}
          {latar === "gunung" ? <>
            <path d="M-20 200L150 75l90 80 140-120 170 140 90-70 200 110Z" fill={w.jauh} />
            <path d="M348 63l32-28 36 30-20-6-16 12-14-11Z" fill="#FFFEF9" opacity=".8" />
            <path d="M0 175Q200 135 420 180T800 165V260H0Z" fill={w.dekat} />
            <path d="M0 215Q220 190 450 212T800 200V260H0Z" fill={w.air} />
            <path d="M0 245Q300 220 800 250V260H0Z" fill={w.tanah} />
            {[60, 95, 690, 735].map(x => <g key={x} fill={w.tanah}><rect x={x - 2} y="180" width="4" height="22" /><circle cx={x} cy="174" r="14" /></g>)}
          </> : <>
            <path d="M0 165Q180 100 400 160T800 140V260H0Z" fill={w.jauh} />
            <path d="M0 190Q240 145 480 195T800 180V260H0Z" fill={w.dekat} />
            <path d="M0 232Q300 200 800 230V260H0Z" fill={w.tanah} />
            {Array.from({ length: 14 }, (_, i) => {
              const x = 30 + i * 56, y = 190 + ((i * 29) % 38), c = ["#D7A6A0", "#E8C879", "#FFFEF9", "#C88D72", "#8B9BAA"][i % 5];
              return <g key={i}><path d={`M${x} ${y}V260`} stroke="#657458" strokeWidth="3" />{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx={x} cy={y - 10} rx="6" ry="11" fill={c} transform={`rotate(${a} ${x} ${y})`} />)}<circle cx={x} cy={y} r="5" fill="#E8B04B" /></g>;
            })}
          </>}
        </svg>
        <div className="absolute bottom-2 right-4"><Habi size={88} senang={senang} ekspresi={ekspresi} /></div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="text-sm">Pemandangan <select className={gaya} value={latar} onChange={e => pilih({ latar: e.target.value })}><option value="gunung">gunung</option><option value="bunga">bunga</option></select></label>
        <label className="text-sm">Suasana <select className={gaya} value={mode} onChange={e => pilih({ waktu: e.target.value })}>{["otomatis", "pagi", "siang", "sore", "malam"].map(o => <option key={o}>{o}</option>)}</select></label>
        <span role="status" className="text-sm">{galat}</span>
      </div>
    </header>
  );
}
