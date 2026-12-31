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
  // Draf tulisan baru dan draf ubahan disimpan terpisah supaya tidak saling menimpa.
  const kunciUbah = kunci + "-ubah";
  const baca = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? "null"); } catch { return null; } };
  const buang = (k: string) => { try { localStorage.removeItem(k); } catch { /* abaikan */ } };
  const [form, setForm] = useState<Record<string, any>>(awal);
  const [edit, setEdit] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [pesan, setPesan] = useState("Memuat…");
  const [buka, setBuka] = useState(false);

  function isi(f: Record<string, any>) {
    setForm(f);
    try { localStorage.setItem(edit ? kunciUbah : kunci, JSON.stringify({ form: f, edit })); } catch { /* draf tidak tersimpan */ }
  }
  function bersihkan() {
    buang(edit ? kunciUbah : kunci);
    setForm(awal()); setEdit(null);
  }
  function tulisBaru() {
    const draf = baca(kunci);
    setForm(draf && !draf.edit ? draf.form : awal()); setEdit(null); setPesan(""); setBuka(true);
  }
  function ubah(r: any) {
    const draf = baca(kunciUbah);
    const lanjut = draf?.edit === r.id;
    setForm(lanjut ? draf.form : Object.fromEntries(bidang.map(b => [b.k, b.type === "time" ? r[b.k]?.slice(0, 5) ?? "" : r[b.k] ?? ""])));
    setEdit(r.id); setPesan(lanjut ? "Melanjutkan ubahan yang belum disimpan." : ""); setBuka(true);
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
    if (sibuk) return;
    const salah = cek?.(form);
    if (salah) return setPesan(salah);
    const baris = Object.fromEntries(bidang.map(b => [b.k, form[b.k] === "" && (b.type === "date" || b.type === "time") ? null : form[b.k]]));
    setSibuk(true);
    const q = supabase!.from(tabel);
    const { error } = edit ? await q.update(baris).eq("id", edit) : await q.insert(baris);
    setSibuk(false);
    if (error) return setPesan("Gagal menyimpan. Isianmu disimpan sebagai draf di perangkat ini.");
    bersihkan(); setBuka(false); pop(); void ambil("Tersimpan.");
  }
  async function hapus(id: string) {
    if (!window.confirm("Hapus catatan ini?")) return;
    const { error } = await supabase!.from(tabel).delete().eq("id", id);
    if (!error && baca(kunciUbah)?.edit === id) buang(kunciUbah);
    void ambil(error ? "Gagal menghapus." : "Dihapus.");
  }
  const tampil = saring ? data.filter(saring) : data;
  return (
    <div className="space-y-3">
      {atas?.(data)}
      <Lembar buka={buka} label="Tulis baru" onBuka={tulisBaru} onTutup={() => setBuka(false)}>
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
        <button className="tombol" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan"}</button>
        <button type="button" className="ml-4 min-h-11 underline" onClick={() => { bersihkan(); if (edit) setBuka(false); }}>{edit ? "Batal ubah" : "Kosongkan"}</button>
      </form>
      </Lembar>
      <p role="status" className="text-sm font-bold">{pesan}</p>
      {!tampil.length && !pesan && <p className="kartu">Belum ada catatan untuk ditampilkan.</p>}
      {tampil.map(r => (
        <article key={r.id} className="kartu">
          {item(r)}
          <button className="mr-4 min-h-11 underline" onClick={() => ubah(r)}>Ubah</button>
          <button className="min-h-11 underline" onClick={() => hapus(r.id)}>Hapus</button>
        </article>
      ))}
    </div>
  );
}
