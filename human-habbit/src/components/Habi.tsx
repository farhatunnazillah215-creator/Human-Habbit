export default function Habi({ size = 96, senang = false }: { size?: number; senang?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Habi si tunas" stroke="#3C4037" strokeWidth="2" strokeLinecap="round">
      <path d="M50 52V34" fill="none" />
      <path d="M50 36C30 40 20 28 20 16c16-2 29 5 30 20Z" fill="#A6B394" />
      <path d="M50 34C52 18 66 10 82 13c0 14-13 24-32 21Z" fill="#A6B394" />
      <path d="M27 54h46l-6 36q-17 6-34 0Z" fill="#C88D72" />
      <rect x="23" y="49" width="54" height="11" rx="4" fill="#C88D72" />
      {senang ? <path d="M38 70q3-5 6 0M56 70q3-5 6 0" fill="none" /> : <path d="M41 69v2M59 69v2" />}
      <path d="M44 77q6 6 12 0" fill="none" />
    </svg>
  );
}
