// Model danych. Jeden dokument JSON na użytkownika (prototyp).
// W wersji produktowej każda kolekcja dostanie własną tabelę w Postgresie.

export type Stat = "STR" | "INT" | "WIL" | "KUL";

export type BookStatus = "do przeczytania" | "czytam" | "przeczytana";

export interface Bookcase {
  id: string;
  name: string;
  room: string; // np. "Salon", "Sypialnia"
  shelves: number; // liczba półek
  widthCm: number; // szerokość półki
  wood: string; // kolor drewna
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  pages: number;
  pagesRead: number;
  year: string;
  status: BookStatus;
  bookcaseId: string | null; // null = poza regałem (np. pożyczona)
  shelf: number; // 0 = górna półka
  pos: number; // kolejność na półce, od lewej
  color: string; // kolor grzbietu
  lentTo: string;
  addedAt: string;
}

export interface Workout {
  id: string;
  date: string; // YYYY-MM-DD, lokalnie
  type: string;
  minutes: number;
  note: string;
}

export interface Series {
  id: string;
  title: string;
  total: number; // liczba odcinków (0 = nieznana)
  watched: number;
  tvmazeId: number | null;
  color: string;
}

export interface XpEvent {
  id: string;
  at: string; // ISO, moment zapisu
  date: string; // YYYY-MM-DD, lokalnie
  stat: Stat;
  xp: number;
  label: string;
  ref: string | null; // id obiektu, który dał XP (usunięcie obiektu cofa XP)
  kind: string; // book_add, book_finish, pages, workout, episode, streak, quest
}

export interface Reward {
  id: string;
  name: string;
  costXp: number;
  pricePLN: number;
}

export interface Claim {
  id: string;
  rewardId: string;
  name: string;
  at: string;
  xp: number;
  pricePLN: number;
}

export interface AppState {
  v: 1;
  updatedAt: string;
  profile: { name: string; budgetPLN: number };
  bookcases: Bookcase[];
  books: Book[];
  workouts: Workout[];
  series: Series[];
  events: XpEvent[];
  rewards: Reward[];
  claims: Claim[];
}
