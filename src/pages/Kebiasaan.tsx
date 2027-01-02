import Taman from "../components/Taman";
import Lembar from "../components/Lembar";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { pop } from "../lib/sound";
import { hariIni } from "../lib/waktu";

const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const tambah = (s: string, n: number) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const urut = (s: string) => (new Date(s + "T00:00:00Z").getUTCDay() + 6) % 7;
const kosong = () => ({ name: "", description: "", category: "", icon: "🌱", color: "#657458", days: [0, 1, 2, 3, 4, 5, 6], start_date: hariIni(), target_date: "", measure_type: "cek", target: 1, unit: "" });
const KATEGORI = ["Spiritual Growth", "Intellectual Growth", "Physical Health", "Emotional Growth", "Social Growth", "Creativity & Skills"];
const isian = "min-h-12 w-full rounded-lg border border-sage bg-kertas px-3";
export const jadwal = (h: any, t: string) => h.days.includes(urut(t)) && t >= h.start_date && (!h.target_date || t <= h.target_date);

export function hitung(h: any, selesai: Set<string>, dari: string = h.start_date, sampai: string = hariIni()) {
  let total = 0, beres = 0, kini = 0, terpanjang = 0;
  const now = hariIni(), mingguan = h.measure_type === "mingguan";
  const awal = dari > h.start_date ? dari : h.start_date;
  const catat = (ok: boolean) => { if (ok) terpanjang = Math.max(terpanjang, ++kini); else kini = 0; };
  if (mingguan) {
    // Dinilai per minggu. Minggu berjalan atau terpotong hanya menambah yang sudah dilakukan.
    for (let m = tambah(awal, -urut(awal)); m <= sampai; m = tambah(m, 7)) {
      const n = Math.min(h.target, HARI.filter((_, i) => { const t = tambah(m, i); return t >= awal && t <= sampai && selesai.has(t); }).length);
      const penuh = m >= awal && tambah(m, 6) < now && tambah(m, 6) <= sampai;
      total += penuh ? h.target : n; beres += n;
      if (penuh || n >= h.target) catat(n >= h.target);
    }
  } else for (let t = awal; t <= sampai; t = tambah(t, 1)) {
    const ok = selesai.has(t);
    if (!jadwal(h, t) || (!ok && t === now)) continue;
    total++; if (ok) beres++; catat(ok);
  }
  return { persen: total ? Math.round((beres / total) * 100) : 0, kini, terpanjang, total, beres };
}

