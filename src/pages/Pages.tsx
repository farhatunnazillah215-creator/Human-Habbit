import { Link } from "react-router-dom";
import Habi from "../components/Habi";
import { menu } from "../menu";
import { useAuth } from "../lib/auth";
import { supabase } from "../lib/supabase";
import { useEffect, useState } from "react";
import Agenda from "./Agenda";
import AturSuara from "../components/AturSuara";

const Pintasan = () => (
  <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
    {menu.filter(m => !m.utama).map(({ path, pendek, Icon }) => (
      <Link key={path} to={path} className="kartu flex flex-col items-center gap-2 odd:-rotate-1 even:rotate-1"><Icon />{pendek}</Link>
    ))}
  </div>
);
export function Beranda() {
  const { session } = useAuth();
  const [ingat, setIngat] = useState("Tidak semua hal harus selesai hari ini.");
  useEffect(() => { void supabase!.from("reminders").select("text").eq("pinned", "ya").order("updated_at", { ascending: false }).limit(1).then(({ data }) => data?.[0] && setIngat(data[0].text)); }, []);
  const jam = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" }).format(new Date()));
  const salam = jam < 11 ? "Selamat pagi" : jam < 15 ? "Selamat siang" : jam < 18 ? "Selamat sore" : "Selamat malam";
  const nama = session?.user.user_metadata.full_name?.split(" ")[0] ?? "Teman";
  return (
    <>
      <p className="font-tulis text-2xl text-zaitun">{new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "Asia/Jakarta" }).format(new Date())}</p>
      <h1 className="text-3xl md:text-5xl">{salam}, {nama}</h1>
      <div className="kartu mt-6 flex items-center gap-4 bg-mawar/20">
        <span className="selotip" /><Habi />
        <p className="font-tulis text-2xl">{ingat}</p>
      </div>
      <Agenda />
      <Pintasan />
    </>
  );
}
export function Segera({ judul }: { judul: string }) {
  return (
    <div className="kartu mt-4 text-center">
      <span className="selotip" /><div className="flex justify-center"><Habi /></div>
      <h1 className="text-3xl">{judul}</h1><p className="mt-2">Halaman ini belum dibuat. Fiturnya menyusul di tahap berikutnya.</p>
    </div>
  );
}
export function Profil() {
  const { session } = useAuth();
  return (
    <>
      <h1 className="text-3xl">Profil</h1>
      <div className="kartu mt-4">
        <p className="font-bold">{session?.user.user_metadata.full_name}</p>
        <p className="mb-4 break-all">{session?.user.email}</p>
        <button className="tombol" onClick={() => { Object.keys(localStorage).filter(k => k.startsWith("hh-draf-")).forEach(k => localStorage.removeItem(k)); void supabase?.auth.signOut({ scope: "local" }); }}>Keluar</button>
      </div>
      <AturSuara />
      <Pintasan />
    </>
  );
}
