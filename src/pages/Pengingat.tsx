import { useState } from "react";
import Catatan from "../components/Catatan";
import { hariIni } from "../lib/waktu";

export default function Pengingat() {
  const ada = "Notification" in window;
  const [izin, setIzin] = useState(ada ? Notification.permission : "denied");
  return (<><h1 className="mb-4 text-3xl">Pengingat Diri</h1>
    <Catatan tabel="reminders"
      awal={() => ({ text: "", date: hariIni(), time: "", repeat: "sekali", pinned: "ya" })}
      bidang={[{ k: "text", label: "Pesan untuk dirimu", type: "area", wajib: true }, { k: "date", label: "Tanggal mulai", type: "date", wajib: true }, { k: "time", label: "Jam (opsional, waktu setempat)", type: "time" }, { k: "repeat", label: "Ulangi", opsi: ["sekali", "harian", "mingguan"] }, { k: "pinned", label: "Tampilkan di Ruang Diri", opsi: ["ya", "tidak"] }]}
      atas={() => (
        <div className="kartu bg-mentega/30 text-sm">
          <p>Pengingat berjam hanya muncul selama Human Habbit terbuka. Tidak ada notifikasi saat aplikasi ditutup.</p>
          {!ada ? <p>Browser ini tidak mendukung notifikasi, jadi pengingat tampil di dalam aplikasi.</p>
            : izin === "default" ? <button className="tombol mt-2" onClick={() => Notification.requestPermission().then(setIzin)}>Izinkan notifikasi</button>
            : <p>{izin === "granted" ? "Izin notifikasi diberikan." : "Notifikasi diblokir. Pengingat tampil di dalam aplikasi."}</p>}
        </div>
      )}
      item={r => <><p className="font-tulis text-2xl">{r.text}</p><p className="text-sm">{r.date}{r.time && `, ${r.time.slice(0, 5)}`}. {r.repeat}.</p></>} />
  </>);
}
