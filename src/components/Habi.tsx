export type Ekspresi = "biasa" | "senang" | "semangat" | "tidur";

export default function Habi({ size = 96, senang = false, ekspresi }: { size?: number; senang?: boolean; ekspresi?: Ekspresi }) {
  const e = ekspresi ?? (senang ? "senang" : "biasa");
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={`Habbi si tanaman, sedang ${e}`} stroke="#463F35" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" overflow="visible">
      <g className="habi-badan">
        <g className="habi-daun" fill="#A9BC9C">
          <path d="M60 56q-2-14 1-24" fill="none" />
          <path d={e === "tidur" ? "M60 36C44 30 28 36 24 52c14 6 32 1 36-16Z" : "M60 38C42 44 24 34 23 17c19-3 35 5 37 21Z"} />
          <path d={e === "tidur" ? "M61 34c16-8 32-1 36 15-14 6-31 2-36-15Z" : e === "semangat" ? "M61 33C58 14 72 1 94 3c1 19-13 31-33 30Z" : "M61 33C64 16 80 8 99 13c-2 17-18 27-38 20Z"} />
          <path d="M33 23q12 6 21 12M86 17q-11 5-19 13" fill="none" strokeWidth="1.5" />
        </g>
        <path d="M29 65q31 5 62 0l-6 38q-3 11-25 11t-25-11Z" fill="#D9A383" />
        <path d="M24 56q36-6 72 0 3 7-1 12-35 5-70 0-4-5-1-12Z" fill="#C49070" />
        <g stroke="none" fill="#E58E86" opacity=".65"><ellipse cx="42" cy="91" rx="6" ry="3.5" /><ellipse cx="78" cy="91" rx="6" ry="3.5" /></g>
        {e === "tidur" ? <path d="M45 83q4 4 8 0M67 83q4 4 8 0" fill="none" />
          : e === "semangat" ? <path d="M45 85q4-6 8 0M67 85q4-6 8 0" fill="none" />
          : <g className="habi-mata" fill="#463F35" stroke="none"><circle cx="49" cy="83" r="3.5" /><circle cx="71" cy="83" r="3.5" /><g fill="#fff"><circle cx="50" cy="82" r="1" /><circle cx="72" cy="82" r="1" /></g></g>}
        {e === "semangat" ? <path d="M53 91q7 12 14 0Z" fill="#8F4F48" /> : e === "tidur" ? <circle cx="60" cy="94" r="2.5" fill="none" /> : <path d={e === "senang" ? "M54 91q6 7 12 0" : "M56 93q4 3 8 0"} fill="none" />}
      </g>
    </svg>
  );
}
