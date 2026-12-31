import { NavLink, Outlet, useLocation } from "react-router-dom";
import { menu } from "../menu";
import Habi from "./Habi";
import PemeriksaPengingat from "./PemeriksaPengingat";
export default function Layout() {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen md:pl-56">
      <aside className="fixed inset-y-0 left-0 hidden w-56 overflow-y-auto border-r border-bata/20 bg-kertas p-3 md:block">
        <div className="mb-4 flex items-center gap-2"><Habi size={44} /><span className="font-judul text-xl">Human Habbit</span></div>
        {menu.map(({ path, label, Icon }) => (
          <NavLink key={path} to={path} end className={({ isActive }) => `mb-0.5 flex min-h-11 items-center gap-3 rounded-full px-3 transition-colors ${isActive ? "bg-sage/40 font-bold" : ""}`}><Icon size={20} strokeWidth={1.75} />{label}</NavLink>
        ))}
      </aside>
      <main className="mx-auto max-w-6xl p-3 pb-36 md:p-6 md:pb-24"><PemeriksaPengingat /><div key={pathname} className="halaman"><Outlet /></div></main>
      <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 flex border-t border-sage/50 bg-kertas pb-[env(safe-area-inset-bottom)] md:hidden">
        {menu.filter(m => m.utama).map(({ path, pendek, Icon }) => (
          <NavLink key={path} to={path} end className={({ isActive }) => `flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs ${isActive ? "bg-sage/30 font-bold" : ""}`}><Icon size={22} strokeWidth={1.75} />{pendek}</NavLink>
        ))}
      </nav>
    </div>
  );
}
