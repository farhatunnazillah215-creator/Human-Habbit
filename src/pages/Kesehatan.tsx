import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { hariIni, tambah } from "../lib/waktu";
import Lembar from "../components/Lembar";

// Data di halaman ini sengaja tidak disimpan di perangkat (tanpa draf localStorage)
// dan tidak dimuat oleh Beranda.
type Haid = { id: string; start_date: string; end_date: string | null; notes: string };
const kosong = () => ({ start_date: hariIni(), end_date: "", notes: "" });
const isian = "min-h-12 w-full rounded-lg border border-sage bg-kertas px-3";
const selisih = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const tulis = (s: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(s + "T00:00:00Z"));
const rata = (n: number[]) => (n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : null);

/** Rata-rata dari maksimal 6 siklus terakhir. Jarak di luar 15–60 hari dianggap ada catatan yang terlewat. */
export function ringkas(data: Haid[]) {
  const urut = [...data].sort((a, b) => b.start_date.localeCompare(a.start_date));
  const siklus = rata(urut.slice(1).map((r, i) => selisih(r.start_date, urut[i].start_date)).filter(n => n >= 15 && n <= 60).slice(0, 6));
  const lama = rata(urut.filter(r => r.end_date).slice(0, 6).map(r => selisih(r.start_date, r.end_date!) + 1));
  return { siklus, lama, berikut: siklus ? tambah(urut[0].start_date, siklus) : null };
}

export default function Kesehatan() {
  const id = useAuth().session!.user.id;
  return <Pelacak key={id} id={id} />; // ganti akun = mulai dari kosong
}

