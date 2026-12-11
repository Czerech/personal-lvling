// Dom gracza w przekroju (jak domek dla lalek), rysowany w stylu mangi:
// grube kontury tuszem, rastry z kropek, kreskowanie. Każdy pokój ma 5 wersji (tier).
import type { ReactNode } from "react";
import type { Book } from "../lib/types";

const INK = "#14121a";
const S = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const thin = { stroke: INK, strokeWidth: 2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export function MangaDefs() {
  return (
    <defs>
      <pattern id="tone" width="7" height="7" patternUnits="userSpaceOnUse">
        <circle cx="3.5" cy="3.5" r="1.3" fill={INK} opacity=".55" />
      </pattern>
      <pattern id="toneL" width="6" height="6" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r=".8" fill={INK} opacity=".4" />
      </pattern>
      <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="7" stroke={INK} strokeWidth="1.4" opacity=".6" />
      </pattern>
      <pattern id="planks" width="60" height="14" patternUnits="userSpaceOnUse">
        <rect width="60" height="14" fill="#c99a62" />
        <path d="M0 13.5H60M38 0V14" stroke={INK} strokeWidth="1.3" opacity=".7" />
      </pattern>
      <pattern id="tiles" width="24" height="12" patternUnits="userSpaceOnUse">
        <path d="M0 11.5H24M12 0V12" stroke={INK} strokeWidth="1.3" opacity=".6" />
      </pattern>
      <radialGradient id="glow">
        <stop offset="0" stopColor="#7fe0ff" stopOpacity=".9" />
        <stop offset="1" stopColor="#7fe0ff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="screen" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stopColor="#7fe0ff" />
        <stop offset="1" stopColor="#3a5bd9" />
      </linearGradient>
      <linearGradient id="night" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#1c2350" />
        <stop offset="1" stopColor="#5a4a8a" />
      </linearGradient>
    </defs>
  );
}

// --- elementy wspólne ---
function Room({ wall, floor = "url(#planks)", children }: { wall: string; floor?: string; children: ReactNode }) {
  return (
    <g>
      <rect width="360" height="220" fill={wall} />
      <rect width="360" height="220" fill="url(#toneL)" opacity=".5" />
      <rect y="176" width="360" height="44" fill={floor} {...thin} />
      <path d="M0 176H360" {...S} />
      {children}
    </g>
  );
}

function Window({ x, y, w = 70, h = 60, night = true }: { x: number; y: number; w?: number; h?: number; night?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={night ? "url(#night)" : "#bfe6ff"} {...S} />
      {night && <circle cx={x + w * 0.7} cy={y + h * 0.3} r={h * 0.13} fill="#fff6d0" />}
      {night && <path d={`M${x} ${y + h}l${w * 0.2} -${h * 0.3} ${w * 0.15} ${h * 0.15} ${w * 0.25} -${h * 0.35} ${w * 0.4} ${h * 0.5}`} fill="#0c0f24" />}
      <path d={`M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}`} {...thin} />
    </g>
  );
}

function Lamp({ x }: { x: number }) {
  return (
    <g>
      <path d={`M${x} 0V30`} {...thin} />
      <circle cx={x} cy="44" r="30" fill="url(#glow)" />
      <path d={`M${x - 14} 44 L${x - 8} 30 H${x + 8} L${x + 14} 44Z`} fill="#f2e7c9" {...thin} />
    </g>
  );
}

function Spines({ x, y, w, h, books, start }: { x: number; y: number; w: number; h: number; books: Book[]; start: number }) {
  // Rysuje grzbiety książek użytkownika na jednej półce (kolory z danych).
  const out: ReactNode[] = [];
  let cx = x + 2;
  let i = start;
  while (i < books.length) {
    const b = books[i];
    const bw = Math.max(4, Math.min(10, (b.pages || 250) / 45));
    if (cx + bw > x + w - 2) break;
    const bh = h - 4 - ((i * 7) % 6);
    out.push(<rect key={b.id} x={cx} y={y + h - bh} width={bw} height={bh} fill={b.color} stroke={INK} strokeWidth="1.2" />);
    cx += bw + 0.5;
    i++;
  }
  return <g data-next={i}>{out}</g>;
}

function MiniBookcase({ x, w, h, shelves, books, offset }: { x: number; w: number; h: number; shelves: number; books: Book[]; offset: number }) {
  const top = 176 - h;
  const sh = (h - 8) / shelves;
  const rows: ReactNode[] = [];
  let idx = offset;
  for (let s = 0; s < shelves; s++) {
    const y = top + 4 + s * sh;
    const fits = Math.floor((w - 8) / 7);
    rows.push(<Spines key={s} x={x + 4} y={y} w={w - 8} h={sh - 3} books={books} start={idx} />);
    idx += fits;
    rows.push(<path key={"p" + s} d={`M${x + 4} ${y + sh}H${x + w - 4}`} {...thin} />);
  }
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} fill="#7a4f2c" {...S} />
      <rect x={x + 4} y={top + 4} width={w - 8} height={h - 8} fill="#3b2516" />
      {rows}
    </g>
  );
}

