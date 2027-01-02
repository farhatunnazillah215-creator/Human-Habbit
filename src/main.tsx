import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./lib/auth";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Beranda from "./pages/Beranda";
import Ruang from "./pages/Ruang";
import { Profil, Segera } from "./pages/Pages";
import { menu } from "./menu";
import Agenda from "./pages/Agenda";
import Tujuan from "./pages/Tujuan";
import Kebiasaan from "./pages/Kebiasaan";
import Quran from "./pages/Quran";
import Jurnal from "./pages/Jurnal";
import Pengingat from "./pages/Pengingat";
import Panduan from "./pages/Panduan";
import Kesehatan from "./pages/Kesehatan";
import "./index.css";
function App() {
  const { session, loading } = useAuth();
  if (loading) return <p className="p-10 text-center">Membuka ruangmu…</p>;
  if (!session) return <Login />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Beranda />} />
        <Route path="/ruang" element={<Ruang />} />
        <Route path="/profil" element={<Profil />} />
        <Route path="/panduan" element={<Panduan />} />
        <Route path="/kesehatan" element={<Kesehatan />} />
        <Route path="/quran" element={<Quran />} />
        <Route path="/jurnal" element={<Jurnal />} />
        <Route path="/pengingat" element={<Pengingat />} />
        <Route path="/tujuan" element={<Tujuan />} />
        <Route path="/kebiasaan" element={<Kebiasaan />} />
        <Route path="/agenda" element={<><h1 className="text-3xl">Agenda Harian</h1><Agenda /></>} />
        {menu.filter(m => m.path !== "/" && m.path !== "/profil" && !["/agenda", "/tujuan", "/kebiasaan", "/quran", "/jurnal", "/pengingat", "/panduan", "/kesehatan", "/ruang"].includes(m.path)).map(m => <Route key={m.path} path={m.path} element={<Segera judul={m.label} />} />)}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
ReactDOM.createRoot(document.getElementById("root")!).render(<React.StrictMode><BrowserRouter><AuthProvider><App /></AuthProvider></BrowserRouter></React.StrictMode>);
