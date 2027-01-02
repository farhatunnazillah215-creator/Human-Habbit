import { Link } from "react-router-dom";
import Habi from "../components/Habi";
import { menu } from "../menu";
import { useAuth } from "../lib/auth";
import { supabase } from "../lib/supabase";
import AturSuara from "../components/AturSuara";

/** Halaman privat hanya dipintas dari Profil, bukan daftar umum lainnya. */
export const Pintasan = ({ privat = false }: { privat?: boolean }) => (
  <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
    {menu.filter(m => !m.utama && (privat || !m.privat)).map(({ path, pendek, Icon }) => (
      <Link key={path} to={path} className="kartu flex flex-col items-center gap-2"><Icon />{pendek}</Link>
    ))}
  </div>
);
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
      <Pintasan privat />
    </>
  );
}
