import { useState } from "react";
import Catatan from "../components/Catatan";
import Refleksi from "../components/Refleksi";
import { hariIni, tambah, urut } from "../lib/waktu";

const MOOD = ["Senang", "Tenang", "Bersyukur", "Lelah", "Sedih", "Cemas", "Termotivasi", "Lainnya"];
const JENIS = ["Harian", "Bebas", "Syukur", "Refleksi"];

export default function Jurnal() {
  const [cari, setCari] = useState("");
  const [tgl, setTgl] = useState("");
  const [bulan, setBulan] = useState(hariIni().slice(0, 7));
  const awal = bulan + "-01";
  const hari = Array.from({ length: 31 }, (_, i) => tambah(awal, i)).filter(t => t.startsWith(bulan));
  return (<><h1 className="mb-4 text-3xl">Jurnalku</h1>
    <details className="mb-3" open={new URLSearchParams(window.location.search).has("refleksi")}>
      <summary className="kartu min-h-11 cursor-pointer font-bold">Evaluasi dan refleksi</summary>
      <div className="mt-2"><Refleksi /></div>
    </details>
    <Catatan tabel="journal_entries"
      awal={() => ({ date: hariIni(), type: JENIS[0], title: "", mood: MOOD[1], content: "", tags: "", achievements: "", lessons: "", improvements: "" })}
      bidang={[{ k: "date", label: "Tanggal", type: "date", wajib: true }, { k: "type", label: "Jenis", opsi: JENIS }, { k: "title", label: "Judul", wajib: true }, { k: "mood", label: "Suasana hati", opsi: MOOD }, { k: "content", label: "Ceritakan", type: "area" }, { k: "tags", label: "Tag (pisahkan dengan koma)" }, { k: "achievements", label: "Pencapaian" }, { k: "lessons", label: "Pelajaran" }, { k: "improvements", label: "Yang ingin diperbaiki" }]}
      saring={r => (!tgl || r.date === tgl) && [r.title, r.content, r.tags, r.achievements, r.lessons, r.improvements].join(" ").toLowerCase().includes(cari.toLowerCase())}
      atas={data => (
        <div className="kartu space-y-2">
          <input aria-label="Cari jurnal" placeholder="Cari judul, isi, atau tag" className="min-h-12 w-full rounded-lg border border-sage px-3" value={cari} onChange={e => setCari(e.target.value)} />
          <input type="month" aria-label="Bulan" className="min-h-12 w-full rounded-lg border border-sage px-3" value={bulan} onChange={e => { if (e.target.value) { setBulan(e.target.value); setTgl(""); } }} />
          <div className="grid grid-cols-7 gap-1">{Array.from({ length: urut(awal) }, (_, i) => <span key={i} />)}
            {hari.map(h => <button key={h} aria-pressed={h === tgl} onClick={() => setTgl(h === tgl ? "" : h)} className={`min-h-11 rounded-md ${h === tgl ? "bg-zaitun text-kertas" : data.some(r => r.date === h) ? "bg-mawar/40" : ""}`}>{Number(h.slice(8))}</button>)}
          </div>
        </div>
      )}
      item={r => <><h3 className="font-judul text-xl">{r.title}</h3><p className="text-sm">{r.date}. {r.type}. {r.mood}. {r.tags}</p><p className="whitespace-pre-wrap">{r.content}</p>
        {[["Pencapaian", r.achievements], ["Pelajaran", r.lessons], ["Perbaikan", r.improvements]].map(([l, v]) => v && <p key={l} className="text-sm">{l}: {v}</p>)}</>} />
  </>);
}
