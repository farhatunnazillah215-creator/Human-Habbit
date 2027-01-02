import { useState, type FormEvent } from "react";
import { Paperclip, Trash2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { tambah, urut } from "../../lib/waktu";
import { KATEGORI, jam, type Agenda, type Lampiran } from "../../lib/agenda";
import Dialog from "./Dialog";

const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const isian = "min-h-12 w-full rounded-xl border border-emerald-200 bg-white px-3";
const angka = (s: string) => (s === "" ? null : Number(s));
const TIPE = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

type Props = { awal: Agenda | null; tanggal: string; userId: string; kategori: Record<string, string>;
  onTutup: () => void; onSimpan: () => void; onKategori: () => void };

export default function FormAgenda({ awal, tanggal, userId, kategori, onTutup, onSimpan, onKategori }: Props) {
  const [f, setF] = useState({
    title: awal?.title ?? "", description: awal?.description ?? "", date: awal?.date ?? tanggal, start_time: jam(awal?.start_time ?? null), end_time: jam(awal?.end_time ?? null),
    deadline: awal?.deadline ?? "", priority: awal?.priority ?? "sedang", category: awal?.category ?? "Personal",
    remind: awal?.remind_minutes?.toString() ?? "", estimate: awal?.estimate_minutes?.toString() ?? "", actual: awal?.actual_minutes?.toString() ?? "",
  });
  const [sub, setSub] = useState(awal?.subtasks ?? []);
  const [subBaru, setSubBaru] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [lampiran, setLampiran] = useState<Lampiran[]>(awal?.attachments ?? []);
  const [ulang, setUlang] = useState<number[]>([]);
  const [sampai, setSampai] = useState("");
  const [kat, setKat] = useState<{ name: string; color: string } | null>(null);
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const ubah = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  function tambahSub() {
    if (!subBaru.trim()) return;
    setSub([...sub, { t: subBaru.trim(), d: false }]); setSubBaru("");
  }
  async function simpanKategori() {
    const name = kat!.name.trim();
    if (!name) return setPesan("Nama kategori belum diisi.");
    if (Object.keys(kategori).some(k => k.toLowerCase() === name.toLowerCase())) return setPesan("Kategori itu sudah ada.");
    const { error } = await supabase!.from("task_categories").insert({ name, color: kat!.color });
    if (error) return setPesan("Gagal menambah kategori.");
    setF({ ...f, category: name }); setKat(null); setPesan(""); onKategori();
  }
  async function simpan(e: FormEvent) {
    e.preventDefault();
    if (sibuk) return;
    if (!f.title.trim()) return setPesan("Nama aktivitas belum diisi.");
    if (f.end_time && !f.start_time) return setPesan("Isi jam mulai dulu.");
    if (f.end_time && f.end_time <= f.start_time) return setPesan("Jam selesai harus setelah jam mulai.");
    if (f.remind !== "" && !f.start_time) return setPesan("Pengingat membutuhkan jam mulai.");
    if (file && (!TIPE.includes(file.type) || file.size > 5 * 1024 * 1024)) return setPesan("Lampiran harus gambar (JPG, PNG, WebP) atau PDF, maksimal 5 MB.");
    let tanggalan = [f.date];
    if (!awal && ulang.length) {
      if (!sampai || sampai < f.date || sampai > tambah(f.date, 90)) return setPesan("Isi batas pengulangan, paling lama 90 hari.");
      tanggalan = [];
      for (let t = f.date; t <= sampai; t = tambah(t, 1)) if (ulang.includes(urut(t))) tanggalan.push(t);
      if (!tanggalan.length) return setPesan("Tidak ada hari yang cocok dalam rentang itu.");
    }
    setSibuk(true); setPesan("");
    const isi = {
      title: f.title.trim(), description: f.description.trim(), date: f.date, start_time: f.start_time || null, end_time: f.end_time || null, deadline: f.deadline || null,
      priority: f.priority, category: f.category, remind_minutes: angka(f.remind), estimate_minutes: angka(f.estimate), subtasks: sub, actual_minutes: angka(f.actual),
    };
    let berkas: Lampiran | null = null;
    if (file) {
      const path = `${userId}/${crypto.randomUUID()}.${file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "") || "bin"}`;
      const { error } = await supabase!.storage.from("lampiran").upload(path, file, { contentType: file.type });
      if (error) { setSibuk(false); return setPesan("Gagal mengunggah lampiran. Isianmu masih ada."); }
      berkas = { path, name: file.name.slice(0, 100) };
    }
    const semua = berkas ? [...lampiran, berkas] : lampiran;
    const q = supabase!.from("tasks");
    const series = tanggalan.length > 1 ? crypto.randomUUID() : null;
    // Lampiran seri baru hanya ditempel pada agenda pertama.
    const { error } = awal
      ? await q.update({ ...isi, attachments: semua }).eq("id", awal.id)
      : await q.insert(tanggalan.map((date, i) => ({ ...isi, date, series_id: series, attachments: i === 0 ? semua : [] })));
    if (error) {
      if (berkas) await supabase!.storage.from("lampiran").remove([berkas.path]);
      setSibuk(false); return setPesan("Gagal menyimpan. Isianmu masih ada, coba lagi.");
    }
    const dibuang = (awal?.attachments ?? []).filter(a => !semua.some(x => x.path === a.path)).map(a => a.path);
    if (dibuang.length) await supabase!.storage.from("lampiran").remove(dibuang);
    onSimpan();
  }
  const bidang = (k: keyof typeof f, label: string, type = "text", lain: object = {}) => (
    <label className="block text-sm font-bold">{label}<input type={type} className={`${isian} font-normal`} value={f[k]} onChange={ubah(k)} {...lain} /></label>
  );
  const pilihanKategori = f.category && !(f.category in kategori) ? [...Object.keys(kategori), f.category] : Object.keys(kategori);

  return (
    <Dialog judul={awal ? "Ubah agenda" : "Tambah agenda"} onTutup={onTutup}>
      <form onSubmit={simpan} className="space-y-3">
        {bidang("title", "Nama aktivitas", "text", { maxLength: 120, required: true })}
        {bidang("date", "Tanggal", "date", { required: true })}
        <div className="grid grid-cols-2 gap-3">{bidang("start_time", "Jam mulai", "time")}{bidang("end_time", "Jam selesai", "time")}</div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-bold">Kategori<select className={`${isian} font-normal`} value={f.category} onChange={ubah("category")}><option value="">Tanpa kategori</option>{pilihanKategori.map(k => <option key={k}>{k}</option>)}</select></label>
          <label className="block text-sm font-bold">Prioritas<select className={`${isian} font-normal`} value={f.priority} onChange={ubah("priority")}><option value="rendah">Rendah</option><option value="sedang">Sedang</option><option value="tinggi">Tinggi</option></select></label>
        </div>
        {kat ? (
          <div className="flex flex-wrap items-center gap-2">
            <input aria-label="Nama kategori baru" placeholder="Nama kategori" maxLength={30} className={`${isian} flex-1`} value={kat.name} onChange={e => setKat({ ...kat, name: e.target.value })} />
            <input aria-label="Warna kategori" type="color" className="h-11 w-14" value={kat.color} onChange={e => setKat({ ...kat, color: e.target.value })} />
            <button type="button" className="min-h-11 underline" onClick={simpanKategori}>Simpan kategori</button>
          </div>
        ) : <button type="button" className="min-h-11 text-sm underline" onClick={() => setKat({ name: "", color: "#ddd6fe" })}>+ Kategori sendiri</button>}
        <label className="block text-sm font-bold">Deskripsi atau catatan<textarea rows={3} maxLength={2000} className={`${isian} py-2 font-normal`} value={f.description} onChange={ubah("description")} /></label>
        <fieldset className="space-y-2"><legend className="text-sm font-bold">Subtask</legend>
          {sub.map((s, i) => <div key={i} className="flex items-center justify-between gap-2"><span className="min-w-0 break-words">{s.t}</span><button type="button" aria-label={`Hapus subtask ${s.t}`} className="grid h-11 w-11 shrink-0 place-items-center" onClick={() => setSub(sub.filter((_, j) => j !== i))}><Trash2 size={18} /></button></div>)}
          <div className="flex gap-2"><input aria-label="Subtask baru" maxLength={120} className={isian} value={subBaru} onChange={e => setSubBaru(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); tambahSub(); } }} /><button type="button" className="min-h-11 shrink-0 underline" onClick={tambahSub}>Tambah</button></div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          {bidang("estimate", "Estimasi (menit)", "number", { min: 1, max: 1440 })}
          {bidang("actual", "Realisasi (menit)", "number", { min: 0, max: 1440 })}
          {bidang("deadline", "Tenggat", "date")}
          <label className="block text-sm font-bold">Pengingat<select className={`${isian} font-normal`} value={f.remind} onChange={ubah("remind")}><option value="">Tidak ada</option><option value="0">Saat mulai</option><option value="10">10 menit sebelum</option><option value="30">30 menit sebelum</option><option value="60">1 jam sebelum</option></select></label>
        </div>
        {f.remind !== "" && <p className="text-xs">Pengingat hanya muncul selama Human Habbit terbuka.</p>}
        <fieldset><legend className="text-sm font-bold">Lampiran</legend>
          {lampiran.map(a => <div key={a.path} className="flex items-center justify-between gap-2 text-sm"><span className="flex min-w-0 items-center gap-1 break-all"><Paperclip size={14} />{a.name}</span><button type="button" className="min-h-11 shrink-0 underline" onClick={() => setLampiran(lampiran.filter(x => x.path !== a.path))}>Lepas</button></div>)}
          <input type="file" aria-label="Lampiran baru" accept={TIPE.join(",")} className="block w-full text-sm" onChange={e => setFile(e.target.files?.[0] ?? null)} />
        </fieldset>
        {!awal && <fieldset><legend className="text-sm font-bold">Ulangi pada hari (kosongkan jika sekali saja)</legend>
          <div className="flex flex-wrap gap-3">{HARI.map((h, i) => <label key={h} className="flex min-h-11 items-center gap-1"><input type="checkbox" checked={ulang.includes(i)} onChange={() => setUlang(ulang.includes(i) ? ulang.filter(x => x !== i) : [...ulang, i])} />{h}</label>)}</div>
          {ulang.length > 0 && <label className="block text-sm">Sampai tanggal<input type="date" className={isian} value={sampai} onChange={e => setSampai(e.target.value)} /></label>}
        </fieldset>}
        <p role="alert" className="text-sm font-bold text-rose-700">{pesan}</p>
        <button className="tombol w-full" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan agenda"}</button>
      </form>
    </Dialog>
  );
}
export const warnaKategori = (nama: string, kategori: Record<string, string>) => kategori[nama] ?? KATEGORI.Lainnya;
