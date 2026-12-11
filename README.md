# Personal Lvling

Aplikacja do śledzenia życia w stylu „Systemu” z mangi: treningi, biblioteczka, seriale.
Za aktywności dostajesz XP, levelujesz postać, a Twój rysowany dom (biblioteka, siłownia,
sala kinowa, dojo) wygląda coraz lepiej. XP wydajesz w sklepie nagród na rzeczy, które
kupujesz z własnego miesięcznego budżetu.

PWA: jedna aplikacja na telefon i komputer, instalowana z przeglądarki, działa offline.

## Co jest w prototypie (faza 0)

| Moduł | Co działa |
|---|---|
| **Dom** | Okno statusu (poziom, ranga E→S, XP, streak), dom w przekroju z 4 pokojami w 5 wersjach wyglądu, questy dzienne, statystyki STR/INT/WIL/KUL |
| **Biblioteczka** | Rysowane regały odwzorowujące Twoje meble (półki × cm), grzbiety w skali liczby stron, wyszukiwarka podświetlająca książkę na półce, widok tabeli, dodawanie po tytule/ISBN (Google Books, Open Library), skan kodu aparatem (Chrome na Androidzie), przenoszenie dotknięciem półki, postęp czytania, „pożyczona komu” |
| **Trening** | Zapis treningu (rodzaj, minuty, data, notatka), minuty w ostatnich 8 tygodniach, historia |
| **Seriale** | Wyszukiwanie w TVMaze z automatyczną liczbą odcinków, +1 odcinek, cofanie pomyłek |
| **Nagrody** | Katalog nagród w XP i zł, miesięczny budżet, odbieranie i cofanie |
| **Profil** | Synchronizacja, kopia zapasowa JSON (pobieranie, schowek, przywracanie) |

### Zasady XP

| Aktywność | XP | Limit dzienny |
|---|---|---|
| Nowa książka | 5 INT | 50 |
| Czytanie | 1 INT za 2 strony | 100 |
| Przeczytana książka | 30 + strony/20 INT | 200 |
| Trening (dziś lub wczoraj) | 20 + minuty/2 STR (max 140) | 200 |
| Odcinek serialu | 8 KUL | 64 |
| Ukończony serial | 40 KUL | 80 |
| Pierwsza aktywność dnia (streak) | 5 + 2×dni WIL (max 40) | — |
| Quest dzienny | 25 WIL | 3 questy |

- Poziom konta: z poziomu L na L+1 trzeba 80 + 40×L XP. Rangi: E (1), D (10), C (20), B (35), A (50), S (70).
- Pokój ma 5 wersji wyglądu, które odblokowuje poziom jego statystyki: 1, 3, 6, 10, 15.
- Dojo woli odblokowuje się na 5. poziomie konta.
- Wydawanie XP w sklepie nie obniża poziomu. Usunięcie wpisu cofa przyznane za niego XP.
- Reguły są w `src/lib/xp.ts`.

## Uruchomienie lokalne

```bash
npm install
npm run dev
```

Bez konfiguracji aplikacja działa w **trybie lokalnym**: dane są w `localStorage` tej przeglądarki.

## Synchronizacja między urządzeniami (Supabase)

1. Utwórz projekt na supabase.com (albo użyj istniejącego, np. tego z system-2026).
2. SQL Editor → wklej `supabase/schema.sql` → Run. Tabela `app_state` ma RLS: każdy widzi tylko swoje dane.
3. Authentication → Providers → Email: włączone (opcjonalnie wyłącz „Confirm email” na czas testów).
4. Skopiuj `.env.example` do `.env.local` i wpisz wartości z Settings → API:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=...
   ```
Z ustawionymi zmiennymi aplikacja wymaga logowania i synchronizuje dane w czasie rzeczywistym.
Offline działa dalej na kopii lokalnej i wysyła zmiany po powrocie sieci (wygrywa nowszy zapis).

## Wdrożenie (Vercel)

1. vercel.com → Add New Project → zaimportuj repo `personal-lvling`.
2. Environment Variables: `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY`.
3. Deploy. Vite wykrywa się automatycznie.

Na telefonie otwórz adres i wybierz „Dodaj do ekranu głównego” (Android: menu ⋮, iOS: Udostępnij).

## Struktura

```
src/lib/types.ts       model danych
src/lib/xp.ts          silnik Systemu: XP, poziomy, rangi, streaki, questy, wygląd pokoi
src/lib/store.ts       stan aplikacji, zapis lokalny, przyznawanie XP, powiadomienia
src/lib/sync.ts        Supabase: logowanie, synchronizacja, realtime
src/lib/lookup.ts      Google Books, Open Library, TVMaze, skaner kodów
src/components/House.tsx     rysowany dom i pokoje (SVG, styl mangi)
src/components/Bookcase.tsx  rysowany regał z grzbietami książek
src/views/             ekrany: Dom, Biblioteczka, Trening, Seriale, Nagrody, Profil
supabase/schema.sql    tabela i reguły bezpieczeństwa
docs/ROADMAP.md        plan rozwoju do wersji komercyjnej
```
