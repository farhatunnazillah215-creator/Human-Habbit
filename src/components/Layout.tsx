import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Heart } from "lucide-react";
import { menu } from "../menu";
import PemeriksaPengingat from "./PemeriksaPengingat";
import logo from "../assets/logo.webp";
import samping from "../assets/samping.webp";
export default function Layout() {
  const { pathname } = useLocation();
  return (
    <div className={`min-h-screen md:pl-60 ${pathname === "/" || pathname === "/agenda" ? "bg-emerald-50/50" : ""}`}>
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col overflow-y-auto border-r border-slate-200 bg-white text-slate-900 md:flex">
        <div className="flex items-center gap-2 p-4"><img src={logo} alt="" className="h-16 mix-blend-multiply" /><span className="font-judul text-xl leading-tight text-green-950">Human<br />Habbit</span></div>
        <nav aria-label="Menu" className="px-3">
          {menu.map(({ path, label, Icon }) => (
            <NavLink key={path} to={path} end className={({ isActive }) => `mb-0.5 flex min-h-11 items-center gap-3 rounded-2xl px-3 transition-colors ${isActive ? "bg-green-100 font-bold" : ""}`}><Icon size={20} strokeWidth={1.75} />{label}</NavLink>
          ))}
        </nav>
        <div className="mt-auto pt-4 [@media(max-height:850px)]:hidden">
          <p className="mx-6 rounded-3xl bg-amber-50 p-3 text-center text-sm">Terus tumbuh,<br />karena kamu berharga <Heart size={14} className="inline" /></p>
          <img src={samping} alt="" className="w-full" />
        </div>
      </aside>
      <main className="mx-auto max-w-6xl p-3 pb-36 md:p-6 md:pb-24"><PemeriksaPengingat /><div key={pathname} className="halaman"><Outlet /></div></main>
      <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {menu.filter(m => m.utama).map(({ path, pendek, Icon }) => (
          <NavLink key={path} to={path} end className={({ isActive }) => `flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs ${isActive ? "bg-green-100 font-bold" : ""}`}><Icon size={22} strokeWidth={1.75} />{pendek}</NavLink>
        ))}
      </nav>
    </div>
  );
}
