import { useState } from "react";
import { bacaSuara, simpanSuara, pop, type Suara } from "../lib/sound";
export default function AturSuara() {
  const [s, setS] = useState(bacaSuara);
  const ubah = (baru: Suara) => { setS(baru); simpanSuara(baru); };
  return (
    <div className="kartu mt-4 space-y-3">
      <h2 className="text-xl">Suara</h2>
      <label className="flex min-h-12 items-center gap-3"><input type="checkbox" className="h-5 w-5 accent-zaitun" checked={s.aktif} onChange={e => ubah({ ...s, aktif: e.target.checked })} />Aktifkan suara</label>
      <label className="block">Volume<input type="range" className="w-full accent-zaitun" min={0} max={1} step={0.1} value={s.volume} onChange={e => ubah({ ...s, volume: Number(e.target.value) })} /></label>
      <button className="tombol" onClick={pop} disabled={!s.aktif}>Coba suara</button>
    </div>
  );
}