export default function Kebiasaan() {
  const [data, setData] = useState<any[]>([]);
  const [logs, setLogs] = useState<{ habit_id: string; date: string; value: number | null; done: boolean }[]>([]);
  const [hapus, setHapus] = useState("");
  const [tgl, setTgl] = useState(hariIni);
  const [form, setForm] = useState(kosong);
  const [edit, setEdit] = useState<string | null>(null);
  const [arsip, setArsip] = useState(false);
  const [pesan, setPesan] = useState("Memuat…");
  const [buka, setBuka] = useState(() => new URLSearchParams(window.location.search).has("tambah"));
  const [sibuk, setSibuk] = useState(false);
  const tutup = () => { setBuka(false); if (edit) { setEdit(null); setForm(kosong()); } };

  async function ambil(info = "") {
    const h = await supabase!.from("habits").select("*").order("created_at");
    const semua: typeof logs = [];
    for (let i = 0; ; i += 1000) {
      const { data, error } = await supabase!.from("habit_logs").select("habit_id,date,value,done").order("date").order("id").range(i, i + 999);
      if (error) return setPesan("Gagal memuat riwayat.");
      semua.push(...data);
      if (data.length < 1000) break;
    }
    if (h.error) return setPesan("Gagal memuat kebiasaan.");
    setData(h.data); setLogs(semua); setPesan(info);
  }
  useEffect(() => { void ambil(); }, []);

  async function centang(id: string, date: string, sudah: boolean) {
    const q = supabase!.from("habit_logs");
    const { error } = sudah ? await q.delete().eq("habit_id", id).eq("date", date) : await q.upsert({ habit_id: id, date, done: true }, { onConflict: "habit_id,date" });
    if (!error && !sudah) pop();
    void ambil(error ? "Gagal menyimpan centang." : "");
  }
  async function isiNilai(h: any, value: number) {
    if (!Number.isInteger(value) || value < 0) return;
    const { error } = await supabase!.from("habit_logs").upsert({ habit_id: h.id, date: tgl, value, done: value >= h.target }, { onConflict: "habit_id,date" });
    if (!error && value >= h.target) pop();
    void ambil(error ? "Gagal menyimpan. Pastikan 011_habit_garden.sql sudah dijalankan." : "");
  }
  async function buang(id: string) {
    const { error } = await supabase!.from("habits").delete().eq("id", id);
    setHapus(""); void ambil(error ? "Gagal menghapus." : "Kebiasaan dihapus.");
  }
  async function simpan(e: FormEvent) {
    e.preventDefault();
    if (sibuk) return;
    if (!form.name.trim() || !form.days.length) return setPesan("Isi nama dan pilih minimal satu hari.");
    if (form.target_date && form.target_date < form.start_date) return setPesan("Target harus setelah tanggal mulai.");
    const isi = { ...form, target_date: form.target_date || null };
    setSibuk(true);
    const q = supabase!.from("habits");
    const { error } = edit ? await q.update(isi).eq("id", edit) : await q.insert(isi);
    setSibuk(false);
    if (error) return setPesan("Gagal menyimpan. Isianmu masih ada.");
    setBuka(false); setForm(kosong()); setEdit(null); void ambil("Kebiasaan tersimpan.");
  }
  async function arsipkan(h: any) {
    const { error } = await supabase!.from("habits").update({ archived: !h.archived }).eq("id", h.id);
    void ambil(error ? "Gagal mengarsipkan." : h.archived ? "Diaktifkan lagi." : "Diarsipkan, riwayat tetap ada.");
  }
  const bidang = (k: "name" | "description" | "category" | "icon" | "color" | "start_date" | "target_date", label: string, type = "text") => (
    <label className="block text-sm">{label}<input type={type} required={k === "start_date"} className={isian} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} /></label>
  );
  const awalBulan = tgl.slice(0, 8) + "01";
  const bulan = Array.from({ length: 31 }, (_, i) => tambah(awalBulan, i)).filter(t => t.slice(0, 7) === tgl.slice(0, 7));
  const minggu = HARI.map((_, i) => tambah(tgl, i - urut(tgl)));
  const tampil = data.filter(h => h.archived === arsip);

  return (
    <div className="space-y-3">
      <h1 className="text-3xl">Kebiasaan</h1>
      <Taman habits={data} logs={logs.filter(l => l.done)} />
      <input type="date" aria-label="Pilih tanggal" className={isian} value={tgl} onChange={e => e.target.value && setTgl(e.target.value)} />
      <button className="min-h-11 underline" onClick={() => setArsip(!arsip)}>{arsip ? "Lihat yang aktif" : "Lihat arsip"}</button>
      <p role="status" className="text-sm font-bold">{pesan}</p>
      {!tampil.length && !pesan && <p className="kartu">{arsip ? "Arsip kosong." : "Belum ada kebiasaan. Tanam satu di bawah."}</p>}
      {tampil.map(h => {
        const selesai = new Set(logs.filter(l => l.habit_id === h.id && l.done).map(l => l.date));
        const s = hitung(h, selesai);
        const sel = (t: string) => (
          <button key={t} aria-label={`${h.name} ${t}`} aria-pressed={selesai.has(t)} disabled={arsip || h.measure_type === "angka" || h.measure_type === "durasi" || t > hariIni() || (!jadwal(h, t) && !selesai.has(t))} onClick={() => centang(h.id, t, selesai.has(t))}
            className="centang min-h-11 rounded-xl border border-sage/50 text-sm disabled:opacity-30" style={selesai.has(t) ? { background: h.color, color: "#fff" } : undefined}>{Number(t.slice(8))}{selesai.has(t) && " ✓"}</button>
        );
        return (
          <article key={h.id} className="kartu space-y-2" style={{ borderLeft: `6px solid ${h.color}` }}>
            <h2 className="text-xl">{h.icon} {h.name}</h2>
            <p className="text-sm">{[h.category, h.description].filter(Boolean).join(". ")}</p>
            <p className="text-sm">Konsistensi {s.persen}%, {selesai.size} hari berhasil. Runtutan terpanjang {s.terpanjang} {h.measure_type === "mingguan" ? "minggu" : "kali"}.</p>
            {h.measure_type === "mingguan" && <p className="text-sm">Minggu ini {minggu.filter(t => selesai.has(t)).length} dari {h.target} kali.</p>}
            {(h.measure_type === "angka" || h.measure_type === "durasi") && !arsip && tgl <= hariIni() && jadwal(h, tgl) && <label className="block text-sm">Capaian {tgl} (target {h.target} {h.measure_type === "durasi" ? "menit" : h.unit})
              <input key={tgl} type="number" min={0} className={isian} defaultValue={logs.find(l => l.habit_id === h.id && l.date === tgl)?.value ?? ""} onBlur={e => e.target.value !== "" && isiNilai(h, Number(e.target.value))} /></label>}
            <div className="grid grid-cols-7 gap-1 text-center text-xs">{HARI.map(x => <span key={x}>{x}</span>)}{minggu.map(sel)}</div>
            <details><summary className="min-h-11 cursor-pointer">Kalender bulan {tgl.slice(0, 7)}</summary>
              <div className="grid grid-cols-7 gap-1">{Array.from({ length: urut(awalBulan) }, (_, i) => <span key={i} />)}{bulan.map(sel)}</div>
            </details>
            <button className="mr-4 min-h-11 underline" onClick={() => { setEdit(h.id); setPesan(""); setBuka(true); setForm({ name: h.name, description: h.description, category: h.category, icon: h.icon, color: h.color, days: h.days, start_date: h.start_date, target_date: h.target_date ?? "", measure_type: h.measure_type, target: h.target, unit: h.unit }); }}>Ubah</button>
            <button className="min-h-11 underline" onClick={() => arsipkan(h)}>{h.archived ? "Aktifkan lagi" : "Arsipkan"}</button>
            <button className="ml-4 min-h-11 underline" onClick={() => hapus === h.id ? buang(h.id) : setHapus(h.id)}>{hapus === h.id ? "Ketuk lagi: hapus beserta riwayat" : "Hapus"}</button>
          </article>
        );
      })}
      <Lembar buka={buka} label="Tambah kebiasaan" onBuka={() => { setPesan(""); setBuka(true); }} onTutup={tutup}>
      <form onSubmit={simpan} className="space-y-3">
        <h2 className="text-xl">{edit ? "Ubah kebiasaan" : "Tambah kebiasaan"}</h2>
        {bidang("name", "Nama")}{bidang("description", "Deskripsi")}<label className="block text-sm">Kategori<select className={isian} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}><option value="">Tanpa kategori</option>{[...new Set([...KATEGORI, form.category].filter(Boolean))].map(k => <option key={k}>{k}</option>)}</select></label>
        <label className="block text-sm">Tipe pengukuran<select className={isian} value={form.measure_type} onChange={e => setForm({ ...form, measure_type: e.target.value })}><option value="cek">Checklist</option><option value="angka">Angka</option><option value="durasi">Durasi (menit)</option><option value="mingguan">Beberapa kali seminggu</option></select></label>
        {form.measure_type !== "cek" && <label className="block text-sm">Target {form.measure_type === "mingguan" ? "kali per minggu" : ""}<input type="number" required min={1} max={form.measure_type === "mingguan" ? 7 : 100000} className={isian} value={form.target} onChange={e => setForm({ ...form, target: Number(e.target.value) })} /></label>}
        {form.measure_type === "angka" && <label className="block text-sm">Satuan (misal halaman)<input className={isian} value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} /></label>}{bidang("icon", "Ikon (emoji)")}{bidang("color", "Warna", "color")}
        <fieldset><legend className="text-sm">Hari yang dipantau</legend>
          <div className="flex flex-wrap gap-3">{HARI.map((x, i) => <label key={x} className="flex min-h-11 items-center gap-1"><input type="checkbox" checked={form.days.includes(i)} onChange={() => setForm({ ...form, days: form.days.includes(i) ? form.days.filter(d => d !== i) : [...form.days, i] })} />{x}</label>)}</div>
        </fieldset>
        {bidang("start_date", "Mulai", "date")}{bidang("target_date", "Tanggal selesai (opsional)", "date")}
        <button className="tombol" disabled={sibuk}>Simpan kebiasaan</button>
        {edit && <button type="button" className="ml-4 underline" onClick={tutup}>Batal</button>}
        <p className="text-sm font-bold">{pesan}</p>
      </form>
      </Lembar>
    </div>
  );
}
