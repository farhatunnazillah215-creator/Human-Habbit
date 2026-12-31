import Lembar from "./Lembar";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { pop } from "../lib/sound";

export type Bidang = { k: string; label: string; type?: string; opsi?: string[]; wajib?: boolean };
type Props = { tabel: string; bidang: Bidang[]; awal: () => Record<string, any>; item: (r: any) => ReactNode;
  cek?: (f: any) => string; atas?: (data: any[]) => ReactNode; saring?: (r: any) => boolean };
const isian = "min-h-12 w-full rounded-lg border border-sage bg-kertas px-3";

export default function Catatan({ tabel, bidang, awal, item, cek, atas, saring }: Props) {
  const kunci = `hh-draf-${useAuth().session?.user.id}-${tabel}`;
  const [draf] = useState(() => { try { return JSON.parse(localStorage.getItem(kunci) ?? "null"); } catch { return null; } });
  const [form, setForm] = useState<Record<string, any>>(draf?.form ?? awal());
  const [edit, setEdit] = useState<string | null>(draf?.edit ?? null);
  const [data, setData] = useState<any[]>([]);
  const [pesan, setPesan] = useState("Memuat…");
  const [buka, setBuka] = useState(false);

  function isi(f: Record<string, any>, id = edit) {
    setForm(f); setEdit(id);
    try { localStorage.setItem(kunci, JSON.stringify({ form: f, edit: id })); } catch { /* draf tidak tersimpan */ }
  }
  function bersihkan() {
    setForm(awal()); setEdit(null);
    try { localStorage.removeItem(kunci); } catch { /* abaikan */ }
  }
  async function ambil(info = "") {
    const semua: any[] = [];
    for (let i = 0; ; i += 1000) {
      const { data, error } = await supabase!.from(tabel).select("*").order("date", { ascending: false }).order("id").range(i, i + 999);
      if (error) return setPesan("Gagal memuat data.");
      semua.push(...data);
      if (data.length < 1000) break;
    }
    setData(semua); setPesan(info);
  }
  useEffect(() => { void ambil(); }, []);
  async function simpan(e: FormEvent) {
    e.preventDefault();
    const salah = cek?.(form);
    if (salah) return setPesan(salah);
    const baris = Object.fromEntries(bidang.map(b => [b.k, form[b.k] === "" && (b.type === "date" || b.type === "time") ? null : form[b.k]]));
    const q = supabase!.from(tabel);
    const { error } = edit ? await q.update(baris).eq("id", edit) : await q.insert(baris);
    if (error) return setPesan("Gagal menyimpan. Isianmu disimpan sebagai draf di perangkat ini.");
    bersihkan(); setBuka(false); pop(); void ambil("Tersimpan.");
  }
  async function hapus(id: string) {
    if (!window.confirm("Hapus catatan ini?")) return;
    const { error } = await supabase!.from(tabel).delete().eq("id", id);
    if (!error && edit === id) bersihkan();
    void ambil(error ? "Gagal menghapus." : "Dihapus.");
  }
  const tampil = saring ? data.filter(saring) : data;
  return (
    <div className="space-y-5">
      {atas?.(data)}
      <Lembar buka={buka} label="Tulis baru" onBuka={() => { setPesan(""); setBuka(true); }} onTutup={() => setBuka(false)}>
      <form onSubmit={simpan} className="space-y-3">
        <h2 className="text-xl">{edit ? "Ubah catatan" : "Tulis baru"}</h2>
        {bidang.map(b => {
          const p = { className: isian, required: b.wajib, value: form[b.k] ?? "", onChange: (e: { target: { value: string } }) => isi({ ...form, [b.k]: b.type === "number" && e.target.value !== "" ? Number(e.target.value) : e.target.value }) };
          return (
            <label key={b.k} className="block text-sm">{b.label}
              {b.opsi ? <select {...p}>{b.opsi.map(o => <option key={o}>{o}</option>)}</select> : b.type === "area" ? <textarea rows={4} {...p} /> : <input type={b.type ?? "text"} min={b.type === "number" ? 1 : undefined} {...p} />}
            </label>
          );
        })}
        <p role="alert" className="text-sm font-bold">{pesan}</p>
        <button className="tombol">Simpan</button>
        <button type="button" className="ml-4 min-h-11 underline" onClick={bersihkan}>Kosongkan</button>
      </form>
      </Lembar>
      <p role="status" className="text-sm font-bold">{pesan}</p>
      {!tampil.length && !pesan && <p className="kartu">Belum ada catatan untuk ditampilkan.</p>}
      {tampil.map(r => (
        <article key={r.id} className="kartu">
          {item(r)}
          <button className="mr-4 min-h-11 underline" onClick={() => { isi(Object.fromEntries(bidang.map(b => [b.k, b.type === "time" ? r[b.k]?.slice(0, 5) ?? "" : r[b.k] ?? ""])), r.id); setPesan(""); setBuka(true); }}>Ubah</button>
          <button className="min-h-11 underline" onClick={() => hapus(r.id)}>Hapus</button>
        </article>
      ))}
    </div>
  );
}