// --- Biblioteka (INT) ---
export function LibraryRoom({ tier, books }: { tier: number; books: Book[] }) {
  const shown = books.filter((b) => b.bookcaseId);
  return (
    <Room wall="#e9dcc0">
      {tier >= 4 && <Window x={150} y={26} w={64} h={70} />}
      {tier >= 5 && (
        <g>
          <path d="M180 0V14" {...thin} />
          <path d="M150 14H210L200 30H160Z" fill="#e5c15a" {...thin} />
          <circle cx="180" cy="40" r="40" fill="url(#glow)" />
        </g>
      )}
      {tier < 5 && <Lamp x={tier >= 4 ? 300 : 230} />}
      <MiniBookcase x={20} w={tier >= 2 ? 110 : 80} h={tier >= 2 ? 140 : 100} shelves={tier >= 2 ? 3 : 2} books={shown} offset={0} />
      {tier >= 3 && <MiniBookcase x={tier >= 4 ? 232 : 250} w={90} h={140} shelves={3} books={shown} offset={Math.ceil(shown.length / 2)} />}
      {tier >= 5 && (
        <g>
          <path d="M120 176L150 40M140 176L170 40" {...S} />
          {[60, 85, 110, 135, 160].map((y) => (
            <path key={y} d={`M${120 + ((176 - y) / 136) * 30} ${y}h20`} {...thin} />
          ))}
        </g>
      )}
      {tier >= 3 && (
        <g>
          <path d="M150 176v-30q0-18 22-18h26q22 0 22 18v30" fill="#a8324a" {...S} />
          <rect x="144" y="146" width="82" height="20" rx="8" fill="#c2405a" {...S} />
          <path d="M150 150h70" stroke="url(#hatch)" />
        </g>
      )}
      {tier >= 2 && <ellipse cx="185" cy="196" rx="70" ry="10" fill="#6b4aa5" {...thin} />}
      {tier >= 5 && (
        <g>
          <circle cx="250" cy="190" r="24" fill="url(#glow)" />
          <path d="M236 192l14-8 14 8-14 6z" fill="#7fe0ff" {...thin} />
        </g>
      )}
    </Room>
  );
}

