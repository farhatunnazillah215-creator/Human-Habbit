// Mengikuti zona waktu perangkat (WIB, WITA, WIT, atau lainnya).
export const tanggalLokal = (d: Date) => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
export const hariIni = () => tanggalLokal(new Date());
export const jamKini = () => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
export const tambah = (s: string, n: number) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const urut = (s: string) => (new Date(s + "T00:00:00Z").getUTCDay() + 6) % 7;
