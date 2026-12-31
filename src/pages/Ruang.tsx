import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Habi from "../components/Habi";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { hariIni, jamKini, tambah, urut } from "../lib/waktu";
import { pop } from "../lib/sound";
import { jadwal, hitung } from "./Kebiasaan";
import { Pintasan } from "./Pages";
import Refleksi from "../components/Refleksi";

const TABEL = ["tasks", "habits", "habit_logs", "goals", "journal_entries", "quran_logs", "reminders"];
const format = (t: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("id-ID", { ...o, timeZone: "UTC" }).format(new Date(t + "T00:00:00Z"));
const geserBulan = (b: string, n: number) => { const d = new Date(b + "-01T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const hariBulan = (b: string) => Array.from({ length: 31 }, (_, i) => tambah(b + "-01", i)).filter(t => t.startsWith(b));
const persen = (a: number, b: number) => (b ? Math.round((a / b) * 100) : null);
const BOBOT: Record<string, number> = { tinggi: 0, sedang: 1, rendah: 2 };
const tanaman = (n: number) => (n >= 21 ? "🌳" : n >= 7 ? "🪴" : n >= 3 ? "🌿" : n >= 1 ? "🌱" : "🌰");

async function muatSemua(tabel: string) {
  const hasil: any[] = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await supabase!.from(tabel).select("*").order("id").range(i, i + 999);
    if (error) throw error;
    hasil.push(...data);
    if (data.length < 1000) return hasil;
  }
}

export default function Ruang() {
  const { session } = useAuth();
  const [d, setD] = useState<Record<string, any[]> | null>(null);
  const [galat, setGalat] = useState("");
  const now = hariIni();
  const [bulan, setBulan] = useState(now.slice(0, 7));
  const [pilih, setPilih] = useState(now);
  async function muat() {
    try {
      const isi = await Promise.all(TABEL.map(muatSemua));
      setD(Object.fromEntries(TABEL.map((t, i) => [t, isi[i]]))); setGalat("");
    } catch { setGalat("Gagal memuat ruangmu. Periksa koneksi, dan pastikan semua skrip SQL sudah dijalankan."); }
  }
  useEffect(() => { void muat(); }, []);
  if (!d) return galat ? <div role="alert" className="kartu">{galat} <button className="tombol" onClick={muat}>Coba lagi</button></div>
    : <div className="kartu flex items-center gap-3"><Habi /><p>Membuka jurnalmu…</p></div>;

  const aktif = d.habits.filter(h => !h.archived);
  const centang = new Set(d.habit_logs.map(l => l.habit_id + l.date));
  const sudah = (h: any, t: string) => centang.has(h.id + t);
  const tugasHari = d.tasks.filter(t => t.date === now || (t.deadline === now && t.status === "menunggu"))
    .sort((a, b) => BOBOT[a.priority] - BOBOT[b.priority] || (a.start_time ?? "99").localeCompare(b.start_time ?? "99"));
  const dihitung = tugasHari.filter(t => t.status !== "batal");
  const beres = dihitung.filter(t => t.status === "selesai").length;
  const habitHari = aktif.filter(h => jadwal(h, now));
  const habitBeres = habitHari.filter(h => sudah(h, now)).length;

  function rekap(b: string) {
    const tugas = d!.tasks.filter(t => t.date.startsWith(b) && t.date <= now && t.status !== "batal");
    const selesai = tugas.filter(t => t.status === "selesai").length;
    let jadwalnya = 0, dilakukan = 0;
    for (const t of hariBulan(b).filter(t => t <= now)) for (const h of aktif) if (jadwal(h, t)) { jadwalnya++; if (sudah(h, t)) dilakukan++; }
    return { selesai, tugas: persen(selesai, tugas.length), habit: persen(dilakukan, jadwalnya) };
  }
  const ini = rekap(now.slice(0, 7)), lalu = rekap(geserBulan(now.slice(0, 7), -1));
  const banding = (a: number | null, b: number | null) => (a === null || b === null ? "" : a === b ? "sama dengan bulan lalu" : `${a > b ? "naik" : "turun"} ${Math.abs(a - b)} poin dari bulan lalu`);
  const bulanIni = (t: string) => t.startsWith(now.slice(0, 7));
  const tercapai = d.goals.filter(g => g.status === "tercapai" && bulanIni(g.updated_at));
  const pencapaian = d.journal_entries.filter(j => bulanIni(j.date) && j.achievements).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const halaman = d.quran_logs.filter(q => bulanIni(q.date)).reduce((n, q) => n + q.page_end - q.page_start + 1, 0);

  async function ubahStatus(id: string, status: string) {
    const { error } = await supabase!.from("tasks").update({ status }).eq("id", id);
    if (error) return setGalat("Gagal mengubah tugas.");
    if (status === "selesai") pop();
    void muat();
  }
  async function siram(h: any) {
    const q = supabase!.from("habit_logs");
    const { error } = sudah(h, now) ? await q.delete().eq("habit_id", h.id).eq("date", now) : await q.insert({ habit_id: h.id, date: now });
    if (error) return setGalat("Gagal menyimpan kebiasaan.");
    pop(); void muat();
  }
  const kegiatan = (t: string) => [
    ...d.tasks.filter(x => x.date === t).map(x => ["■", "text-langit", `Tugas: ${x.title} (${x.status})${x.start_time ? ", " + x.start_time.slice(0, 5) : ""}`]),
    ...aktif.filter(h => jadwal(h, t)).map(h => [sudah(h, t) ? "●" : "○", "text-zaitun", `Kebiasaan: ${h.name}${sudah(h, t) ? " (selesai)" : ""}`]),
    ...d.journal_entries.filter(x => x.date === t).map(x => ["♥", "text-mawar", `Jurnal: ${x.title}`]),
    ...d.quran_logs.filter(x => x.date === t).map(x => ["★", "text-bata", `Al-Qur’an: ${x.surah}`]),
  ];
  const jam = Number(jamKini().slice(0, 2));
  const salam = jam < 11 ? "Selamat pagi" : jam < 15 ? "Selamat siang" : jam < 18 ? "Selamat sore" : "Selamat malam";
  const ingat = d.reminders.filter(r => r.pinned === "ya").sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0]?.text ?? "Tidak semua hal harus selesai hari ini.";

  return (
    <div className="grid gap-8 lg:grid-cols-5">
      {galat && <p role="alert" className="kartu lg:col-span-5">{galat}</p>}
      <header className="kartu flex flex-col-reverse items-center gap-4 bg-sage/30 sm:flex-row sm:justify-between lg:col-span-5">
        <span className="selotip" />
        <div>
          <p className="font-tulis text-2xl text-zaitun">{format(now, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
          <h1 className="text-3xl md:text-5xl">{salam}, {session?.user.user_metadata.full_name?.split(" ")[0] ?? "Teman"}</h1>
          <p className="mt-2">{dihitung.length || habitHari.length ? `Hari ini: ${beres} dari ${dihitung.length} tugas dan ${habitBeres} dari ${habitHari.length} kebiasaan selesai.` : "Halaman hari ini masih kosong."}</p>
          <p className="mt-4 inline-block -rotate-1 bg-mentega/60 px-4 py-2 font-tulis text-2xl">{ingat}</p>
        </div>
        <Habi size={150} senang={beres + habitBeres > 0} />
      </header>

      <section className="kartu lg:col-span-3">
        <h2 className="text-2xl">Fokus hari ini</h2>
        {dihitung.length > 0 && <progress aria-label="Progres tugas hari ini" className="w-full accent-zaitun" value={beres} max={dihitung.length} />}
        {!tugasHari.length && <p>Belum ada tugas. Nikmati jedanya, atau tulis satu rencana.</p>}
        <ul className="divide-y divide-dashed divide-sage">
          {tugasHari.map(t => (
            <li key={t.id} className="flex flex-wrap items-center gap-3 py-3">
              <input type="checkbox" className="h-6 w-6 accent-zaitun" aria-label={`Selesaikan ${t.title}`} checked={t.status === "selesai"} onChange={e => ubahStatus(t.id, e.target.checked ? "selesai" : "menunggu")} />
              <div className="flex-1">
                <p className={t.status === "menunggu" ? "font-bold" : "line-through opacity-60"}>{t.title}</p>
                <p className="text-sm">{t.start_time && `${t.start_time.slice(0, 5)}${t.end_time ? "–" + t.end_time.slice(0, 5) : ""}. `}Prioritas {t.priority}.{t.deadline && ` Tenggat ${format(t.deadline, { day: "numeric", month: "short" })}.`}</p>
              </div>
              <select aria-label={`Status ${t.title}`} className="min-h-11 rounded-lg border border-sage bg-kertas" value={t.status} onChange={e => ubahStatus(t.id, e.target.value)}><option value="menunggu">Menunggu</option><option value="selesai">Selesai</option><option value="batal">Batal</option></select>
            </li>
          ))}
        </ul>
        <Link className="underline" to="/agenda">Buka agenda lengkap</Link>
      </section>

      <section className="kartu rotate-1 bg-langit/20 lg:col-span-2">
        <span className="selotip" />
        <h2 className="text-2xl">Bulan {format(now, { month: "long" })}</h2>
        <p className="font-judul text-5xl">{ini.selesai}</p><p>tugas diselesaikan</p>
        {([["Penyelesaian tugas", ini.tugas, lalu.tugas], ["Konsistensi kebiasaan", ini.habit, lalu.habit]] as const).map(([label, a, b]) => (
          <div key={label} className="mt-3">
            <p className="font-bold">{label}: {a === null ? "belum ada data" : `${a}%`}</p>
            {a !== null && <progress className="w-full accent-zaitun" value={a} max={100} />}
            <p className="text-sm">{banding(a, b)}</p>
          </div>
        ))}
        {halaman > 0 && <p className="mt-3">📖 {halaman} halaman Al-Qur’an.</p>}
        {tercapai.map(g => <p key={g.id}>🎯 Tercapai: {g.title}</p>)}
        {pencapaian.map(j => <p key={j.id} className="font-tulis text-xl">✿ {j.achievements}</p>)}
      </section>

      <section className="lg:col-span-5">
        <h2 className="text-2xl">Kebun kebiasaan</h2>
        <div className="mt-2 flex h-28 items-end gap-2" role="img" aria-label="Konsistensi 7 hari terakhir">
          {Array.from({ length: 7 }, (_, i) => tambah(now, i - 6)).map(t => {
            const list = aktif.filter(h => jadwal(h, t)); const p = persen(list.filter(h => sudah(h, t)).length, list.length);
            return <div key={t} className="flex flex-1 flex-col items-center justify-end text-xs"><span>{p === null ? "–" : p + "%"}</span><span className="w-full rounded-t-full bg-sage" style={{ height: `${(p ?? 0) * 0.7}px` }} />{format(t, { weekday: "short" })}</div>;
          })}
        </div>
        {!aktif.length && <p className="kartu mt-3">Belum ada benih. Tanam kebiasaan pertamamu.</p>}
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {aktif.map(h => {
            const s = hitung(h, new Set(d.habit_logs.filter(l => l.habit_id === h.id).map(l => l.date)));
            return (
              <article key={h.id} className="kartu text-center odd:-rotate-1">
                <p className="text-5xl" aria-hidden>{tanaman(s.kini)}</p>
                <h3 className="font-bold">{h.icon} {h.name}</h3>
                <p className="text-sm">Runtutan {s.kini}, terpanjang {s.terpanjang}. Selesai {s.persen}% sejak mulai.</p>
                {jadwal(h, now) ? <button className="tombol mt-2" aria-pressed={sudah(h, now)} onClick={() => siram(h)}>{sudah(h, now) ? "✓ Sudah hari ini" : "Tandai selesai"}</button> : <p className="mt-2 text-sm">Hari ini istirahat.</p>}
              </article>
            );
          })}
        </div>
        <Link className="mt-3 inline-block underline" to="/kebiasaan">Buka Habit Tracker dan riwayatnya</Link>
      </section>

      <section className="kartu lg:col-span-3">
        <span className="selotip" />
        <div className="flex items-center justify-between">
          <button className="min-h-11 px-3 text-2xl" aria-label="Bulan sebelumnya" onClick={() => setBulan(geserBulan(bulan, -1))}>‹</button>
          <h2 className="text-xl">{format(bulan + "-01", { month: "long", year: "numeric" })}</h2>
          <button className="min-h-11 px-3 text-2xl" aria-label="Bulan berikutnya" onClick={() => setBulan(geserBulan(bulan, 1))}>›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map(h => <span key={h} className="text-xs">{h}</span>)}
          {Array.from({ length: urut(bulan + "-01") }, (_, i) => <span key={i} />)}
          {hariBulan(bulan).map(t => (
            <button key={t} aria-label={format(t, { day: "numeric", month: "long" })} aria-pressed={t === pilih} onClick={() => setPilih(t)} className={`min-h-12 rounded-md ${t === pilih ? "bg-mentega/70 font-bold" : t === now ? "bg-sage/30" : ""}`}>
              {Number(t.slice(8))}<span className="block text-[10px] leading-none">{[...new Map(kegiatan(t).map(k => [k[1], k])).values()].map(k => <span key={k[1]} className={k[1]}>{k[0] === "○" ? "●" : k[0]}</span>)}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm"><span className="text-langit">■</span> tugas <span className="text-zaitun">●</span> kebiasaan <span className="text-mawar">♥</span> jurnal <span className="text-bata">★</span> Al-Qur’an</p>
      </section>

      <aside className="kartu -rotate-1 bg-mawar/20 lg:col-span-2">
        <h2 className="text-xl">{format(pilih, { weekday: "long", day: "numeric", month: "long" })}</h2>
        {!kegiatan(pilih).length && <p>Belum ada catatan di tanggal ini.</p>}
        {kegiatan(pilih).map((k, i) => <p key={i}><span className={k[1]}>{k[0]}</span> {k[2]}</p>)}
      </aside>

      <div className="lg:col-span-5"><Refleksi /><Pintasan /></div>
    </div>
  );
}
