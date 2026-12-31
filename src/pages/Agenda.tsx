import Lembar from "../components/Lembar";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { pop } from "../lib/sound";
import Habi from "../components/Habi";

type Tugas = { id: string; title: string; description: string; date: string; start_time: string | null; end_time: string | null; deadline: string | null; priority: string; category: string; status: string };
type Tampilan = "harian" | "mingguan" | "bulanan";
const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const hariIni = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
const keDate = (s: string) => new Date(s + "T00:00:00Z");
const iso = (d: Date) => d.toISOString().slice(0, 10);
const tambah = (s: string, n: number) => { const d = keDate(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const urutHari = (s: string) => (keDate(s).getUTCDay() + 6) % 7;
const tulis = (s: string) => new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(keDate(s));
const kosong = { title: "", description: "", start_time: "", end_time: "", deadline: "", priority: "sedang", category: "" };
const isian = "min-h-12 w-full rounded-lg border border-sage bg-kertas px-3";

function rentang(tgl: string, mode: Tampilan): string[] {
  if (mode === "harian") return [tgl];
  let awal = tgl, jumlah = 7;
  if (mode === "bulanan") {
    const d = keDate(tgl);
    awal = iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)));
    jumlah = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  } else awal = tambah(tgl, -urutHari(tgl));
  return Array.from({ length: jumlah }, (_, i) => tambah(awal, i));
}

