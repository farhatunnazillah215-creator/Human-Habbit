import { useState } from "react";
import Habi from "../components/Habi";
import { supabase } from "../lib/supabase";
export default function Login() {
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);
  async function masuk() {
    if (!supabase) return;
    setProses(true); setGalat("");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });
    if (error) { setGalat("Gagal masuk. Periksa koneksi lalu coba lagi."); setProses(false); }
  }
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="kartu w-full max-w-sm -rotate-1 text-center">
        <span className="selotip" />
        <div className="flex justify-center"><Habi size={132} senang /></div>
        <h1 className="text-4xl">Human Habbit?</h1>
        <p className="mt-2">Ruang kecil untuk mengelola dirimu.</p>
        <p className="mb-6 font-tulis text-2xl text-zaitun">tumbuh sesuai ritmemu</p>
        <button className="tombol w-full" onClick={masuk} disabled={!supabase || proses}>{proses ? "Menghubungkan…" : "Masuk dengan Google"}</button>
        {!supabase && <p className="mt-3 text-sm">Supabase belum diatur. Isi <code>.env.local</code> sesuai README.</p>}
        {galat && <p role="alert" className="mt-3 text-sm text-red-800">{galat}</p>}
      </div>
    </main>
  );
}
