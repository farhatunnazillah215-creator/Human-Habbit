export type Suara = { aktif: boolean; volume: number };
const KUNCI = "hh-suara";
export function bacaSuara(): Suara {
  try { return { aktif: true, volume: 0.4, ...JSON.parse(localStorage.getItem(KUNCI) ?? "{}") }; }
  catch { return { aktif: true, volume: 0.4 }; }
}
export function simpanSuara(s: Suara) {
  try { localStorage.setItem(KUNCI, JSON.stringify(s)); } catch { /* penyimpanan tidak tersedia */ }
}
let ctx: AudioContext | undefined;
/** Bunyi "pop" lembut, dibuat langsung tanpa berkas audio. */
export function pop() {
  const { aktif, volume } = bacaSuara();
  if (!aktif || volume <= 0 || !window.AudioContext) return;
  ctx ??= new AudioContext();
  void ctx.resume();
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.frequency.setValueAtTime(520, t);
  o.frequency.exponentialRampToValueAtTime(260, t + 0.12);
  g.gain.setValueAtTime(volume * 0.3, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + 0.16);
}
