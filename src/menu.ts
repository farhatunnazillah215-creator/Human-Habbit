import { Home, CalendarDays, Sprout, BookHeart, Target, BookOpen, Bell, Compass, HeartPulse, Settings } from "lucide-react";
export const menu = [
  { path: "/", label: "Beranda", pendek: "Beranda", Icon: Home, utama: true },
  { path: "/ruang", label: "Ruang Diri", pendek: "Ruang Diri", Icon: Sprout, utama: false },
  { path: "/agenda", label: "Agenda Harian", pendek: "Agenda", Icon: CalendarDays, utama: true },
  { path: "/kebiasaan", label: "Kebiasaan", pendek: "Kebiasaan", Icon: Sprout, utama: true },
  { path: "/jurnal", label: "Jurnalku", pendek: "Jurnal", Icon: BookHeart, utama: true },
  { path: "/tujuan", label: "Rencana & Tujuan", pendek: "Tujuan", Icon: Target, utama: false },
  { path: "/quran", label: "Catatan Al-Qur’an", pendek: "Qur’an", Icon: BookOpen, utama: false },
  { path: "/pengingat", label: "Pengingat Diri", pendek: "Pengingat", Icon: Bell, utama: false },
  { path: "/kesehatan", label: "Kesehatan Pribadi", pendek: "Kesehatan", Icon: HeartPulse, utama: false, privat: true },
  { path: "/panduan", label: "Panduan", pendek: "Panduan", Icon: Compass, utama: false },
  { path: "/profil", label: "Pengaturan", pendek: "Profil", Icon: Settings, utama: true },
];