export default function Agenda() {
  const [tgl, setTgl] = useState(hariIni);
  const [mode, setMode] = useState<Tampilan>("bulanan");
  const [data, setData] = useState<Tugas[]>([]);
  const [muat, setMuat] = useState(true);
  const [pesan, setPesan] = useState("");
  const [form, setForm] = useState(kosong);
  const [edit, setEdit] = useState<string | null>(null);
  const [ulang, setUlang] = useState<number[]>([]);
  const [sampai, setSampai] = useState("");
  const [saring, setSaring] = useState({ status: "", category: "" });
  const [sibuk, setSibuk] = useState(false);
  const [buka, setBuka] = useState(false);
  const tutup = () => { setBuka(false); if (edit) { setEdit(null); setForm(kosong); } };
  const hari = rentang(tgl, mode);
  const awal = hari[0], akhir = hari[hari.length - 1];

  const ambil = useCallback(async () => {
    const { data, error } = await supabase!.from("tasks").select("*").gte("date", awal).lte("date", akhir).order("date").order("start_time");
    if (error) setPesan("Gagal memuat tugas. Periksa koneksi dan tabel tasks.");
    else setData(data);
    setMuat(false);
  }, [awal, akhir]);
  useEffect(() => { void ambil(); }, [ambil]);

  async function simpan(e: FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return setPesan("Judul belum diisi.");
    if (form.start_time && form.end_time && form.end_time <= form.start_time) return setPesan("Jam selesai harus setelah jam mulai.");
    const isi = { ...form, date: tgl, start_time: form.start_time || null, end_time: form.end_time || null, deadline: form.deadline || null };
    let tanggal = [tgl];
    if (!edit && ulang.length) {
      if (!sampai || sampai < tgl || sampai > tambah(tgl, 90)) return setPesan("Isi batas pengulangan, paling lama 90 hari.");
      tanggal = [];
      for (let t = tgl; t <= sampai; t = tambah(t, 1)) if (ulang.includes(urutHari(t))) tanggal.push(t);
      if (!tanggal.length) return setPesan("Tidak ada hari yang cocok dalam rentang itu.");
    }
    setSibuk(true);
    const q = supabase!.from("tasks");
    const { error } = edit ? await q.update(isi).eq("id", edit) : await q.insert(tanggal.map(date => ({ ...isi, date })));
    setSibuk(false);
    if (error) return setPesan("Gagal menyimpan. Isianmu masih ada, coba lagi.");
    setForm(kosong); setEdit(null); setUlang([]); setBuka(false); setPesan("Tugas tersimpan."); pop(); void ambil();
  }
  async function status(t: Tugas, s: string) {
    const { error } = await supabase!.from("tasks").update({ status: s }).eq("id", t.id);
    if (error) return setPesan("Gagal mengubah status.");
    if (s === "selesai") pop();
    void ambil();
  }
  async function hapus(t: Tugas) {
    if (!window.confirm(`Hapus "${t.title}"?`)) return;
    const { error } = await supabase!.from("tasks").delete().eq("id", t.id);
    if (error) return setPesan("Gagal menghapus.");
    if (edit === t.id) { setEdit(null); setForm(kosong); }
    setPesan("Tugas dihapus."); void ambil();
  }
  function ubah(t: Tugas) {
    setTgl(t.date); setEdit(t.id); setUlang([]); setPesan(""); setBuka(true);
    setForm({ title: t.title, description: t.description, start_time: t.start_time?.slice(0, 5) ?? "", end_time: t.end_time?.slice(0, 5) ?? "", deadline: t.deadline ?? "", priority: t.priority, category: t.category });
  }
  const tampil = data.filter(t => (mode !== "bulanan" || t.date === tgl) && (!saring.status || t.status === saring.status) && (!saring.category || t.category === saring.category));
  const aktif = data.filter(t => t.date === tgl && t.status !== "batal");
  const beres = aktif.filter(t => t.status === "selesai").length;
  const bidang = (k: keyof typeof kosong, label: string, type = "text") => (
    <label className="block text-sm">{label}<input type={type} className={isian} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} /></label>
  );

  return (
    <div className="mt-6 space-y-5">
      <div className="kartu space-y-3">
        <div className="flex flex-wrap gap-2">
          {(["harian", "mingguan", "bulanan"] as const).map(m => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)} className={`min-h-11 rounded-lg px-4 capitalize ${mode === m ? "bg-sage/50 font-bold" : ""}`}>{m}</button>)}
        </div>
        <input type="date" aria-label="Pilih tanggal" className={isian} value={tgl} onChange={e => e.target.value && setTgl(e.target.value)} />
        {mode !== "harian" && <div className="grid grid-cols-7 gap-1 text-center">
          {HARI.map(h => <span key={h} className="text-xs">{h}</span>)}
          {Array.from({ length: urutHari(awal) }, (_, i) => <span key={i} />)}
          {hari.map(h => <button key={h} aria-label={tulis(h)} aria-pressed={h === tgl} onClick={() => setTgl(h)} className={`min-h-11 rounded-md ${h === tgl ? "bg-zaitun text-kertas" : h === hariIni() ? "bg-mentega/60" : ""}`}>{Number(h.slice(8))}{data.some(t => t.date === h) ? <span className="block text-xs leading-none">•</span> : null}</button>)}
        </div>}
      </div>

      <h2 className="text-2xl">{tulis(tgl)}</h2>
      {aktif.length > 0 && <label className="block text-sm">{beres} dari {aktif.length} tugas selesai<progress className="block w-full accent-zaitun" value={beres} max={aktif.length} /></label>}
      <p role="status" className="text-sm font-bold">{pesan}</p>

      <div className="flex gap-2">
        <select aria-label="Saring status" className={isian} value={saring.status} onChange={e => setSaring({ ...saring, status: e.target.value })}>
          <option value="">Semua status</option><option value="menunggu">Menunggu</option><option value="selesai">Selesai</option><option value="batal">Batal</option>
        </select>
        <select aria-label="Saring kategori" className={isian} value={saring.category} onChange={e => setSaring({ ...saring, category: e.target.value })}>
          <option value="">Semua kategori</option>
          {[...new Set([...data.map(t => t.category), saring.category].filter(Boolean))].map(c => <option key={c}>{c}</option>)}
        </select>
      </div>

      {muat ? <p>Memuat tugas…</p> : !tampil.length ? <div className="kartu flex items-center gap-3"><Habi size={64} /><p>Belum ada tugas untuk ditampilkan.</p></div> :
        tampil.map(t => (
          <article key={t.id} className="kartu border-l-4 border-l-mawar">
            <h3 className={`font-bold ${t.status !== "menunggu" ? "line-through opacity-60" : ""}`}>{t.title}</h3>
            <p className="text-sm">{mode === "mingguan" && `${tulis(t.date)}. `}{t.start_time && `Pukul ${t.start_time.slice(0, 5)}${t.end_time ? "–" + t.end_time.slice(0, 5) : ""}. `}Prioritas {t.priority}. {t.category && `Kategori ${t.category}. `}{t.deadline && `Tenggat ${tulis(t.deadline)}.`}</p>
            {t.description && <p className="whitespace-pre-wrap text-sm">{t.description}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-4">
              <select aria-label={`Status ${t.title}`} className="min-h-11 rounded-lg border border-sage bg-kertas px-2" value={t.status} onChange={e => status(t, e.target.value)}><option value="menunggu">Menunggu</option><option value="selesai">Selesai</option><option value="batal">Batal</option></select>
              <button className="min-h-11 underline" onClick={() => ubah(t)}>Ubah</button>
              <button className="min-h-11 underline" onClick={() => hapus(t)}>Hapus</button>
            </div>
          </article>
        ))}

      <Lembar buka={buka} label="Tambah tugas" onBuka={() => { setPesan(""); setBuka(true); }} onTutup={tutup}>
      <form onSubmit={simpan} className="space-y-3">
        <h2 className="text-xl">{edit ? "Ubah tugas" : "Tambah tugas"}</h2>
        <p className="text-sm">{tulis(tgl)}</p>
        {bidang("title", "Judul")}
        <label className="block text-sm">Deskripsi<textarea className={isian} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
        <div className="grid grid-cols-2 gap-3">{bidang("start_time", "Mulai", "time")}{bidang("end_time", "Selesai", "time")}{bidang("deadline", "Tenggat", "date")}{bidang("category", "Kategori")}</div>
        <label className="block text-sm">Prioritas<select className={isian} value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}><option value="rendah">Rendah</option><option value="sedang">Sedang</option><option value="tinggi">Tinggi</option></select></label>
        {!edit && <fieldset><legend className="text-sm">Ulangi pada hari (kosongkan jika sekali saja)</legend>
          <div className="flex flex-wrap gap-3">{HARI.map((h, i) => <label key={h} className="flex min-h-11 items-center gap-1"><input type="checkbox" checked={ulang.includes(i)} onChange={() => setUlang(ulang.includes(i) ? ulang.filter(x => x !== i) : [...ulang, i])} />{h}</label>)}</div>
          {ulang.length > 0 && <label className="block text-sm">Sampai tanggal<input type="date" className={isian} value={sampai} onChange={e => setSampai(e.target.value)} /></label>}
        </fieldset>}
        <button className="tombol" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan tugas"}</button>
        {edit && <button type="button" className="ml-4 min-h-11 underline" onClick={tutup}>Batal ubah</button>}
        <p className="text-sm font-bold">{pesan}</p>
      </form>
      </Lembar>
    </div>
  );
}