function Pelacak({ id }: { id: string }) {
  const [aktif, setAktif] = useState<boolean | null>(null);
  const [data, setData] = useState<Haid[]>([]);
  const [form, setForm] = useState(kosong);
  const [edit, setEdit] = useState<string | null>(null);
  const [buka, setBuka] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");

  async function ambil() {
    setGalat("");
    const [s, r] = await Promise.all([
      supabase!.from("cycle_settings").select("active").eq("user_id", id).maybeSingle(),
      supabase!.from("period_logs").select("id,start_date,end_date,notes").eq("user_id", id).order("start_date", { ascending: false }),
    ]);
    if (s.error || r.error) return setGalat("Gagal memuat. Periksa koneksi, dan pastikan 006_siklus.sql sudah dijalankan.");
    setData(r.data); setAktif(!!s.data?.active);
  }
  useEffect(() => { void ambil(); }, []);

  async function jalankan(aksi: () => PromiseLike<{ error: unknown }>, berhasil: string, gagal: string) {
    setSibuk(true); setPesan("");
    const { error } = await aksi();
    if (!error) await ambil();
    setSibuk(false); setPesan(error ? gagal : berhasil);
    return !error;
  }
  const atur = (active: boolean) => jalankan(() => supabase!.from("cycle_settings").upsert({ user_id: id, active }, { onConflict: "user_id" }),
    active ? "Pelacak diaktifkan." : "Pelacak dinonaktifkan.", "Gagal mengubah pengaturan.");
  const hapusSemua = () => {
    if (!window.confirm("Hapus seluruh riwayat siklus? Tindakan ini tidak bisa dibatalkan.")) return;
    void jalankan(() => supabase!.from("period_logs").delete().eq("user_id", id), "Seluruh riwayat dihapus.", "Gagal menghapus riwayat.");
  };
  const hapus = (r: Haid) => {
    if (!window.confirm(`Hapus catatan ${tulis(r.start_date)}?`)) return;
    void jalankan(() => supabase!.from("period_logs").delete().eq("id", r.id), "Catatan dihapus.", "Gagal menghapus.");
  };
  async function simpan(e: FormEvent) {
    e.preventDefault();
    if (sibuk) return;
    const { start_date, end_date, notes } = form;
    const now = hariIni();
    if (start_date > now || end_date > now) return setPesan("Tanggal tidak boleh di masa depan.");
    if (end_date && end_date < start_date) return setPesan("Tanggal selesai harus sesudah tanggal mulai.");
    if (end_date && selisih(start_date, end_date) > 30) return setPesan("Satu catatan paling lama 31 hari.");
    if (data.some(r => r.id !== edit && start_date <= (r.end_date ?? r.start_date) && (end_date || start_date) >= r.start_date)) return setPesan("Tanggalnya bertumpuk dengan catatan lain.");
    const baris = { start_date, end_date: end_date || null, notes };
    const q = supabase!.from("period_logs");
    if (await jalankan(() => (edit ? q.update(baris).eq("id", edit) : q.insert(baris)), "Catatan tersimpan.", "Gagal menyimpan. Isianmu masih ada.")) {
      setBuka(false); setEdit(null); setForm(kosong());
    }
  }

  const judul = <h1 className="text-3xl">Kesehatan Pribadi</h1>;
  if (galat) return <div className="space-y-3">{judul}<div role="alert" className="kartu">{galat} <button className="tombol" onClick={ambil}>Coba lagi</button></div></div>;
  if (aktif === null) return <div className="space-y-3">{judul}<p>Memuat…</p></div>;

  const { siklus, lama, berikut } = aktif ? ringkas(data) : { siklus: null, lama: null, berikut: null };
  return (
    <div className="space-y-3">
      {judul}
      <p role="status" className="text-sm font-bold">{buka ? "" : pesan}</p>
      {!aktif ? (
        <section className="kartu space-y-3">
          <h2 className="text-xl">Pelacak menstruasi</h2>
          <p>Fitur opsional. Aktifkan hanya kalau kamu membutuhkannya.</p>
          <p className="text-sm">Catatanmu hanya bisa dibuka dengan akunmu, datanya tidak tampil di Beranda, dan bisa kamu hapus kapan saja.</p>
          <button className="tombol" disabled={sibuk} onClick={() => atur(true)}>Aktifkan pelacak</button>
          {data.length > 0 && <div className="border-t border-sage/50 pt-3">
            <p className="text-sm">Riwayat lamamu ({data.length} catatan) masih tersimpan.</p>
            <button className="min-h-11 underline" disabled={sibuk} onClick={hapusSemua}>Hapus seluruh riwayat</button>
          </div>}
        </section>
      ) : (<>
        <section className="kartu space-y-1">
          <h2 className="text-xl">Ringkasan</h2>
          {berikut ? (berikut >= hariIni() ? <p>Perkiraan haid berikutnya: <b>{tulis(berikut)}</b></p> : <p>Perkiraan <b>{tulis(berikut)}</b> sudah lewat. Catat haid terakhirmu supaya perkiraan diperbarui.</p>) : <p>Perkiraan muncul setelah ada dua tanggal mulai yang berjarak 15–60 hari.</p>}
          {siklus && <p className="text-sm">Rata-rata siklus {siklus} hari.</p>}
          {lama && <p className="text-sm">Rata-rata lama haid {lama} hari.</p>}
          <p className="text-sm opacity-80">Perkiraan dari catatanmu, bukan diagnosis, dan jangan dipakai sebagai metode kontrasepsi.</p>
        </section>
        {!data.length && <p className="kartu">Belum ada catatan.</p>}
        {data.map(r => (
          <article key={r.id} className="kartu">
            <h3 className="font-bold">{tulis(r.start_date)}{r.end_date ? ` – ${tulis(r.end_date)}` : ""}</h3>
            <p className="text-sm">{r.end_date ? `${selisih(r.start_date, r.end_date) + 1} hari` : "Tanggal selesai belum diisi"}</p>
            {r.notes && <p className="whitespace-pre-wrap text-sm">{r.notes}</p>}
            <button className="mr-4 min-h-11 underline" onClick={() => { setEdit(r.id); setForm({ start_date: r.start_date, end_date: r.end_date ?? "", notes: r.notes }); setPesan(""); setBuka(true); }}>Ubah</button>
            <button className="min-h-11 underline" disabled={sibuk} onClick={() => hapus(r)}>Hapus</button>
          </article>
        ))}
        <section className="kartu">
          <h2 className="text-xl">Pengaturan pelacak</h2>
          <p className="text-sm">Menonaktifkan hanya menyembunyikan pelacak. Riwayat tetap ada sampai kamu menghapusnya.</p>
          <div className="flex flex-wrap gap-x-4">
            <button className="min-h-11 underline" disabled={sibuk} onClick={() => atur(false)}>Nonaktifkan pelacak</button>
            <button className="min-h-11 underline" disabled={sibuk || !data.length} onClick={hapusSemua}>Hapus seluruh riwayat</button>
          </div>
        </section>
        <Lembar buka={buka} label="Catat haid" onBuka={() => { setPesan(""); setBuka(true); }} onTutup={() => { if (buka) setPesan(""); setBuka(false); if (edit) { setEdit(null); setForm(kosong()); } }}>
          <form onSubmit={simpan} className="space-y-3">
            <h2 className="text-xl">{edit ? "Ubah catatan" : "Catat haid"}</h2>
            <label className="block text-sm">Tanggal mulai<input type="date" required max={hariIni()} className={isian} value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></label>
            <label className="block text-sm">Tanggal selesai (boleh diisi nanti)<input type="date" min={form.start_date} max={hariIni()} className={isian} value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} /></label>
            <label className="block text-sm">Catatan (opsional)<textarea rows={3} className={isian} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></label>
            <p role="alert" className="text-sm font-bold">{pesan}</p>
            <button className="tombol" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan"}</button>
          </form>
        </Lembar>
      </>)}
    </div>
  );
}
