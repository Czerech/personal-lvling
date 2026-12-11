// Prosty globalny magazyn stanu + zapis lokalny + powiadomienia "Systemu".
import { useSyncExternalStore } from "react";
import type { AppState, XpEvent } from "./types";
import { capXp, dayKey, followUps, accountLevel, totals } from "./xp";

const KEY = "personal-lvling-v1";

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function emptyState(): AppState {
  return {
    v: 1,
    updatedAt: new Date(0).toISOString(),
    profile: { name: "Łowca", budgetPLN: 200 },
    bookcases: [],
    books: [],
    workouts: [],
    series: [],
    events: [],
    rewards: [
      { id: uid(), name: "Nowy tom mangi", costXp: 600, pricePLN: 35 },
      { id: uid(), name: "Wyjście na kebaba", costXp: 300, pricePLN: 30 },
      { id: uid(), name: "Nowa koszulka treningowa", costXp: 1200, pricePLN: 80 },
    ],
    claims: [],
  };
}

function normalize(raw: Partial<AppState> | null): AppState {
  const base = emptyState();
  if (!raw || typeof raw !== "object") return base;
  return { ...base, ...raw, profile: { ...base.profile, ...(raw.profile ?? {}) } } as AppState;
}

function load(): AppState {
  try {
    const s = localStorage.getItem(KEY);
    return normalize(s ? JSON.parse(s) : null);
  } catch {
    return emptyState();
  }
}

let state: AppState = load();
const subs = new Set<() => void>();
const changeHooks = new Set<(s: AppState) => void>();

function emit() {
  subs.forEach((f) => f());
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* brak miejsca / tryb prywatny: aplikacja działa dalej w pamięci */
  }
}

export const store = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => subs.delete(f);
  },
  onLocalChange(f: (s: AppState) => void) {
    changeHooks.add(f);
    return () => changeHooks.delete(f);
  },
  // Zmiana wykonana przez użytkownika: zapis lokalny + powiadomienie synchronizacji.
  set(next: AppState) {
    state = { ...next, updatedAt: new Date().toISOString() };
    persist();
    emit();
    changeHooks.forEach((f) => f(state));
  },
  // Stan przyszedł z chmury: bez ponownego wysyłania.
  replaceFromRemote(remote: AppState) {
    state = normalize(remote);
    persist();
    emit();
  },
};

export function useApp(): AppState {
  return useSyncExternalStore(store.subscribe, store.get);
}

// --- Powiadomienia w stylu okienek Systemu ---
export interface Notice {
  id: string;
  title: string;
  lines: string[];
  tone: "xp" | "level" | "info" | "warn";
}
let notices: Notice[] = [];
const nsubs = new Set<() => void>();
export const noticeStore = {
  get: () => notices,
  subscribe(f: () => void) {
    nsubs.add(f);
    return () => nsubs.delete(f);
  },
  push(n: Omit<Notice, "id">) {
    const item = { ...n, id: uid() };
    notices = [...notices, item].slice(-4);
    nsubs.forEach((f) => f());
    setTimeout(() => noticeStore.dismiss(item.id), 4200);
  },
  dismiss(id: string) {
    notices = notices.filter((n) => n.id !== id);
    nsubs.forEach((f) => f());
  },
};
export const useNotices = () => useSyncExternalStore(noticeStore.subscribe, noticeStore.get);

// Wykonuje zmianę i przyznaje XP (z limitem dziennym, streakiem i questami).
export function act(
  change: (s: AppState) => AppState,
  award?: Omit<XpEvent, "id" | "at" | "date"> | Omit<XpEvent, "id" | "at" | "date">[]
) {
  const before = state;
  let next = change(before);
  const today = dayKey();
  const now = new Date().toISOString();
  const lines: string[] = [];
  const list = award ? (Array.isArray(award) ? award : [award]) : [];
  for (const a of list) {
    const xp = capXp(next, a.kind, a.xp, today);
    if (xp <= 0) {
      lines.push(`${a.label}: dzienny limit XP osiągnięty`);
      continue;
    }
    next = { ...next, events: [...next.events, { ...a, xp, id: uid(), at: now, date: today }] };
    lines.push(`${a.label}  +${xp} XP [${a.stat}]`);
  }
  if (list.length) {
    for (const f of followUps(before, next, today)) {
      next = { ...next, events: [...next.events, { ...f, id: uid(), at: now }] };
      lines.push(`${f.label}  +${f.xp} XP [${f.stat}]`);
    }
  }
  const lvBefore = accountLevel(totals(before).total).level;
  const lvAfter = accountLevel(totals(next).total).level;
  store.set(next);
  if (lines.length) noticeStore.push({ title: "Powiadomienie Systemu", lines, tone: "xp" });
  if (lvAfter > lvBefore) {
    noticeStore.push({ title: "Awans poziomu!", lines: [`Poziom ${lvBefore} → ${lvAfter}`, "Twój dom może wyglądać lepiej. Sprawdź pokoje."], tone: "level" });
  }
}

// Usunięcie obiektu cofa XP, które za niego przyznano.
export function removeWithXp(change: (s: AppState) => AppState, ref: string) {
  const next = change(state);
  store.set({ ...next, events: next.events.filter((e) => e.ref !== ref) });
}

export function exportJson(): string {
  return JSON.stringify(state, null, 2);
}

export function importJson(text: string) {
  const parsed = JSON.parse(text);
  if (!parsed || parsed.v !== 1) throw new Error("To nie jest kopia Personal Lvling.");
  store.set(normalize(parsed));
}
