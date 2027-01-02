import { useEffect, useRef, useState } from "react";
import { Bell, CalendarDays, ChevronLeft, ChevronRight, Paperclip, Plus, Repeat } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { hariIni, jamKini, tambah } from "../lib/waktu";
import { pop } from "../lib/sound";
import { KATEGORI, STATUS, TANYA_AKTIVITAS, evaluasi, hariPeriode, jam, periodeSebelum, ringkas, urutWaktu, type Agenda, type Status } from "../lib/agenda";
import Habi from "../components/Habi";
import Dialog from "../components/agenda/Dialog";
import FormAgenda, { warnaKategori } from "../components/agenda/FormAgenda";
import RefleksiHarian from "../components/agenda/RefleksiHarian";
import TambahCepat from "../components/agenda/TambahCepat";
import ReviewMingguan from "../components/agenda/ReviewMingguan";
import Statistik from "../components/agenda/Statistik";

const format = (t: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("id-ID", { ...o, timeZone: "UTC" }).format(new Date(t + "T00:00:00Z"));
const geserBulan = (t: string, n: number) => { const d = new Date(t.slice(0, 7) + "-01T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); };
const kartu = "rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm";
const isian = "min-h-11 w-full min-w-0 rounded-xl border border-emerald-200 bg-white px-3";

async function semua(buat: () => any): Promise<any[]> {
  const hasil: any[] = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await buat().order("id").range(i, i + 999);
    if (error) throw error;
    hasil.push(...data);
    if (data.length < 1000) return hasil;
  }
}

export default function AgendaHarian() {
  const userId = useAuth().session!.user.id;
  const now = hariIni();
  const [tgl, setTgl] = useState(now);
  const [tampilan, setTampilan] = useState<"mingguan" | "bulanan">("mingguan");
  const [data, setData] = useState<Agenda[] | null>(null);
  const [harian, setHarian] = useState<{ date: string; answers: Record<string, string> }[]>([]);
  const [refleksiLama, setRefleksiLama] = useState<Agenda[]>([]);
  const [sendiri, setSendiri] = useState<Record<string, string>>({});
  const [saring, setSaring] = useState({ status: "", category: "" });
  const [form, setForm] = useState<{ awal: Agenda | null } | null>(null);
  const [refleksi, setRefleksi] = useState<{ a: Agenda; isi: Record<string, string>; menit: string } | null>(null);
  const [ulang, setUlang] = useState<{ a: Agenda; date: string; start: string; end: string } | null>(null);
  const [buang, setBuang] = useState<Agenda | null>(null);
  const [tunda, setTunda] = useState<Agenda[]>([]);
  const [baru, setBaru] = useState("");
  const [sapa, setSapa] = useState("");
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const minta = useRef(0);

  // Rentang mencakup kalender, periode pembanding di statistik, dan minggu yang melintasi bulan.
  const awalMuat = [periodeSebelum(tgl, "bulanan")[0], periodeSebelum(tgl, "mingguan")[0]].sort()[0];
  const akhirMuat = tambah(hariPeriode(tgl, "bulanan").slice(-1)[0], 7);

  async function muat() {
    const ke = ++minta.current;
    try {
      const [tugas, ref, kat, berefleksi, lama] = await Promise.all([
        semua(() => supabase!.from("tasks").select("*").gte("date", awalMuat).lte("date", akhirMuat)),
        semua(() => supabase!.from("reflections").select("id,date,answers").eq("period", "agenda")),
        semua(() => supabase!.from("task_categories").select("id,name,color")),
        supabase!.from("tasks").select("*").neq("reflection", "{}").order("date", { ascending: false }).limit(50).then(r => { if (r.error) throw r.error; return r.data; }),
        supabase!.from("tasks").select("*").lt("date", now).in("status", ["menunggu", "berlangsung"]).order("date", { ascending: false }).limit(30).then(r => { if (r.error) throw r.error; return r.data; }),
      ]);
      if (ke !== minta.current) return;
      setTunda(lama as Agenda[]); setData(tugas); setHarian(ref.sort((a, b) => b.date.localeCompare(a.date))); setRefleksiLama(berefleksi as Agenda[]);
      setSendiri(Object.fromEntries(kat.map(k => [k.name, k.color]))); setGalat("");
    } catch { if (ke === minta.current) setGalat("Gagal memuat agenda. Periksa koneksi, dan pastikan 007_agenda.sql dan 008_agenda_fokus.sql sudah dijalankan."); }
  }
  useEffect(() => { void muat(); }, [awalMuat, akhirMuat]);

  const kategori = { ...KATEGORI, ...sendiri };
  const diTanggal = (t: string) => (data ?? []).filter(a => a.date === t);
  const hariItu = diTanggal(tgl).sort(urutWaktu);
  const r = ringkas(hariItu);
  const tampil = hariItu.filter(a => (!saring.status || a.status === saring.status) && (!saring.category || a.category === saring.category));
  const berjam = tampil.filter(a => a.start_time), tanpaJam = tampil.filter(a => !a.start_time);
  const nilai = evaluasi(hariItu, tgl, now);
  const hariKalender = hariPeriode(tgl, tampilan);

  async function kerjakan(aksi: () => PromiseLike<{ error: unknown }>, gagal: string) {
    setSibuk(true); setPesan("");
    const { error } = await aksi();
    if (error) setPesan(gagal); else await muat();
    setSibuk(false);
    return !error;
  }
  const perbarui = (id: string, isi: object) => kerjakan(() => supabase!.from("tasks").update(isi).eq("id", id), "Gagal menyimpan perubahan.");
  const bukaRefleksi = (a: Agenda) => setRefleksi({ a, isi: a.reflection ?? {}, menit: a.actual_minutes?.toString() ?? "" });

  async function ubahStatus(a: Agenda, status: Status) {
    if (status === "dijadwalkan_ulang") return setUlang({ a, date: tambah(a.date < now ? now : a.date, 1), start: jam(a.start_time), end: jam(a.end_time) });
    if (!await perbarui(a.id, { status })) return;
    if (status === "selesai") pop();
    setBaru(status === "selesai" ? a.id : "");
    setSapa(status === "selesai" ? "Satu langkah berhasil kamu selesaikan. Terus bertumbuh!" : "");
  }
  async function simpanRefleksi() {
    const { a, isi, menit } = refleksi!;
    const m = menit === "" ? null : Number(menit);
    if (m !== null && !(Number.isInteger(m) && m >= 0 && m <= 1440)) return setPesan("Durasi harus 0 sampai 1440 menit.");
    const bersih = Object.fromEntries(Object.entries(isi).filter(([, v]) => v.trim()));
    if (await perbarui(a.id, { reflection: bersih, actual_minutes: m })) setRefleksi(null);
  }
  async function jadwalkanUlang() {
    const { a, date, start, end } = ulang!;
    if (!date) return setPesan("Pilih tanggal baru.");
    if (end && (!start || end <= start)) return setPesan("Jam selesai harus setelah jam mulai.");
    if (date === a.date && start === jam(a.start_time)) return setPesan("Pilih tanggal atau jam yang berbeda.");
    if (await kerjakan(() => supabase!.rpc("jadwalkan_ulang", { p_id: a.id, p_date: date, p_start: start || null, p_end: end || null }), "Gagal menjadwalkan ulang.")) setUlang(null);
  }
  async function hapus(a: Agenda, seterusnya: boolean) {
    setSibuk(true); setPesan("");
    let q = supabase!.from("tasks").delete();
    q = seterusnya ? q.eq("series_id", a.series_id!).gte("date", a.date) : q.eq("id", a.id);
    const { data: terhapus, error } = await q.select("attachments");
    if (error) { setSibuk(false); return setPesan("Gagal menghapus."); }
    const berkas = (terhapus ?? []).flatMap((x: any) => (x.attachments ?? []).map((l: any) => l.path));
    if (berkas.length) await supabase!.storage.from("lampiran").remove(berkas);
    await muat(); setSibuk(false); setBuang(null);
  }
  async function bukaLampiran(path: string) {
    const jendela = window.open("", "_blank");
    const { data, error } = await supabase!.storage.from("lampiran").createSignedUrl(path, 60);
    if (error || !data) { jendela?.close(); return setPesan("Gagal membuka lampiran."); }
    if (jendela) { jendela.opener = null; jendela.location.href = data.signedUrl; } else window.location.assign(data.signedUrl);
  }

  const fokus = hariItu.filter(a => a.focus && a.status !== "batal" && a.status !== "dijadwalkan_ulang");
  const fokusSelesai = fokus.filter(a => a.status === "selesai").length;
  const baris = (a: Agenda) => {
    const st = STATUS[a.status];
    const lewat = (a.status === "menunggu") && (a.date < now || (a.date === now && !!a.end_time && jam(a.end_time) < jamKini()));
    return (
      <li key={a.id} className="relative pl-9">
        <span aria-hidden className="absolute left-0 top-4 grid h-6 w-6 place-items-center rounded-full border-2 bg-white text-sm font-bold" style={{ borderColor: st.titik, color: st.titik }}>{st.ikon}</span>
        <article aria-label={a.title} className={`kartu !bg-white ${baru === a.id ? "rayakan" : ""}`} style={{ borderLeft: `6px solid ${warnaKategori(a.category, kategori)}` }}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-500">{a.start_time ? `${jam(a.start_time)}${a.end_time ? "–" + jam(a.end_time) : ""}` : "Tanpa jam"}</p>
              <h3 className={`break-words font-bold ${a.status === "batal" || a.status === "dijadwalkan_ulang" ? "line-through opacity-60" : ""}`}>{a.title}</h3>
            </div>
            <select aria-label={`Status ${a.title}`} disabled={sibuk} className={`min-h-11 rounded-full border-0 px-3 text-sm font-bold ${st.warna}`} value={a.status} onChange={e => ubahStatus(a, e.target.value as Status)}>
              {(Object.keys(STATUS) as Status[]).map(k => <option key={k} value={k}>{STATUS[k].label}</option>)}
            </select>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-1 text-xs">
            <span className="rounded-full px-2 py-0.5" style={{ background: warnaKategori(a.category, kategori) }}>{a.category || "Tanpa kategori"}</span>
            <span className={`rounded-full px-2 py-0.5 ${a.priority === "tinggi" ? "bg-rose-100 font-bold" : "bg-slate-100"}`}>Prioritas {a.priority}</span>
            {a.estimate_minutes && <span>Estimasi {a.estimate_minutes} mnt</span>}
            {a.actual_minutes !== null && <span>· Realisasi {a.actual_minutes} mnt</span>}
            {a.deadline && <span>· Tenggat {format(a.deadline, { day: "numeric", month: "short" })}</span>}
            {a.remind_minutes !== null && <Bell size={14} aria-label="Ada pengingat" />}
            {a.series_id && <Repeat size={14} aria-label="Agenda berulang" />}
          </p>
          {lewat && <p className="mt-1 text-xs text-sky-800">Waktunya sudah lewat. Tandai kalau sudah sempat, ya.</p>}
          {(a.description || a.subtasks?.length > 0 || a.attachments?.length > 0) && <details><summary className="min-h-11 cursor-pointer py-2 text-sm font-bold">Detail{a.subtasks?.length ? ` (${a.subtasks.filter(s => s.d).length}/${a.subtasks.length} subtask)` : ""}</summary>
          {a.description && <p className="mt-1 whitespace-pre-wrap break-words text-sm">{a.description}</p>}
          {a.subtasks?.length > 0 && <ul className="mt-1">{a.subtasks.map((s, i) => <li key={i}><label className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" checked={s.d} disabled={sibuk} onChange={() => perbarui(a.id, { subtasks: a.subtasks.map((x, j) => (j === i ? { ...x, d: !x.d } : x)) })} /><span className={s.d ? "line-through opacity-60" : ""}>{s.t}</span></label></li>)}</ul>}
          {a.attachments?.map(l => <button key={l.path} className="flex min-h-11 items-center gap-1 break-all text-left text-sm underline" onClick={() => bukaLampiran(l.path)}><Paperclip size={14} />{l.name}</button>)}
          </details>}
          <div className="flex flex-wrap gap-x-4 text-sm">
            {(["selesai", "sebagian", "tidak"].includes(a.status) || Object.keys(a.reflection ?? {}).length > 0) && <button className="min-h-11 font-bold text-emerald-800" onClick={() => bukaRefleksi(a)}>{Object.keys(a.reflection ?? {}).length ? "Lihat refleksi" : "Tambah refleksi"}</button>}
            {(a.focus || (fokus.length < 3 && a.status !== "batal" && a.status !== "dijadwalkan_ulang")) && <button aria-pressed={!!a.focus} disabled={sibuk} className="min-h-11 font-bold text-amber-700" onClick={() => perbarui(a.id, { focus: !a.focus })}>{a.focus ? "★ Fokus" : "☆ Jadikan fokus"}</button>}
            <button className="min-h-11 underline" onClick={() => setForm({ awal: a })}>Ubah</button>
            <button className="min-h-11 underline" onClick={() => setBuang(a)}>Hapus</button>
          </div>
        </article>
      </li>
    );
  };
  const angka: [number, string, string][] = [[r.total, "Total agenda", "bg-sky-100"], [r.selesai, "Tercapai", "bg-emerald-100"], [r.sebagian, "Sebagian", "bg-yellow-100"], [r.tidak, "Tidak tercapai", "bg-rose-100"]];
  const jamSekarang = Number(jamKini().slice(0, 2));

  return (
    <div className="space-y-4 text-slate-900">
      <header className="rounded-3xl bg-gradient-to-br from-emerald-200 via-sky-100 to-yellow-100 p-4 md:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm"><CalendarDays size={18} />{format(now, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
            <h1 className="text-3xl">Agenda Harian</h1>
            <p className="text-sm">Selamat {jamSekarang >= 4 && jamSekarang < 11 ? "pagi" : jamSekarang >= 11 && jamSekarang < 15 ? "siang" : jamSekarang >= 15 && jamSekarang < 18 ? "sore" : "malam"}! {tgl === now ? "Yuk, rencanakan harimu pelan-pelan." : `Kamu sedang melihat ${format(tgl, { day: "numeric", month: "long" })}.`}</p>
          </div>
          <Habi size={72} ekspresi={r.persen === 100 ? "semangat" : r.selesai || r.sebagian ? "senang" : "biasa"} />
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{angka.map(([n, l, w]) => <li key={l} className={`rounded-2xl ${w} border border-white p-2 text-center text-sm`}><b className="block text-2xl">{n}</b>{l}</li>)}</ul>
        <div className="mt-3 flex items-center justify-between text-sm font-bold"><span>Penyelesaian aktivitas</span><span>{r.persen === null ? "–" : `${r.persen}%`}</span></div>
        <div role="progressbar" aria-label="Penyelesaian aktivitas" aria-valuenow={r.persen ?? 0} aria-valuemin={0} aria-valuemax={100} className="mt-1 flex h-3 overflow-hidden rounded-full bg-white">
          <span className="bg-emerald-500 transition-all duration-700" style={{ width: `${r.dasar ? (r.selesai / r.dasar) * 100 : 0}%` }} />
          <span className="bg-yellow-400 transition-all duration-700" style={{ width: `${r.dasar ? (r.sebagian / 2 / r.dasar) * 100 : 0}%` }} />
        </div>
        <p className="mt-1 text-xs">Sebagian dihitung setengah. Agenda dibatalkan dan dijadwalkan ulang tidak masuk hitungan.</p>
      </header>

      {galat && <div role="alert" className={kartu}>{galat} <button className="min-h-11 font-bold underline" onClick={muat}>Coba lagi</button></div>}
      {pesan && !form && !refleksi && !ulang && !buang && <p role="alert" className={`${kartu} font-bold text-rose-700`}>{pesan}</p>}

      {sapa && <div role="status" className={`${kartu} flex items-center gap-3 !bg-emerald-50`}><Habi size={56} ekspresi="semangat" /><p className="font-bold">{sapa}</p></div>}

      <div className="grid gap-4 lg:grid-cols-2">
        <TambahCepat key={tgl} tanggal={tgl} kategori={Object.keys(kategori)} onSimpan={muat} />
        <section className={`${kartu} !bg-yellow-50`} aria-label="Fokus Hari Ini">
          <h2 className="text-xl">{tgl === now ? "Fokus Hari Ini" : "Fokus tanggal ini"}</h2>
          {!fokus.length ? <p className="text-sm">Pilih sampai tiga hal terpenting dengan tombol ☆ pada agenda. Sisanya boleh menyusul.</p> : <>
            <progress className="mt-1 w-full" aria-label="Progres fokus" value={fokusSelesai} max={fokus.length} />
            <p className="text-sm">{fokusSelesai} dari {fokus.length} tercapai</p>
            <ul>{fokus.map(a => <li key={a.id} className="flex items-center gap-2">
              <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2"><input type="checkbox" checked={a.status === "selesai"} disabled={sibuk} onChange={() => ubahStatus(a, a.status === "selesai" ? "menunggu" : "selesai")} /><span className={`break-words ${a.status === "selesai" ? "line-through opacity-60" : ""}`}>★ {a.title}</span></label>
              <button className="min-h-11 text-sm underline" disabled={sibuk} onClick={() => perbarui(a.id, { focus: false })}>Lepas</button>
            </li>)}</ul>
          </>}
        </section>
      </div>

      {tunda.length > 0 && <details className={`${kartu} !bg-sky-50`}>
        <summary className="min-h-11 cursor-pointer font-judul text-xl">Agenda tertunda ({tunda.length}{tunda.length === 30 ? " terbaru" : ""})</summary>
        <p className="text-sm">Tidak apa-apa, kamu bisa mengatur ulang rencanamu. Yang dibiarkan tetap tersimpan di sini.</p>
        <ul>{tunda.map(a => <li key={a.id} className="flex flex-wrap items-center gap-x-4 border-t border-sky-200 py-1 text-sm">
          <span className="min-w-0 flex-1 break-words">{a.title} ({format(a.date, { day: "numeric", month: "short" })})</span>
          <button className="min-h-11 font-bold underline" onClick={() => ubahStatus(a, "dijadwalkan_ulang")}>Jadwalkan ulang</button>
          <button className="min-h-11 underline" disabled={sibuk} onClick={() => ubahStatus(a, "selesai")}>Sudah tercapai</button>
          <button className="min-h-11 underline" disabled={sibuk} onClick={() => ubahStatus(a, "batal")}>Batalkan</button>
        </li>)}</ul>
      </details>}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <section className={kartu} aria-label="Kalender">
            <div className="flex gap-2">{(["mingguan", "bulanan"] as const).map(m => <button key={m} aria-pressed={tampilan === m} onClick={() => setTampilan(m)} className={`min-h-11 rounded-full px-4 capitalize ${tampilan === m ? "bg-emerald-200 font-bold" : "bg-slate-100"}`}>{m}</button>)}
              {tgl !== now && <button className="ml-auto min-h-11 underline" onClick={() => setTgl(now)}>Hari ini</button>}</div>
            <div className="mt-2 flex items-center justify-between">
              <button aria-label="Sebelumnya" className="grid h-11 w-11 place-items-center" onClick={() => setTgl(tampilan === "mingguan" ? tambah(tgl, -7) : geserBulan(tgl, -1))}><ChevronLeft /></button>
              <input type="date" aria-label="Pilih tanggal" className="min-h-11 rounded-xl border border-emerald-200 px-2" value={tgl} onChange={e => e.target.value && setTgl(e.target.value)} />
              <button aria-label="Berikutnya" className="grid h-11 w-11 place-items-center" onClick={() => setTgl(tampilan === "mingguan" ? tambah(tgl, 7) : geserBulan(tgl, 1))}><ChevronRight /></button>
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1 text-center">
              {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map(h => <span key={h} className="text-xs">{h}</span>)}
              {tampilan === "bulanan" && Array.from({ length: (new Date(hariKalender[0] + "T00:00:00Z").getUTCDay() + 6) % 7 }, (_, i) => <span key={i} />)}
              {hariKalender.map(t => {
                const ada = [...new Set(diTanggal(t).map(a => a.status))];
                return (
                  <button key={t} aria-label={`${format(t, { day: "numeric", month: "long" })}${ada.length ? ", ada agenda" : ""}`} aria-pressed={t === tgl} onClick={() => setTgl(t)} className={`flex min-h-12 flex-col items-center justify-center rounded-2xl transition ${t === tgl ? "bg-emerald-700 font-bold text-white" : t === now ? "bg-yellow-200" : "hover:bg-emerald-50"}`}>
                    {Number(t.slice(8))}
                    <span className="flex h-2 gap-0.5">{ada.slice(0, 4).map(s => <span key={s} className="h-1.5 w-1.5 rounded-full ring-1 ring-white" style={{ background: STATUS[s].titik }} />)}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 flex flex-wrap gap-x-3 text-xs">{(Object.keys(STATUS) as Status[]).map(k => <span key={k}><span style={{ color: STATUS[k].titik }}>●</span> {STATUS[k].label}</span>)}</p>
          </section>

          <section className={`${kartu} !bg-sky-50`}>
            <h2 className="text-xl">Evaluasi otomatis</h2>
            {!nilai ? <p className="text-sm">Belum ada aktivitas pada hari ini, jadi belum ada yang dievaluasi.</p> : (<>
              <p className="text-sm">{nilai.kalimat.join(" ")}</p>
              <p className="mt-2 rounded-2xl bg-yellow-100 p-2 text-sm"><b>Saran:</b> {nilai.saran}</p>
              <p className="mt-2 text-xs">Total {r.total} · Tercapai {r.selesai} · Sebagian {r.sebagian} · Tidak {r.tidak} · Dijadwalkan ulang {r.ulang}</p>
            </>)}
          </section>
        </div>

        <div className="space-y-4 lg:col-span-3">
          <section aria-label="Timeline aktivitas" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-2xl">{format(tgl, { weekday: "long", day: "numeric", month: "long" })}</h2>
              <button className="tombol flex items-center gap-2" onClick={() => { setPesan(""); setForm({ awal: null }); }}><Plus size={18} />Tambah detail</button>
            </div>
            <div className="flex gap-2">
              <select aria-label="Saring status" className={isian} value={saring.status} onChange={e => setSaring({ ...saring, status: e.target.value })}><option value="">Semua status</option>{(Object.keys(STATUS) as Status[]).map(k => <option key={k} value={k}>{STATUS[k].label}</option>)}</select>
              <select aria-label="Saring kategori" className={isian} value={saring.category} onChange={e => setSaring({ ...saring, category: e.target.value })}><option value="">Semua kategori</option>{[...new Set([...Object.keys(kategori), ...(data ?? []).map(a => a.category).filter(Boolean)])].map(k => <option key={k}>{k}</option>)}</select>
            </div>
            {!data && !galat && <p className={kartu}>Memuat agenda…</p>}
            {data && !tampil.length && <div className={`${kartu} flex items-center gap-3`}><Habi size={56} /><p className="text-sm">{hariItu.length ? "Tidak ada agenda yang cocok dengan saringan." : "Taman harimu masih kosong. Yuk, mulai dengan satu rencana kecil!"}</p></div>}
            {berjam.length > 0 && <ol className="relative space-y-3 before:absolute before:bottom-2 before:left-3 before:top-2 before:w-0.5 before:bg-emerald-200">{berjam.map(baris)}</ol>}
            {tanpaJam.length > 0 && <><h3 className="font-judul text-xl">Tanpa Jadwal</h3><ul className="space-y-3">{tanpaJam.map(baris)}</ul></>}
          </section>

          <details key={tgl} className={`${kartu} !bg-orange-50`}>
            <summary className="min-h-11 cursor-pointer font-judul text-xl">Refleksi Harian {harian.some(h => h.date === tgl) && "✓"}</summary>
            {tgl > now ? <p className="text-sm">Refleksi bisa diisi setelah harinya tiba.</p> : data && <div className="mt-2"><RefleksiHarian userId={userId} tanggal={tgl} tersimpan={harian.find(h => h.date === tgl)?.answers} onSimpan={muat} /></div>}
          </details>
        </div>
      </div>

      <details className={`${kartu} !bg-emerald-50/40`}>
        <summary className="min-h-11 cursor-pointer font-judul text-xl">Weekly Review</summary>
        {data && <div className="mt-2"><ReviewMingguan key={hariPeriode(tgl, "mingguan")[0]} data={data} senin={hariPeriode(tgl, "mingguan")[0]} userId={userId} hariIni={now} /></div>}
      </details>

      <details className={kartu}>
        <summary className="min-h-11 cursor-pointer font-judul text-xl">Statistik dan riwayat</summary>
        <div className="mt-2"><Statistik data={data ?? []} tanggal={tgl} harian={harian} aktivitas={refleksiLama} onPilih={t => { setTgl(t); window.scrollTo({ top: 0, behavior: "smooth" }); }} /></div>
      </details>

      {form && <FormAgenda awal={form.awal} tanggal={tgl} userId={userId} kategori={kategori} onKategori={muat} onTutup={() => setForm(null)}
        onSimpan={() => { setForm(null); pop(); void muat(); }} />}
      {refleksi && (
        <Dialog judul="Refleksi aktivitas" onTutup={() => { setRefleksi(null); setPesan(""); }}>
          <p className="text-sm"><b>{refleksi.a.title}</b>. Semua pertanyaan opsional.</p>
          {TANYA_AKTIVITAS.map(([k, q]) => <label key={k} className="block text-sm font-bold">{q}<textarea rows={3} maxLength={2000} className="mt-1 w-full rounded-xl border border-emerald-200 p-3 text-base font-normal" value={refleksi.isi[k] ?? ""} onChange={e => setRefleksi({ ...refleksi, isi: { ...refleksi.isi, [k]: e.target.value } })} /></label>)}
          <label className="block text-sm font-bold">Realisasi durasi (menit)<input type="number" min={0} max={1440} className={`${isian} font-normal`} value={refleksi.menit} onChange={e => setRefleksi({ ...refleksi, menit: e.target.value })} /></label>
          <p role="alert" className="text-sm font-bold text-rose-700">{pesan}</p>
          <button className="tombol" disabled={sibuk} onClick={simpanRefleksi}>Simpan refleksi</button>
          <button className="ml-4 min-h-11 underline" onClick={() => { setRefleksi(null); setPesan(""); }}>Lewati</button>
        </Dialog>
      )}
      {ulang && (
        <Dialog judul="Jadwalkan ulang" onTutup={() => { setUlang(null); setPesan(""); }}>
          <p className="text-sm">“{ulang.a.title}” akan dibuat di waktu baru. Catatan lamanya tetap ada sebagai riwayat.</p>
          <label className="block text-sm font-bold">Tanggal baru<input type="date" className={isian} value={ulang.date} onChange={e => setUlang({ ...ulang, date: e.target.value })} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-bold">Jam mulai<input type="time" className={isian} value={ulang.start} onChange={e => setUlang({ ...ulang, start: e.target.value })} /></label>
            <label className="block text-sm font-bold">Jam selesai<input type="time" className={isian} value={ulang.end} onChange={e => setUlang({ ...ulang, end: e.target.value })} /></label>
          </div>
          <p role="alert" className="text-sm font-bold text-rose-700">{pesan}</p>
          <button className="tombol" disabled={sibuk} onClick={jadwalkanUlang}>Jadwalkan</button>
        </Dialog>
      )}
      {buang && (
        <Dialog judul="Hapus agenda" onTutup={() => { setBuang(null); setPesan(""); }}>
          <p>Hapus “{buang.title}”? Refleksi dan lampirannya ikut terhapus.</p>
          <p role="alert" className="text-sm font-bold text-rose-700">{pesan}</p>
          <button className="tombol" disabled={sibuk} onClick={() => hapus(buang, false)}>Hapus agenda ini</button>
          {buang.series_id && <button className="ml-4 min-h-11 underline" disabled={sibuk} onClick={() => hapus(buang, true)}>Hapus ini dan berikutnya</button>}
        </Dialog>
      )}
    </div>
  );
}
