import { NavLink, Outlet } from "react-router-dom";
import { menu } from "../menu";
import Habi from "./Habi";
import PemeriksaPengingat from "./PemeriksaPengingat";
export default function Layout() {
  return (
    <div className="min-h-screen md:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 overflow-y-auto border-r border-sage/50 bg-kertas p-4 md:block">
        <div className="mb-4 flex items-center gap-2"><Habi size={44} /><span className="font-judul text-xl">Human Habbit?</span></div>
        {menu.map(({ path, label, Icon }) => (
          <NavLink key={path} to={path} end className={({ isActive }) => `flex items-center gap-3 rounded-lg p-3 ${isActive ? "bg-sage/30 font-bold" : ""}`}><Icon size={20} />{label}</NavLink>
        ))}
      </aside>
      <main className="mx-auto max-w-4xl p-5 pb-28 md:p-10"><PemeriksaPengingat /><Outlet /></main>
      <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 flex border-t border-sage/50 bg-kertas pb-[env(safe-area-inset-bottom)] md:hidden">
        {menu.filter(m => m.utama).map(({ path, pendek, Icon }) => (
          <NavLink key={path} to={path} end className={({ isActive }) => `flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs ${isActive ? "bg-sage/30 font-bold" : ""}`}><Icon size={22} />{pendek}</NavLink>
        ))}
      </nav>
    </div>
  );
}
