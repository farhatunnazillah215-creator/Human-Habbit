import Lembar from "../components/Lembar";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { pop } from "../lib/sound";
import { hariIni } from "../lib/waktu";

const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const tambah = (s: string, n: number) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const urut = (s: string) => (new Date(s + "T00:00:00Z").getUTCDay() + 6) % 7;
const kosong = () => ({ name: "", description: "", category: "", icon: "🌱", color: "#657458", days: [0, 1, 2, 3, 4, 5, 6], start_date: hariIni(), target_date: "" });
const isian = "min-h-12 w-full rounded-lg border border-sage bg-kertas px-3";
export const jadwal = (h: any, t: string) => h.days.includes(urut(t)) && t >= h.start_date && (!h.target_date || t <= h.target_date);

export function hitung(h: any, selesai: Set<string>) {
  let total = 0, beres = 0, kini = 0, terpanjang = 0;
  const now = hariIni();
  for (let t: string = h.start_date; t <= now; t = tambah(t, 1)) {
    if (!jadwal(h, t)) continue;
    const ok = selesai.has(t);
    if (!ok && t === now) continue; // hari ini belum lewat
    total++;
    if (ok) { beres++; terpanjang = Math.max(terpanjang, ++kini); } else kini = 0;
  }
  return { persen: total ? Math.round((beres / total) * 100) : 0, kini, terpanjang };
}

export default function Kebiasaan() {
  const [data, setData] = useState<any[]>([]);
  const [logs, setLogs] = useState<{ habit_id: string; date: string }[]>([]);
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
    const semua: { habit_id: string; date: string }[] = [];
    for (let i = 0; ; i += 1000) {
      const { data, error } = await supabase!.from("habit_logs").select("habit_id,date").order("date").order("id").range(i, i + 999);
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
    const { error } = sudah ? await q.delete().eq("habit_id", id).eq("date", date) : await q.upsert({ habit_id: id, date }, { onConflict: "habit_id,date", ignoreDuplicates: true });
    if (!error && !sudah) pop();
    void ambil(error ? "Gagal menyimpan centang." : "");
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
      <input type="date" aria-label="Pilih tanggal" className={isian} value={tgl} onChange={e => e.target.value && setTgl(e.target.value)} />
      <button className="min-h-11 underline" onClick={() => setArsip(!arsip)}>{arsip ? "Lihat yang aktif" : "Lihat arsip"}</button>
      <p role="status" className="text-sm font-bold">{pesan}</p>
      {!tampil.length && !pesan && <p className="kartu">{arsip ? "Arsip kosong." : "Belum ada kebiasaan. Tanam satu di bawah."}</p>}
      {tampil.map(h => {
        const selesai = new Set(logs.filter(l => l.habit_id === h.id).map(l => l.date));
        const s = hitung(h, selesai);
        const sel = (t: string) => (
          <button key={t} aria-label={`${h.name} ${t}`} aria-pressed={selesai.has(t)} disabled={arsip || t > hariIni() || (!jadwal(h, t) && !selesai.has(t))} onClick={() => centang(h.id, t, selesai.has(t))}
            className="centang min-h-11 rounded-xl border border-sage/50 text-sm disabled:opacity-30" style={selesai.has(t) ? { background: h.color, color: "#fff" } : undefined}>{Number(t.slice(8))}{selesai.has(t) && " ✓"}</button>
        );
        return (
          <article key={h.id} className="kartu space-y-2" style={{ borderLeft: `6px solid ${h.color}` }}>
            <h2 className="text-xl">{h.icon} {h.name}</h2>
            <p className="text-sm">{[h.category, h.description].filter(Boolean).join(". ")}</p>
            <p className="text-sm">Selesai {s.persen}%. Runtutan {s.kini}, terpanjang {s.terpanjang}.</p>
            <div className="grid grid-cols-7 gap-1 text-center text-xs">{HARI.map(x => <span key={x}>{x}</span>)}{minggu.map(sel)}</div>
            <details><summary className="min-h-11 cursor-pointer">Kalender bulan {tgl.slice(0, 7)}</summary>
              <div className="grid grid-cols-7 gap-1">{Array.from({ length: urut(awalBulan) }, (_, i) => <span key={i} />)}{bulan.map(sel)}</div>
            </details>
            <button className="mr-4 min-h-11 underline" onClick={() => { setEdit(h.id); setPesan(""); setBuka(true); setForm({ name: h.name, description: h.description, category: h.category, icon: h.icon, color: h.color, days: h.days, start_date: h.start_date, target_date: h.target_date ?? "" }); }}>Ubah</button>
            <button className="min-h-11 underline" onClick={() => arsipkan(h)}>{h.archived ? "Aktifkan lagi" : "Arsipkan"}</button>
          </article>
        );
      })}
      <Lembar buka={buka} label="Tambah kebiasaan" onBuka={() => { setPesan(""); setBuka(true); }} onTutup={tutup}>
      <form onSubmit={simpan} className="space-y-3">
        <h2 className="text-xl">{edit ? "Ubah kebiasaan" : "Tambah kebiasaan"}</h2>
        {bidang("name", "Nama")}{bidang("description", "Deskripsi")}{bidang("category", "Kategori")}{bidang("icon", "Ikon (emoji)")}{bidang("color", "Warna", "color")}
        <fieldset><legend className="text-sm">Hari yang dipantau</legend>
          <div className="flex flex-wrap gap-3">{HARI.map((x, i) => <label key={x} className="flex min-h-11 items-center gap-1"><input type="checkbox" checked={form.days.includes(i)} onChange={() => setForm({ ...form, days: form.days.includes(i) ? form.days.filter(d => d !== i) : [...form.days, i] })} />{x}</label>)}</div>
        </fieldset>
        {bidang("start_date", "Mulai", "date")}{bidang("target_date", "Target (opsional)", "date")}
        <button className="tombol" disabled={sibuk}>Simpan kebiasaan</button>
        {edit && <button type="button" className="ml-4 underline" onClick={tutup}>Batal</button>}
        <p className="text-sm font-bold">{pesan}</p>
      </form>
      </Lembar>
    </div>
  );
}
