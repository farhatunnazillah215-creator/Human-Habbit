import RingkasGarden from "../components/RingkasGarden";
import { jatuhTempo } from "../lib/kebiasaan";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BarChart3, Bell, CalendarDays, Check, ChevronLeft, ChevronRight, Heart, HeartPulse, BookOpen, Sprout, Star } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { hariIni, jamKini, tambah, tanggalLokal, urut } from "../lib/waktu";
import { pop } from "../lib/sound";
import { jadwal } from "./Kebiasaan";
import hero from "../assets/hero.webp";
import semangat from "../assets/semangat.webp";
import maskot from "../assets/evaluasi.webp";

const format = (t: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("id-ID", { ...o, timeZone: "UTC" }).format(new Date(t + "T00:00:00Z"));
const geserBulan = (b: string, n: number) => { const d = new Date(b + "-01T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const salam = () => { const j = Number(jamKini().slice(0, 2)); return j >= 4 && j < 11 ? "pagi" : j >= 11 && j < 15 ? "siang" : j >= 15 && j < 18 ? "sore" : "malam"; };
const kotak = "rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm";

async function semua(buat: () => any): Promise<any[]> {
  const hasil: any[] = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await buat().order("id").range(i, i + 999);
    if (error) throw error;
    hasil.push(...data);
    if (data.length < 1000) return hasil;
  }
}
const Judul = ({ ikon, children }: { ikon: ReactNode; children: ReactNode }) => <h2 className="flex items-center gap-2 font-sans text-lg font-bold"><span className="text-green-700">{ikon}</span>{children}</h2>;

export default function Beranda() {
  const meta = useAuth().session?.user.user_metadata;
  const now = hariIni();
  const awalBulan = now.slice(0, 7) + "-01", senin = tambah(now, -urut(now));
  const sejak = senin < awalBulan ? senin : awalBulan;
  const [d, setD] = useState<Record<"habits" | "logs" | "reminders" | "tasks" | "goals" | "quran" | "jurnal", any[]> | null>(null);
  const [versi, setVersi] = useState(0);
  const [tugas, setTugas] = useState<any[]>([]);
  const [bulan, setBulan] = useState(now.slice(0, 7));
  const [pilih, setPilih] = useState(now);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState("");
  const minta = useRef(0);

  async function muat() {
    try {
      const [habits, logs, reminders, tasks, goals, quran, jurnal] = await Promise.all([
        semua(() => supabase!.from("habits").select("*")),
        semua(() => supabase!.from("habit_logs").select("habit_id,date").eq("done", true).gte("date", sejak)),
        semua(() => supabase!.from("reminders").select("*")),
        semua(() => supabase!.from("tasks").select("id,title,date,deadline,status,start_time").or(`date.gte.${sejak},deadline.eq.${now}`)),
        semua(() => supabase!.from("goals").select("status,updated_at")),
        semua(() => supabase!.from("quran_logs").select("date,page_start,page_end").gte("date", awalBulan)),
        semua(() => supabase!.from("journal_entries").select("date").gte("date", awalBulan)),
      ]);
      setD({ habits, logs, reminders, tasks, goals, quran, jurnal }); setGalat("");
    } catch { setGalat("Gagal memuat beranda. Periksa koneksi lalu coba lagi."); }
  }
  useEffect(() => { void muat(); }, []);
  useEffect(() => {
    const ke = ++minta.current;
    semua(() => supabase!.from("tasks").select("id,title,date,status").gte("date", bulan + "-01").lt("date", geserBulan(bulan, 1) + "-01"))
      .then(t => { if (ke === minta.current) setTugas(t); })
      .catch(() => setGalat("Gagal memuat agenda di kalender."));
  }, [bulan, versi]);

  const aktif = (d?.habits ?? []).filter(h => !h.archived).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const centang = new Set((d?.logs ?? []).map(l => l.habit_id + l.date));
  const hariKebiasaan = aktif.filter(h => jatuhTempo(h, now, centang));
  const beres = hariKebiasaan.filter(h => centang.has(h.id + now)).length;
  /** [selesai, terjadwal] dari sebuah tanggal sampai hari ini */
  function hitungSejak(awal: string) {
    let ada = 0, jadi = 0;
    for (let t = awal; t <= now; t = tambah(t, 1)) for (const h of aktif) if (h.measure_type === "mingguan" ? centang.has(h.id + t) : jadwal(h, t)) { ada++; if (centang.has(h.id + t)) jadi++; }
    return [jadi, ada];
  }
  const [bulanJadi, bulanAda] = hitungSejak(awalBulan);
  const [mingguJadi, mingguAda] = hitungSejak(senin);
  const persen = bulanAda ? Math.round((bulanJadi / bulanAda) * 100) : 0;

  async function tandai(id: string) {
    setSibuk(id);
    const q = supabase!.from("habit_logs");
    const { error } = centang.has(id + now) ? await q.delete().eq("habit_id", id).eq("date", now) : await q.upsert({ habit_id: id, date: now, done: true }, { onConflict: "habit_id,date" });
    if (error) setGalat("Gagal menyimpan kebiasaan."); else { pop(); await muat(); }
    setSibuk("");
  }

  async function tandaiTugas(id: string, status: string) {
    setSibuk(id);
    const { error } = await supabase!.from("tasks").update({ status }).eq("id", id);
    if (error) setGalat("Gagal mengubah tugas."); else { if (status === "selesai") pop(); await muat(); setVersi(v => v + 1); }
    setSibuk("");
  }
  const bulanIni = (t: string) => t.slice(0, 7) === now.slice(0, 7);
  const tugasHari = (d?.tasks ?? []).filter(t => t.status !== "batal" && t.status !== "dijadwalkan_ulang" && (t.date === now || (t.deadline === now && (t.status === "menunggu" || t.status === "berlangsung"))))
    .sort((a, b) => (a.start_time ?? "99").localeCompare(b.start_time ?? "99"));
  const selesai = (d?.tasks ?? []).filter(t => t.status === "selesai" && t.date <= now);
  const ringkasan: [number, string][] = [
    [selesai.filter(t => bulanIni(t.date)).length, "tugas selesai"],
    [(d?.goals ?? []).filter(g => g.status === "tercapai" && bulanIni(tanggalLokal(new Date(g.updated_at)))).length, "tujuan tercapai"],
    [(d?.quran ?? []).filter(q => bulanIni(q.date)).reduce((n, q) => n + q.page_end - q.page_start + 1, 0), "halaman Al-Qur’an"],
    [(d?.jurnal ?? []).filter(x => bulanIni(x.date)).length, "catatan jurnal"],
  ];
  const tugasMinggu = selesai.filter(t => t.date >= senin).length;
  const sematan = (d?.reminders ?? []).filter(r => r.pinned === "ya").sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0]?.text;

  const awal = bulan + "-01";
  const mulai = tambah(awal, -urut(awal));
  const jumlahHari = new Date(Date.UTC(Number(bulan.slice(0, 4)), Number(bulan.slice(5)), 0)).getUTCDate();
  const sel = Array.from({ length: Math.ceil((urut(awal) + jumlahHari) / 7) * 7 }, (_, i) => tambah(mulai, i));
  const agendaPilih = tugas.filter(t => t.date === pilih && t.status !== "batal" && t.status !== "dijadwalkan_ulang");
  const adaPengingat = d?.reminders.some(r => r.date && (r.repeat === "harian" ? r.date <= now : r.repeat === "mingguan" ? r.date <= now && urut(r.date) === urut(now) : r.date === now));

  return (
    <div className="space-y-4 text-slate-900">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2"><CalendarDays size={22} />{format(now, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
        <div className="flex items-center gap-2">
          <Link to="/pengingat" aria-label={adaPengingat ? "Pengingat, ada untuk hari ini" : "Pengingat"} className="relative grid h-11 w-11 place-items-center"><Bell size={24} />{adaPengingat && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-rose-500" />}</Link>
          <Link to="/profil" aria-label="Profil" className="grid h-12 w-12 place-items-center overflow-hidden rounded-full border-2 border-sky-200 bg-sky-100 font-bold">
            {meta?.avatar_url ? <img src={meta.avatar_url} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : (meta?.full_name?.[0] ?? "T")}
          </Link>
        </div>
      </div>
      {galat && <div role="alert" className={kotak}>{galat} <button className="min-h-11 font-bold underline" onClick={muat}>Coba lagi</button></div>}

      <header className="overflow-hidden rounded-3xl bg-gradient-to-b from-sky-200 to-sky-50 md:relative md:min-h-56">
        <img src={hero} alt="" className="w-full md:absolute md:bottom-0 md:right-0 md:h-full md:w-auto md:max-w-[62%] md:object-cover md:object-bottom md:[mask-image:linear-gradient(to_right,transparent,black_18%)]" />
        <div className="relative p-5 md:max-w-[46%] md:p-8">
          <h1 className="text-3xl leading-tight text-green-900 lg:text-4xl">Selamat {salam()},<br />{meta?.full_name?.split(" ")[0] ?? "Teman"} <Heart className="inline" size={26} /></h1>
          <blockquote className="mt-3 text-sm">“Dan barang siapa bertakwa kepada Allah, niscaya Dia akan membukakan jalan keluar baginya.”<footer>— QS. At-Talaq: 2</footer></blockquote>
          {sematan && <p className="mt-3 inline-block rounded-2xl bg-white/80 px-3 py-1 font-tulis text-xl">{sematan}</p>}
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="contents lg:flex lg:flex-col lg:gap-4">
        <RingkasGarden />
        <section className={`${kotak} order-1`}>
          <div className="flex items-center justify-between gap-3"><Judul ikon={<Sprout />}>Kebiasaan Hari Ini</Judul>{hariKebiasaan.length > 0 && <span className="font-bold">{beres} / {hariKebiasaan.length}</span>}</div>
          {hariKebiasaan.length > 0 && <progress aria-label="Progres kebiasaan hari ini" className="mt-2 w-full" value={beres} max={hariKebiasaan.length} />}
          {!d ? <p className="mt-2 text-sm">Memuat…</p> : !aktif.length ? (
            <div className="mt-2 flex items-center gap-3">
              <img src={semangat} alt="" className="w-20 mix-blend-multiply" />
              <div><p className="text-sm">Pot Habbi masih kosong. Tanam satu kebiasaan kecil, yuk!</p>
                <Link to="/kebiasaan?tambah" className="mt-1 inline-flex min-h-11 items-center rounded-full bg-green-800 px-5 font-bold text-white">Tambah Kebiasaan</Link></div>
            </div>
          ) : (<>
            {!hariKebiasaan.length && <p className="mt-2 text-sm">Tidak ada jadwal kebiasaan hari ini. Selamat beristirahat.</p>}
            <ul className="mt-1">
              {hariKebiasaan.map(h => { const ok = centang.has(h.id + now); return (
                <li key={h.id}><button role="checkbox" aria-checked={ok} disabled={sibuk === h.id} onClick={() => tandai(h.id)} className="flex min-h-11 w-full items-center gap-3 text-left">
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 ${ok ? "border-green-700 bg-green-700 text-white" : "border-slate-300"}`}>{ok && <Check size={14} />}</span>
                  <span className="text-xl" aria-hidden>{h.icon}</span><span className={`min-w-0 break-words ${ok ? "line-through opacity-60" : ""}`}>{h.name}</span>
                </button></li>
              ); })}
            </ul>
            <div className="flex items-end justify-between gap-3">
              <Link to="/kebiasaan" className="inline-flex min-h-11 items-center gap-2 font-bold text-green-800">Kelola kebiasaan <ArrowRight size={18} /></Link>
              <img src={semangat} alt="" className="w-16 mix-blend-multiply" />
            </div>
          </>)}
        </section>

        <section className={`${kotak} order-3`}>
          <Judul ikon={<BarChart3 />}>Progres Bulanan</Judul>
          <div className="mt-2 flex items-center justify-center gap-5">
            <div role="img" aria-label={`${persen}% selesai`} className="grid h-24 w-24 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(#4d7c0f ${persen}%, #e2e8f0 0)` }}>
              <div className="grid h-[4.5rem] w-[4.5rem] place-items-center rounded-full bg-white"><b className="text-xl">{persen}%</b></div>
            </div>
            <p className="text-center"><b className="block text-xl">{bulanJadi} / {bulanAda}</b>kebiasaan</p>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">{ringkasan.map(([n, label]) => <li key={label} className="rounded-2xl bg-slate-50 p-2 text-center"><b className="block text-lg">{n}</b>{label}</li>)}</ul>
          <p className="mt-2 flex items-center justify-center gap-2 rounded-full bg-amber-100 py-1.5 text-sm"><Star size={16} className="text-amber-500" />{!bulanAda ? "Mulai dari satu kebiasaan" : persen >= 70 ? "Luar biasa!" : persen >= 40 ? "Terus maju!" : "Pelan-pelan saja"}</p>
        </section>

        <section className={`${kotak} order-4`}>
          <Judul ikon={<BookOpen />}>Islamic Learning</Judul>
          <p className="mt-1 text-sm">Materi belum tersedia. Segera hadir.</p>
        </section>
        </div>

        <div className="contents lg:flex lg:flex-col lg:gap-4">
        <section className={`${kotak} order-2`}>
          <div className="flex flex-wrap items-center justify-between gap-2"><Judul ikon={<CalendarDays />}>Kalender</Judul>
            <div className="flex items-center">
              <button aria-label="Bulan sebelumnya" className="grid h-11 w-11 place-items-center" onClick={() => setBulan(geserBulan(bulan, -1))}><ChevronLeft /></button>
              <span className="w-36 text-center font-bold">{format(awal, { month: "long", year: "numeric" })}</span>
              <button aria-label="Bulan berikutnya" className="grid h-11 w-11 place-items-center" onClick={() => setBulan(geserBulan(bulan, 1))}><ChevronRight /></button>
            </div>
          </div>
          <div className="mt-1 grid grid-cols-7 text-center text-sm">
            {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map(h => <span key={h} className="py-1">{h}</span>)}
            {sel.map(t => t.startsWith(bulan)
              ? <button key={t} aria-label={format(t, { day: "numeric", month: "long" })} aria-pressed={t === pilih} onClick={() => setPilih(t)} className="flex min-h-10 flex-col items-center justify-center">
                  <span className={`grid h-8 w-8 place-items-center rounded-full ${t === now ? "bg-green-700 font-bold text-white" : t === pilih ? "bg-green-100 font-bold" : ""}`}>{Number(t.slice(8))}</span>
                  <span className={`h-1 w-1 rounded-full ${tugas.some(x => x.date === t && x.status !== "batal" && x.status !== "dijadwalkan_ulang") ? "bg-sky-500" : ""}`} />
                </button>
              : <span key={t} className="grid min-h-10 place-items-center text-slate-400">{Number(t.slice(8))}</span>)}
          </div>
          {pilih.startsWith(bulan) && pilih !== now && <p className="mt-2 text-sm">{format(pilih, { day: "numeric", month: "short" })}: {agendaPilih.length ? agendaPilih.map(t => t.title).join(", ") : "tidak ada agenda"}.</p>}
          <div className="mt-2 border-t border-slate-200 pt-2">
            <h3 className="text-sm font-bold">Agenda hari ini</h3>
            {d && !tugasHari.length && <p className="text-sm">Tidak ada agenda.</p>}
            {tugasHari.map(t => <label key={t.id} className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" className="h-5 w-5 shrink-0" checked={t.status === "selesai"} disabled={sibuk === t.id} onChange={e => tandaiTugas(t.id, e.target.checked ? "selesai" : "menunggu")} />
              <span className={`min-w-0 break-words ${t.status === "selesai" ? "line-through opacity-60" : ""}`}>{t.start_time && `${t.start_time.slice(0, 5)} `}{t.title}</span>
            </label>)}
            <Link className="inline-flex min-h-11 items-center text-sm underline" to="/agenda">Buka agenda</Link>
          </div>
        </section>

        <section className="order-5 flex items-start gap-3 rounded-3xl border border-green-200 bg-green-50 p-4">
          <img src={maskot} alt="" className="w-16 rounded-2xl mix-blend-multiply" />
          <div className="min-w-0 flex-1">
            <Judul ikon={<Sprout />}>Evaluasi Singkat</Judul>
            <p className="mt-1 text-sm">{!d ? "Memuat…" : `${mingguAda ? `Minggu ini kamu menyelesaikan ${mingguJadi} dari ${mingguAda} jadwal kebiasaan` : "Minggu ini belum ada jadwal kebiasaan"} dan ${tugasMinggu} tugas.`}{mingguAda > 0 && (mingguJadi / mingguAda >= 0.7 ? " Bagus sekali!" : " Lanjutkan satu per satu.")}</p>
            <div className="flex flex-wrap gap-x-4 text-sm font-bold text-green-800">
              <Link to="/kebiasaan" className="inline-flex min-h-11 items-center">Lihat detail</Link>
              <Link to="/jurnal?refleksi" className="inline-flex min-h-11 items-center">Tulis refleksi</Link>
            </div>
          </div>
        </section>

        <section className={`${kotak} order-6`}>
          <Judul ikon={<HeartPulse />}>Kesehatan Pribadi</Judul>
          <p className="mt-1 text-sm">Ruang privat untuk fitur kesehatan opsional.</p>
          <Link to="/kesehatan" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-green-800">Buka <ArrowRight size={16} /></Link>
        </section>
        </div>
      </div>
    </div>
  );
}
