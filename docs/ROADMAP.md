# Plan rozwoju

## Faza 0: prototyp (gotowe)
- PWA, tryb lokalny + Supabase, logowanie e-mail.
- Biblioteczka z rysowanymi regałami, trening, seriale, sklep nagród.
- Silnik XP: limity dzienne, streaki, questy, rangi, 5 wersji wyglądu każdego pokoju.

## Faza 1: codzienne używanie (2–4 tyg.)
- Treningi szczegółowe: ćwiczenia, serie, ciężar, rekordy osobiste (PR) z bonusem XP.
- Seriale: sezony, lista „do obejrzenia”, filmy i anime (Jikan/TMDB).
- Biblioteczka: przeciąganie książek palcem, okładki, import z CSV/Goodreads, statystyki czytania.
- Questy tygodniowe i „quest awansowy” wymagany do zmiany rangi (np. 30-dniowy streak).
- Osiągnięcia (odznaki) i historia wszystkich XP.
- Przypomnienia push o streaku.

## Faza 2: grafika (równolegle, z ilustratorem)
- Style guide: kreska, paleta, rastry, proporcje. Jeden ilustrator albo spójny pipeline.
- Każdy pokój: 5 ilustracji bazowych w warstwach + dekoracje kupowane za XP.
- Postać gracza (chibi) zmieniająca strój z rangą, animacje awansu.
- Umowa z przeniesieniem autorskich praw majątkowych (warunek sprzedaży).
- Grafiki z AI tylko jako szkice: przy produkcie ryzyko prawne i niespójny styl.

## Faza 3: przygotowanie produktu
- Model danych: tabele per kolekcja (books, workouts, series, xp_events…) zamiast jednego JSON-a;
  łatwiejsze statystyki, mniejsze konflikty synchronizacji, eksport.
- Moduły jako „pluginy”: każdy obszar (nawyki, finanse, nauka języka, gry) dokłada zdarzenia XP.
- RODO: polityka prywatności, regulamin, eksport i usunięcie konta, umowa powierzenia z Supabase (region UE).
- Testy (Vitest + Playwright), CI na GitHub Actions, monitoring błędów.
- Wersje językowe (PL/EN).

## Faza 4: sprzedaż
- **Freemium**: 3 moduły i podstawowy dom za darmo.
- **Premium** (ok. 15–25 zł/mies. lub licencja dożywotnia): wszystkie moduły, motywy pokoi, statystyki.
- Płatności: Stripe (web) lub sklepy z aplikacjami (Capacitor; prowizja 15–30%).
- Kosmetyki za pieniądze, ale **nigdy sprzedaż XP** ani wymiana XP na gotówkę.
- Nagrody partnerskie: kody rabatowe księgarń i sklepów sportowych (afiliacja).
- B2B: wersja dla siłowni i trenerów (white-label, panel trenera z questami dla podopiecznych).

## Zasady prawne nagród
- Aplikacja nie wypłaca pieniędzy. XP odblokowuje wydanie budżetu, który użytkownik sam sobie wyznaczył.
- Przy nagrodach partnerskich XP wymienia się na kody rabatowe, nie na gotówkę.
- Nie używać nazw, postaci ani grafik z istniejących mang (np. Solo Leveling); inspiracja mechaniką jest w porządku.
