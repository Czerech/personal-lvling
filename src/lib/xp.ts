// Silnik "Systemu": XP, poziomy, rangi, streaki, questy, poziomy pokoi.
import type { AppState, Stat, XpEvent } from "./types";

export const STAT_NAMES: Record<Stat, string> = {
  STR: "Siła",
  INT: "Intelekt",
  WIL: "Wola",
  KUL: "Kultura",
};

// Dzienne limity XP na rodzaj aktywności: nie da się "nafarmić" poziomu jednym wieczorem.
export const DAILY_CAP: Record<string, number> = {
  book_add: 50,
  pages: 100,
  book_finish: 200,
  workout: 200,
  episode: 64,
  series_finish: 80,
};

export function dayKey(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function parseDay(k: string): Date {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(k: string, n: number): string {
  const d = parseDay(k);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

// --- Poziom konta ---
const needAccount = (lvl: number) => 80 + 40 * lvl; // XP z poziomu lvl na lvl+1

export interface LevelInfo {
  level: number;
  into: number; // XP zdobyte w bieżącym poziomie
  need: number; // XP potrzebne do następnego
  total: number;
}

function levelFrom(total: number, need: (l: number) => number): LevelInfo {
  let level = 1;
  let rest = total;
  while (rest >= need(level)) {
    rest -= need(level);
    level++;
  }
  return { level, into: rest, need: need(level), total };
}

export const accountLevel = (total: number) => levelFrom(total, needAccount);
export const statLevel = (xp: number) => levelFrom(xp, (l) => 40 + 20 * l);

export const RANKS = [
  { rank: "E", from: 1 },
  { rank: "D", from: 10 },
  { rank: "C", from: 20 },
  { rank: "B", from: 35 },
  { rank: "A", from: 50 },
  { rank: "S", from: 70 },
];

export function rankOf(level: number) {
  let r = RANKS[0];
  for (const x of RANKS) if (level >= x.from) r = x;
  const next = RANKS[RANKS.indexOf(r) + 1];
  return { rank: r.rank, nextRank: next?.rank ?? null, nextAt: next?.from ?? null };
}

// Pokój ma 5 wersji wyglądu, zależnie od poziomu "swojej" statystyki.
export const TIER_AT = [1, 3, 6, 10, 15];
export function roomTier(statLvl: number): number {
  let t = 1;
  TIER_AT.forEach((at, i) => {
    if (statLvl >= at) t = i + 1;
  });
  return t;
}

// Pomieszczenia odblokowywane poziomem konta.
export const ROOMS = [
  { id: "library", name: "Biblioteka", stat: "INT" as Stat, unlock: 1 },
  { id: "gym", name: "Siłownia", stat: "STR" as Stat, unlock: 1 },
  { id: "cinema", name: "Sala kinowa", stat: "KUL" as Stat, unlock: 1 },
  { id: "dojo", name: "Dojo woli", stat: "WIL" as Stat, unlock: 5 },
];

// --- Podsumowania ---
export function totals(s: AppState) {
  const byStat: Record<Stat, number> = { STR: 0, INT: 0, WIL: 0, KUL: 0 };
  let total = 0;
  for (const e of s.events) {
    byStat[e.stat] += e.xp;
    total += e.xp;
  }
  const spent = s.claims.reduce((a, c) => a + c.xp, 0);
  return { total, byStat, spent, wallet: total - spent };
}

const ACTIVITY = new Set(["book_add", "pages", "book_finish", "workout", "episode", "series_finish"]);

export function activeDays(s: AppState): Set<string> {
  return new Set(s.events.filter((e) => ACTIVITY.has(e.kind)).map((e) => e.date));
}

// Streak = kolejne dni z jakąkolwiek aktywnością, licząc od dziś (albo od wczoraj, jeśli dziś jeszcze nic).
export function streak(s: AppState, today = dayKey()): number {
  const days = activeDays(s);
  let k = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(k)) {
    n++;
    k = addDays(k, -1);
  }
  return n;
}

export function bestStreak(s: AppState): number {
  const days = [...activeDays(s)].sort();
  let best = 0;
  let cur = 0;
  let prev = "";
  for (const d of days) {
    cur = prev && addDays(prev, 1) === d ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = d;
  }
  return best;
}

// --- Questy dzienne ---
export interface Quest {
  id: string;
  title: string;
  progress: number;
  goal: number;
  xp: number;
}

export function dailyQuests(s: AppState, today = dayKey()): Quest[] {
  const ev = s.events.filter((e) => e.date === today);
  const workouts = s.workouts.filter((w) => w.date === today).reduce((a, w) => a + w.minutes, 0);
  const pages = ev.filter((e) => e.kind === "pages").reduce((a, e) => a + Number(e.label.match(/\d+/)?.[0] ?? 0), 0);
  const domains = new Set(ev.filter((e) => ACTIVITY.has(e.kind)).map((e) => e.stat)); // STR / INT / KUL
  return [
    { id: "q-train", title: "Trening: 30 minut ruchu", progress: Math.min(workouts, 30), goal: 30, xp: 25 },
    { id: "q-read", title: "Przeczytaj 20 stron", progress: Math.min(pages, 20), goal: 20, xp: 25 },
    { id: "q-mix", title: "Aktywność w 2 różnych dziedzinach", progress: Math.min(domains.size, 2), goal: 2, xp: 25 },
  ];
}

// Zwraca zdarzenia, które należy dopisać po nowej aktywności (limit dzienny, streak, questy).
export function capXp(s: AppState, kind: string, xp: number, today = dayKey()): number {
  const cap = DAILY_CAP[kind];
  if (!cap) return xp;
  const used = s.events.filter((e) => e.date === today && e.kind === kind).reduce((a, e) => a + e.xp, 0);
  return Math.max(0, Math.min(xp, cap - used));
}

export function followUps(before: AppState, after: AppState, today = dayKey()): Omit<XpEvent, "id" | "at">[] {
  const out: Omit<XpEvent, "id" | "at">[] = [];
  const wasActive = activeDays(before).has(today);
  const isActive = activeDays(after).has(today);
  const hadStreakBonus = after.events.some((e) => e.kind === "streak" && e.date === today);
  if (!wasActive && isActive && !hadStreakBonus) {
    const n = streak(after, today);
    out.push({ date: today, stat: "WIL", xp: Math.min(5 + 2 * n, 40), label: `Streak: ${n} ${n === 1 ? "dzień" : "dni"} z rzędu`, ref: null, kind: "streak" });
  }
  for (const q of dailyQuests(after, today)) {
    const done = q.progress >= q.goal;
    const paid = after.events.some((e) => e.kind === "quest" && e.ref === q.id && e.date === today);
    if (done && !paid) out.push({ date: today, stat: "WIL", xp: q.xp, label: `Quest ukończony: ${q.title}`, ref: q.id, kind: "quest" });
  }
  return out;
}
