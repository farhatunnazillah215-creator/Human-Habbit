import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";

const isian = "min-h-11 w-full min-w-0 border border-emerald-200 bg-white px-3";
type Props = { tanggal: string; kategori: string[]; onSimpan: () => unknown };

export default function TambahCepat({ tanggal, kategori, onSimpan }: Props) {
  const kosong = { title: "", date: tanggal, start_time: "", category: "Personal", priority: "sedang" };
  const [f, setF] = useState(kosong);
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const ubah = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const [templat, setTemplat] = useState<{ id: string; title: string; start_time: string | null; category: string; priority: string }[]>([]);
  async function muatTemplat() {
    const { data } = await supabase!.from("task_templates").select("*").order("title");
    setTemplat(data ?? []);
  }
  useEffect(() => { void muatTemplat(); }, []);
  async function simpanTemplat() {
    if (!f.title.trim()) return setPesan("Isi nama aktivitas dulu.");
    const { error } = await supabase!.from("task_templates").upsert({ user_id: (await supabase!.auth.getUser()).data.user!.id, title: f.title.trim(), start_time: f.start_time || null, category: f.category, priority: f.priority }, { onConflict: "user_id,title" });
    setPesan(error ? "Gagal menyimpan template." : "Template tersimpan.");
    if (!error) await muatTemplat();
  }
  async function hapusTemplat(id: string) {
    const { error } = await supabase!.from("task_templates").delete().eq("id", id);
    if (error) setPesan("Gagal menghapus template."); else await muatTemplat();
  }
  async function simpan(e: FormEvent) {
    e.preventDefault();
    if (sibuk || !f.title.trim()) return;
    setSibuk(true);
    const { error } = await supabase!.from("tasks").insert({ ...f, title: f.title.trim(), start_time: f.start_time || null });
    if (error) setPesan("Gagal menyimpan. Isianmu masih ada.");
    else { setF(kosong); setPesan("Agenda tersimpan."); await onSimpan(); }
    setSibuk(false);
  }
  return (
    <form onSubmit={simpan} aria-label="Tambah cepat" className="kartu space-y-2">
      <div className="flex gap-2">
        <input aria-label="Nama aktivitas" placeholder="Mau melakukan apa?" maxLength={120} required className={isian} value={f.title} onChange={ubah("title")} />
        <button className="tombol shrink-0" disabled={sibuk}>Tambah</button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <input type="date" aria-label="Tanggal" required className={isian} value={f.date} onChange={ubah("date")} />
        <input type="time" aria-label="Waktu (opsional)" className={isian} value={f.start_time} onChange={ubah("start_time")} />
        <select aria-label="Kategori" className={isian} value={f.category} onChange={ubah("category")}>{kategori.map(k => <option key={k}>{k}</option>)}</select>
        <select aria-label="Prioritas" className={isian} value={f.priority} onChange={ubah("priority")}>{["rendah", "sedang", "tinggi"].map(p => <option key={p} value={p}>Prioritas {p}</option>)}</select>
      </div>
      <button type="button" className="min-h-11 text-sm underline" onClick={simpanTemplat}>Simpan sebagai template</button>
      {templat.length > 0 && <div className="flex flex-wrap gap-2" aria-label="Template aktivitas">{templat.map(t => <span key={t.id} className="flex items-center rounded-full bg-emerald-100 text-sm">
        <button type="button" className="min-h-11 pl-3 pr-1" onClick={() => { setF({ ...f, title: t.title, start_time: t.start_time?.slice(0, 5) ?? "", category: t.category, priority: t.priority }); setPesan("Template dipakai. Tekan Tambah untuk menyimpan."); }}>{t.title}</button>
        <button type="button" aria-label={`Hapus template ${t.title}`} className="min-h-11 min-w-9" onClick={() => hapusTemplat(t.id)}>×</button>
      </span>)}</div>}
      <p role="status" className="text-sm">{pesan}</p>
    </form>
  );
}
