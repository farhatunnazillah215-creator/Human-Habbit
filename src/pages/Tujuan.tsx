import Lembar from "../components/Lembar";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { pop } from "../lib/sound";
import { hariIni } from "../lib/waktu";

const KATEGORI = ["Pengembangan diri", "Pendidikan", "Karier", "Keuangan", "Spiritual", "Kesehatan", "Lainnya"];
const PERIODE = ["Harian", "Mingguan", "Bulanan", "Tahunan", "Jangka pendek", "Jangka panjang"];
const STATUS = ["berjalan", "tercapai", "ditunda", "dibatalkan"];
const kosong = () => ({ title: "", description: "", category: KATEGORI[0], period: PERIODE[0], start_date: hariIni(), target_date: "", progress: 0, status: "berjalan", notes: "", evaluation: "" });
const isian = "min-h-12 w-full rounded-lg border border-sage bg-kertas px-3";

export default function Tujuan() {
  const [data, setData] = useState<any[]>([]);
  const [form, setForm] = useState(kosong);
  const [edit, setEdit] = useState<string | null>(null);
  const [pesan, setPesan] = useState("Memuat…");
  const [buka, setBuka] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const tutup = () => { setBuka(false); if (edit) { setEdit(null); setForm(kosong()); } };
  async function ambil(info = "") {
    const { data, error } = await supabase!.from("goals").select("*").order("created_at", { ascending: false });
    if (error) return setPesan("Gagal memuat tujuan.");
    setData(data); setPesan(info);
  }
  useEffect(() => { void ambil(); }, []);
  async function simpan(e: FormEvent) {
    e.preventDefault();
    if (sibuk) return;
    if (!form.title.trim()) return setPesan("Judul belum diisi.");
    if (form.target_date && form.target_date < form.start_date) return setPesan("Tanggal target harus setelah tanggal mulai.");
    const isi = { ...form, target_date: form.target_date || null };
    setSibuk(true);
    const q = supabase!.from("goals");
    const { error } = edit ? await q.update(isi).eq("id", edit) : await q.insert(isi);
    setSibuk(false);
    if (error) return setPesan("Gagal menyimpan. Isianmu masih ada.");
    setBuka(false); setForm(kosong()); setEdit(null); pop(); void ambil("Tujuan tersimpan.");
  }
  async function progres(id: string, progress: number) {
    const { error } = await supabase!.from("goals").update({ progress }).eq("id", id);
    void ambil(error ? "Gagal menyimpan progres." : "Progres tersimpan.");
  }
  async function hapus(g: any) {
    if (!window.confirm(`Hapus "${g.title}"?`)) return;
    const { error } = await supabase!.from("goals").delete().eq("id", g.id);
    if (!error && edit === g.id) { setEdit(null); setForm(kosong()); }
    void ambil(error ? "Gagal menghapus." : "Tujuan dihapus.");
  }
  const bidang = (k: keyof ReturnType<typeof kosong>, label: string, type = "text") => (
    <label className="block text-sm">{label}<input type={type} required={k === "start_date"} className={isian} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} /></label>
  );
  const pilih = (k: "category" | "period" | "status", label: string, opsi: string[]) => (
    <label className="block text-sm">{label}<select className={isian} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })}>{opsi.map(o => <option key={o}>{o}</option>)}</select></label>
  );
  return (
    <div className="space-y-3">
      <h1 className="text-3xl">Rencana & Tujuan</h1>
      <p role="status" className="text-sm font-bold">{pesan}</p>
      {!data.length && !pesan && <p className="kartu">Belum ada tujuan. Tulis satu di bawah.</p>}
      {data.map(g => (
        <article key={g.id} className="kartu">
          <h2 className="text-xl">{g.title}</h2>
          <p className="text-sm">{g.category}. {g.period}. Status {g.status}. Mulai {g.start_date}{g.target_date ? `, target ${g.target_date}` : ""}.</p>
          {[g.description, g.notes && `Catatan: ${g.notes}`, g.evaluation && `Evaluasi: ${g.evaluation}`].filter(Boolean).map(t => <p key={t} className="whitespace-pre-wrap text-sm">{t}</p>)}
          <label className="block">Progres {g.progress}%<progress className="block w-full accent-zaitun" max={100} value={g.progress} />
            <input key={g.progress} type="range" className="w-full accent-zaitun" step={5} defaultValue={g.progress} onPointerUp={e => progres(g.id, Number(e.currentTarget.value))} onKeyUp={e => e.key !== "Tab" && progres(g.id, Number(e.currentTarget.value))} /></label>
          <button className="mr-4 min-h-11 underline" onClick={() => { setEdit(g.id); setPesan(""); setBuka(true); setForm({ title: g.title, description: g.description, category: g.category, period: g.period, start_date: g.start_date, target_date: g.target_date ?? "", progress: g.progress, status: g.status, notes: g.notes, evaluation: g.evaluation }); }}>Ubah</button>
          <button className="min-h-11 underline" onClick={() => hapus(g)}>Hapus</button>
        </article>
      ))}
      <Lembar buka={buka} label="Tambah tujuan" onBuka={() => { setPesan(""); setBuka(true); }} onTutup={tutup}>
      <form onSubmit={simpan} className="space-y-3">
        <h2 className="text-xl">{edit ? "Ubah tujuan" : "Tambah tujuan"}</h2>
        {bidang("title", "Judul")}{bidang("description", "Deskripsi")}
        {pilih("category", "Kategori", KATEGORI)}{pilih("period", "Jenis", PERIODE)}{pilih("status", "Status", STATUS)}
        {bidang("start_date", "Mulai", "date")}{bidang("target_date", "Target", "date")}
        {bidang("notes", "Catatan")}{bidang("evaluation", "Evaluasi: apa yang berjalan, apa yang perlu diubah?")}
        <button className="tombol" disabled={sibuk}>Simpan tujuan</button>
        {edit && <button type="button" className="ml-4 underline" onClick={tutup}>Batal</button>}
        <p className="text-sm font-bold">{pesan}</p>
      </form>
      </Lembar>
    </div>
  );
}
