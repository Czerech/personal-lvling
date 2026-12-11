// Rysowany regał odpowiadający prawdziwemu meblowi: półki, szerokość w cm,
// grzbiety o grubości wynikającej z liczby stron. Wyszukane książki świecą.
import type { Book, Bookcase as BC } from "../lib/types";
import { MangaDefs } from "./House";

const PX = 6; // px na cm
const SHELF_H = 128;
const FRAME = 14;
const INK = "#14121a";

export const spineCm = (pages: number) => Math.max(0.8, (pages || 250) * 0.0065 + 0.4);

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}

export function shelfUsage(books: Book[], bc: BC, shelf: number) {
  return books.filter((b) => b.bookcaseId === bc.id && b.shelf === shelf).reduce((a, b) => a + spineCm(b.pages), 0);
}

function textOn(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const l = ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11;
  return l > 150 ? INK : "#fff";
}

interface Props {
  bc: BC;
  books: Book[];
  hits: Set<string> | null; // null = brak wyszukiwania
  selected: string | null;
  onPick: (b: Book) => void;
  onShelf: (shelf: number) => void;
}

export function Bookcase({ bc, books, hits, selected, onPick, onShelf }: Props) {
  const innerW = bc.widthCm * PX;
  const W = innerW + FRAME * 2;
  const H = bc.shelves * SHELF_H + FRAME * 2 + 10;
  const mine = books.filter((b) => b.bookcaseId === bc.id);

  return (
    <svg viewBox={`-4 -24 ${W + 8} ${H + 34}`} className="bookcase" role="img" aria-label={`Regał ${bc.name}`}>
      <MangaDefs />
      {/* korona i rama */}
      <path d={`M-2 -2 H${W + 2} L${W - 6} -16 H6 Z`} fill={bc.wood} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <rect x="0" y="0" width={W} height={H} fill={bc.wood} stroke={INK} strokeWidth="3.5" />
      <rect x="0" y="0" width={W} height={H} fill="url(#hatch)" opacity=".18" />
      {Array.from({ length: bc.shelves }, (_, s) => {
        const y = FRAME + s * SHELF_H;
        const row = mine.filter((b) => b.shelf === s).sort((a, b) => a.pos - b.pos);
        let x = FRAME;
        const used = row.reduce((a, b) => a + spineCm(b.pages), 0);
        const over = used > bc.widthCm;
        return (
          <g key={s}>
            <rect x={FRAME} y={y} width={innerW} height={SHELF_H - 10} fill="#2a1b12" onClick={() => onShelf(s)} style={{ cursor: "pointer" }} />
            <rect x={FRAME} y={y} width={innerW} height="22" fill="url(#tone)" opacity=".6" pointerEvents="none" />
            {row.map((b) => {
              const w = spineCm(b.pages) * PX;
              const h = 84 + (hash(b.id) % 26);
              const top = y + SHELF_H - 10 - h;
              const lit = hits?.has(b.id);
              const dim = hits && !lit;
              const sel = selected === b.id;
              const bx = x;
              x += w;
              if (bx + w > FRAME + innerW + 0.5) return null;
              const fs = Math.min(10, w * 0.62);
              const maxChars = Math.max(3, Math.floor((h - 40) / (fs * 0.62)));
              const label = b.title.length > maxChars ? b.title.slice(0, maxChars - 1) + "…" : b.title;
              return (
                <g
                  key={b.id}
                  className="spine"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPick(b);
                  }}
                  opacity={dim ? 0.28 : 1}
                  transform={lit || sel ? "translate(0 -8)" : undefined}
                  role="button"
                  aria-label={`${b.title}, półka ${s + 1}`}
                >
                  {lit && <rect x={bx - 3} y={top - 3} width={w + 6} height={h + 6} rx="3" fill="none" stroke="#5cc8ff" strokeWidth="5" />}
                  <rect x={bx} y={top} width={w} height={h} fill={b.color} stroke={INK} strokeWidth="1.6" />
                  <path d={`M${bx + 1} ${top + 10}h${w - 2}M${bx + 1} ${top + h - 12}h${w - 2}`} stroke={textOn(b.color)} strokeWidth="1.5" opacity=".6" />
                  {b.status === "przeczytana" && <circle cx={bx + w / 2} cy={top + h - 20} r={Math.min(3, w / 3)} fill="#f2d16b" stroke={INK} strokeWidth=".8" />}
                  {w >= 13 && (
                    <text
                      x={bx + w / 2 + 3.5}
                      y={top + h - 26}
                      transform={`rotate(-90 ${bx + w / 2 + 3.5} ${top + h - 26})`}
                      fontSize={fs}
                      fontWeight="700"
                      fill={textOn(b.color)}
                      pointerEvents="none"
                    >
                      {label}
                    </text>
                  )}
                  {sel && <rect x={bx - 2} y={top - 2} width={w + 4} height={h + 4} fill="none" stroke="#ff5ca8" strokeWidth="3" strokeDasharray="5 3" />}
                </g>
              );
            })}
            {row.some((b) => hits?.has(b.id)) && (
              <path
                d={`M${FRAME - 10} ${y + 46} l10 8 -10 8`}
                fill="#5cc8ff"
                stroke={INK}
                strokeWidth="2"
                pointerEvents="none"
              />
            )}
            <rect x={FRAME - 4} y={y + SHELF_H - 10} width={innerW + 8} height="10" fill={bc.wood} stroke={INK} strokeWidth="2.5" pointerEvents="none" />
            <text x={FRAME / 2} y={y + SHELF_H / 2} fontSize="10" fontWeight="700" fill={INK} textAnchor="middle" pointerEvents="none" opacity=".8">
              {s + 1}
            </text>
            {over && (
              <text x={FRAME + innerW - 4} y={y + 14} fontSize="11" fontWeight="700" fill="#ff7a7a" textAnchor="end" pointerEvents="none">
                przepełniona
              </text>
            )}
          </g>
        );
      })}
      <rect x="6" y={H} width="16" height="8" fill={INK} />
      <rect x={W - 22} y={H} width="16" height="8" fill={INK} />
    </svg>
  );
}