// --- Siłownia (STR) ---
function Dumbbell({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M${x} ${y}h26`} {...S} />
      <rect x={x - 6} y={y - 8} width="8" height="16" rx="2" fill="#333" {...thin} />
      <rect x={x + 24} y={y - 8} width="8" height="16" rx="2" fill="#333" {...thin} />
    </g>
  );
}

export function GymRoom({ tier }: { tier: number }) {
  return (
    <Room wall="#d7dde6" floor="#5d6470">
      <rect y="176" width="360" height="44" fill="url(#tiles)" />
      {tier >= 5 && <Window x={130} y={22} w={110} h={70} />}
      {tier >= 4 && (
        <g>
          <rect x="268" y="30" width="70" height="130" fill="#e8f6ff" {...S} />
          <path d="M280 50l20-14M282 80l36-26M290 110l40-30" stroke="#fff" strokeWidth="5" />
        </g>
      )}
      <Lamp x={tier >= 5 ? 90 : 180} />
      <rect x="20" y="186" width="120" height="14" rx="4" fill="#2f8f6b" {...S} />
      <Dumbbell x={38} y={180} />
      <Dumbbell x={88} y={180} />
      {tier >= 2 && (
        <g>
          <rect x="160" y="150" width="96" height="14" rx="5" fill="#2b2b33" {...S} />
          <path d="M172 164v14M244 164v14" {...S} />
        </g>
      )}
      {tier >= 3 && (
        <g>
          <path d="M150 176V70M266 176V70" {...S} strokeWidth={5} />
          <path d="M130 96H286" {...S} strokeWidth={4} />
          <rect x="124" y="76" width="12" height="40" rx="3" fill="#c0392b" {...thin} />
          <rect x="280" y="76" width="12" height="40" rx="3" fill="#c0392b" {...thin} />
        </g>
      )}
      {tier >= 4 && (
        <g>
          <path d="M40 0V40" {...thin} />
          <rect x="22" y="40" width="36" height="86" rx="16" fill="#b33a3a" {...S} />
          <rect x="22" y="40" width="36" height="86" rx="16" fill="url(#hatch)" opacity=".5" />
        </g>
      )}
      {tier >= 5 && (
        <g>
          <path d="M318 176v-20h18v20" fill="#e5c15a" {...thin} />
          <path d="M314 136h26l-4 20h-18z" fill="#f2d16b" {...S} />
        </g>
      )}
    </Room>
  );
}

// --- Sala kinowa (KUL) ---
export function CinemaRoom({ tier }: { tier: number }) {
  return (
    <Room wall={tier >= 4 ? "#3b2a52" : "#e4d3dc"} floor={tier >= 4 ? "#2a1e3a" : "url(#planks)"}>
      {tier >= 5 ? (
        <g>
          <rect x="40" y="20" width="280" height="120" fill="url(#screen)" {...S} />
          <path d="M60 120l60-50 40 30 50-60 90 80" fill="none" stroke="#fff" strokeWidth="3" opacity=".7" />
          <path d="M0 4H360" stroke="#ff5ca8" strokeWidth="5" />
        </g>
      ) : tier >= 3 ? (
        <g>
          <rect x="110" y="40" width="140" height="82" rx="4" fill="url(#screen)" {...S} />
          <rect x="130" y="140" width="100" height="36" fill="#2b2233" {...S} />
        </g>
      ) : (
        <g>
          <rect x="140" y="110" width="80" height="66" fill="#7a5a3a" {...S} />
          <rect x="146" y="64" width="68" height="50" rx="10" fill="#555" {...S} />
          <rect x="154" y="70" width="52" height="38" rx="6" fill="url(#screen)" {...thin} />
          <path d="M170 64l-12-16M190 64l12-16" {...thin} />
        </g>
      )}
      {tier >= 4 && tier < 5 && (
        <g>
          <rect x="28" y="40" width="54" height="76" fill="#ff5ca8" {...S} />
          <path d="M40 60h30M40 72h22" stroke={INK} strokeWidth="4" />
          <circle cx="55" cy="98" r="9" fill={INK} />
        </g>
      )}
      {tier >= 4 && (
        <g>
          <rect x="276" y="96" width="30" height="80" fill="#222" {...S} />
          <circle cx="291" cy="122" r="9" fill="#555" {...thin} />
          <circle cx="291" cy="152" r="11" fill="#555" {...thin} />
        </g>
      )}
      {tier >= 2 ? (
        <g>
          <path d="M70 200v-34q0-14 16-14h150q16 0 16 14v34" fill="#3f6fb8" {...S} />
          <rect x="62" y="172" width="198" height="26" rx="10" fill="#4f82cf" {...S} />
          <rect x="62" y="172" width="198" height="26" rx="10" fill="url(#tone)" opacity=".4" />
        </g>
      ) : (
        <ellipse cx="180" cy="198" rx="34" ry="10" fill="#e08a4a" {...S} />
      )}
      {tier >= 5 && (
        <g>
          <path d="M290 196l6-26h22l6 26z" fill="#fff" {...S} />
          <path d="M290 182h34" stroke="#e33" strokeWidth="5" />
          <circle cx="298" cy="168" r="5" fill="#fff6d0" {...thin} />
          <circle cx="312" cy="166" r="5" fill="#fff6d0" {...thin} />
        </g>
      )}
    </Room>
  );
}

// --- Dojo woli (WIL) ---
export function DojoRoom({ tier }: { tier: number }) {
  return (
    <Room wall="#efe6d0" floor="#c9c07a">
      <path d="M0 176h360M90 176v44M180 176v44M270 176v44" {...thin} />
      {tier >= 5 && <Window x={140} y={20} w={80} h={80} />}
      {tier >= 2 && (
        <g>
          <rect x="40" y="24" width="44" height="110" fill="#fbf7ec" {...S} />
          <path d="M50 46h24M62 46v30M50 88h24M54 100l16 20" stroke={INK} strokeWidth="4" />
        </g>
      )}
      <g>
        <rect x="244" y="150" width="14" height="26" fill="#f3efe0" {...thin} />
        <path d="M251 150q-6-10 0-18q6 8 0 18" fill="#ffb347" {...thin} />
        <circle cx="251" cy="138" r="22" fill="url(#glow)" />
      </g>
      {tier >= 3 && (
        <g>
          <ellipse cx="180" cy="186" rx="40" ry="10" fill="#7d3c98" {...S} />
          <rect x="290" y="150" width="34" height="26" fill="#8a5a3a" {...thin} />
          <path d="M307 150v-20" {...thin} />
          <circle cx="300" cy="126" r="12" fill="#3f8f4f" {...thin} />
          <circle cx="316" cy="132" r="10" fill="#3f8f4f" {...thin} />
        </g>
      )}
      {tier >= 4 && (
        <g>
          <path d="M96 150h60M100 160h56" {...S} />
          <path d="M100 146q30-10 56-6" fill="none" stroke="#ddd" strokeWidth="5" />
          <path d="M100 146q30-10 56-6" fill="none" stroke={INK} strokeWidth="1.5" />
        </g>
      )}
    </Room>
  );
}

export function LockedRoom({ name, level }: { name: string; level: number }) {
  return (
    <g>
      <rect width="360" height="220" fill="#22202b" />
      <rect width="360" height="220" fill="url(#hatch)" opacity=".5" />
      <rect x="160" y="88" width="40" height="34" rx="5" fill="#8a8796" {...S} />
      <path d="M168 88v-12a12 12 0 0 1 24 0v12" fill="none" {...S} stroke="#8a8796" strokeWidth={5} />
      <text x="180" y="150" textAnchor="middle" fill="#e8e6f0" fontSize="16" fontWeight="700">
        {name}
      </text>
      <text x="180" y="170" textAnchor="middle" fill="#a9a6b8" fontSize="13">
        odblokuj na poziomie {level}
      </text>
    </g>
  );
}
