import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BarChart3, Bell, CalendarDays, Check, ChevronLeft, ChevronRight, Heart, Sprout, Star } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { hariIni, jamKini, tambah, urut } from "../lib/waktu";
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
  const [d, setD] = useState<{ habits: any[]; logs: any[]; reminders: any[] } | null>(null);
  const [tugas, setTugas] = useState<any[]>([]);
  const [bulan, setBulan] = useState(now.slice(0, 7));
  const [pilih, setPilih] = useState(now);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState("");
  const minta = useRef(0);

  async function muat() {
    try {
      const [habits, logs, reminders] = await Promise.all([
        semua(() => supabase!.from("habits").select("*")),
        semua(() => supabase!.from("habit_logs").select("habit_id,date").gte("date", sejak)),
        semua(() => supabase!.from("reminders").select("*")),
      ]);
      setD({ habits, logs, reminders }); setGalat("");
    } catch { setGalat("Gagal memuat beranda. Periksa koneksi lalu coba lagi."); }
  }
  useEffect(() => { void muat(); }, []);
  useEffect(() => {
    const ke = ++minta.current;
    setTugas([]);
    semua(() => supabase!.from("tasks").select("id,title,date,status").gte("date", bulan + "-01").lt("date", geserBulan(bulan, 1) + "-01"))
      .then(t => { if (ke === minta.current) setTugas(t); })
      .catch(() => setGalat("Gagal memuat agenda di kalender."));
  }, [bulan]);

  const aktif = (d?.habits ?? []).filter(h => !h.archived).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const centang = new Set((d?.logs ?? []).map(l => l.habit_id + l.date));
  const hariKebiasaan = aktif.filter(h => jadwal(h, now));
  const beres = hariKebiasaan.filter(h => centang.has(h.id + now)).length;
  /** [selesai, terjadwal] dari sebuah tanggal sampai hari ini */
  function hitungSejak(awal: string) {
    let ada = 0, jadi = 0;
    for (let t = awal; t <= now; t = tambah(t, 1)) for (const h of aktif) if (jadwal(h, t)) { ada++; if (centang.has(h.id + t)) jadi++; }
    return [jadi, ada];
  }
  const [bulanJadi, bulanAda] = hitungSejak(awalBulan);
  const [mingguJadi, mingguAda] = hitungSejak(senin);
  const persen = bulanAda ? Math.round((bulanJadi / bulanAda) * 100) : 0;

  async function tandai(id: string) {
    setSibuk(id);
    const q = supabase!.from("habit_logs");
    const { error } = centang.has(id + now) ? await q.delete().eq("habit_id", id).eq("date", now) : await q.upsert({ habit_id: id, date: now }, { onConflict: "habit_id,date", ignoreDuplicates: true });
    if (error) setGalat("Gagal menyimpan kebiasaan."); else { pop(); await muat(); }
    setSibuk("");
  }

  const awal = bulan + "-01";
  const mulai = tambah(awal, -urut(awal));
  const jumlahHari = new Date(Date.UTC(Number(bulan.slice(0, 4)), Number(bulan.slice(5)), 0)).getUTCDate();
  const sel = Array.from({ length: Math.ceil((urut(awal) + jumlahHari) / 7) * 7 }, (_, i) => tambah(mulai, i));
  const agendaPilih = tugas.filter(t => t.date === pilih && t.status !== "batal");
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

      <header className="overflow-hidden rounded-3xl bg-gradient-to-b from-sky-200 to-sky-50 md:relative md:min-h-64">
        <img src={hero} alt="" className="w-full md:absolute md:bottom-0 md:right-0 md:h-full md:w-auto md:max-w-[62%] md:object-cover md:object-bottom md:[mask-image:linear-gradient(to_right,transparent,black_18%)]" />
        <div className="relative p-5 md:max-w-[46%] md:p-8">
          <h1 className="text-3xl leading-tight text-green-900 lg:text-4xl">Selamat {salam()},<br />{meta?.full_name?.split(" ")[0] ?? "Teman"} <Heart className="inline" size={26} /></h1>
          <blockquote className="mt-3 text-sm">“Dan barang siapa bertakwa kepada Allah, niscaya Dia akan membukakan jalan keluar baginya.”<footer>— QS. At-Talaq: 2</footer></blockquote>
          <Link to="/ruang" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-green-800 px-5 font-bold text-white">Lanjutkan harimu <ArrowRight size={18} /></Link>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={kotak}>
          <div className="flex items-center gap-3"><Judul ikon={<Sprout />}>Kebiasaan <span className="hidden sm:inline">Hari Ini</span></Judul><progress aria-label="Progres kebiasaan hari ini" className="w-0 min-w-0 flex-1" value={beres} max={hariKebiasaan.length || 1} /><span className="font-bold">{beres} / {hariKebiasaan.length}</span></div>
          <div className="mt-2 flex gap-2">
            <ul className="min-w-0 flex-1">
              {d && !hariKebiasaan.length && <li className="py-3">Belum ada kebiasaan untuk hari ini. <Link className="underline" to="/kebiasaan">Tambah kebiasaan</Link></li>}
              {hariKebiasaan.map(h => { const ok = centang.has(h.id + now); return (
                <li key={h.id}><button aria-pressed={ok} disabled={sibuk === h.id} onClick={() => tandai(h.id)} className="centang flex min-h-11 w-full items-center gap-3 text-left">
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${ok ? "border-green-700 bg-green-700 text-white" : "border-slate-300"}`}>{ok && <Check size={16} />}</span>
                  <span className="text-xl" aria-hidden>{h.icon}</span><span className={`truncate ${ok ? "line-through opacity-60" : ""}`}>{h.name}</span>
                </button></li>
              ); })}
            </ul>
            <div className="flex w-24 shrink-0 flex-col items-center justify-end sm:w-44">
              <p className="rounded-full bg-amber-100 px-4 py-3 text-center text-sm">{hariKebiasaan.length && beres === hariKebiasaan.length ? "Tuntas, hebat!" : "Semangat hari ini!"}</p>
              <img src={semangat} alt="" className="mt-1 w-full mix-blend-multiply" />
            </div>
          </div>
        </section>

        <section className={kotak}>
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
                  <span className={`h-1 w-1 rounded-full ${tugas.some(x => x.date === t && x.status !== "batal") ? "bg-sky-500" : ""}`} />
                </button>
              : <span key={t} className="grid min-h-10 place-items-center text-slate-400">{Number(t.slice(8))}</span>)}
          </div>
          {pilih.startsWith(bulan) && <p className="mt-2 truncate text-sm">{format(pilih, { day: "numeric", month: "short" })}: {agendaPilih.length ? agendaPilih.map(t => t.title).join(", ") : "tidak ada agenda"}. <Link className="underline" to="/agenda">Agenda</Link></p>}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className={kotak}>
          <Judul ikon={<BarChart3 />}>Progres Bulan Ini</Judul>
          <div className="mt-3 flex items-center justify-center gap-5">
            <div role="img" aria-label={`${persen}% selesai`} className="grid h-32 w-32 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(#4d7c0f ${persen}%, #e2e8f0 0)` }}>
              <div className="grid h-24 w-24 place-content-center justify-items-center rounded-full bg-white"><b className="text-2xl">{persen}%</b><Sprout size={18} className="text-green-700" /></div>
            </div>
            <p className="text-center"><b className="block text-xl">{bulanJadi} / {bulanAda}</b>kebiasaan</p>
          </div>
          <p className="mt-3 flex items-center justify-center gap-2 rounded-full bg-amber-100 py-2 text-sm"><Star size={16} className="text-amber-500" />{!bulanAda ? "Mulai dari satu kebiasaan" : persen >= 70 ? "Luar biasa!" : persen >= 40 ? "Terus maju!" : "Pelan-pelan saja"}</p>
        </section>

        <section className="flex flex-wrap items-center gap-4 rounded-3xl border border-green-200 bg-green-50 p-4 lg:col-span-2">
          <img src={maskot} alt="" className="w-28 rounded-2xl mix-blend-multiply" />
          <div className="min-w-52 flex-1">
            <Judul ikon={<Sprout />}>Evaluasi Singkat</Judul>
            <p className="mt-1 text-sm">{mingguAda ? `Kamu menyelesaikan ${mingguJadi} dari ${mingguAda} jadwal kebiasaan minggu ini. ${mingguJadi / mingguAda >= 0.7 ? "Bagus sekali! Tetap jaga semangatmu, ya." : "Tidak apa-apa, lanjutkan satu per satu."}` : "Belum ada jadwal kebiasaan minggu ini."}</p>
          </div>
          <Link to="/kebiasaan" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-green-300 bg-white px-5">Lihat Detail <ArrowRight size={18} /></Link>
        </section>
      </div>
    </div>
  );
}
