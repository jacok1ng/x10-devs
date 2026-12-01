# Redesign zgodny ze Stitch — Plan Brief

> Full plan: [plan.md](./plan.md)
> Research: [research.md](./research.md)

## What & Why

Runing Adjuster otrzyma stylistykę mobilnych ekranów Free Runner Training
Planner ze Stitch. Zmieniamy wygląd istniejących funkcji, nie przenosimy
funkcji i przykładowych danych z mocków.

## Starting Point

Istnieją tokeny, współdzielone komponenty i działające ekrany logowania,
profilu, podsumowania i kalendarza. Obecny motyw jest systemowy, fonty Stitch
nie są podłączone, a powłoka startowa nadal zawiera starterową stylistykę Expo.

## Desired End State

Spójny, stale ciemny interfejs: tonalne karty, koralowe CTA, cyjan/limonka
oraz Sora/Hanken Grotesk. Zachowane dane, walidacja, auth, generowanie planu,
potwierdzanie sesji i natywne kontrolki; bez nowej nawigacji.

## Key Decisions Made

| Decision | Choice | Why | Source |
| --- | --- | --- | --- |
| Motyw | Dark-only, także przy jasnym systemie | Zgodność z referencjami | Plan: user |
| Wzorzec | Screenshoty i HTML ekranów ponad sprzecznym DESIGN.md | Odtwarzamy widoczne designy | Research + Plan: user |
| Kontrolki | Zachować native tabs/pickery | Zachowanie interakcji; geometria platformy jest akceptowana | Plan: user |
| Grafiki | Ikony/efekty, bez fotografii | Bez nietrwałych zewnętrznych obrazów | Plan: user |
| Odbiór | Android/iOS; web smoke | Produkt i mocki są mobilne | Plan: user |
| Fonty | Lokalne zasoby pakietów Expo Google Fonts | Brak pobierania z CDN przy starcie | Plan: analiza |
| Tekst CTA | `#541200` na `#ff5722`, około 4.54:1 | Wariant S4 spełnia próg małego tekstu; S1 daje około 4.17:1 | Research + pomiar w Plan |
| Zakres | Istniejące funkcje i nazwa Runing Adjuster | Redesign bez rebrandingu i rozszerzania produktu | Change + Research |

## Scope

**In scope:** tokeny, fonty, splash/ciemna powłoka, shared UI,
logowanie/profil, Home, Calendar, stany błędne/puste/loading i dostępność.

**Out of scope:** jasny wariant, fotografie, PaceCraft, społeczność,
replanowanie, RPE, nowe metryki/chartsy, trasy i zmiany backendu/algorytmu.

## Architecture / Approach

Istniejące tokeny → istniejące komponenty → ekrany.
ThemeProvider, native tabs/Host i splash korzystają z tego samego ciemnego
kontraktu. UI jest odsłaniany po załadowaniu fontów; błąd fontu ma widoczną
diagnostykę zamiast cichego fallbacku. Bez nowej biblioteki UI/testowej.

## Phases at a Glance

| Phase | What it delivers | Key risk |
| --- | --- | --- |
| 1. Fundamenty | Motyw, fonty, tokeny, splash i nawigacja | Flash jasnego UI lub blokada startu |
| 2. Wspólne UI i formularze | Komponenty, logowanie i profil | Klawiatura, walidacja, native pickery |
| 3. Podsumowanie planu | Styl S1 na obecnych danych | Kopiowanie metryk/obietnic z mocka |
| 4. Kalendarz i sesje | Styl S3/S4 bez nowych funkcji | Regresja potwierdzania i dostępności |
| 5. Odbiór i dokumentacja | Regresje, dowody native, web smoke, reguły AGENTS | Pomylenie webowego podglądu z odbiorem native |

**Prerequisites:** dostęp MCP do Stitch, npm, konto testowe i backend
deweloperski; urządzenia/emulatory Android/iOS oraz build do odbioru splash.
**Estimated effort:** średni zakres wieloplikowego UI, pięć etapów;
odbiór na urządzeniach jest osobną bramką, nie deklaracją czasu pracy.

## Open Risks & Assumptions

- Brak urządzenia/builda pozostawia odpowiednie Manual pending; nie zmienia celu.
- Zmiana designów w Stitch wymaga jawnego porównania z wersją researchu.
- Używać wspieranych API SDK 57; native geometria nie musi być identyczna z HTML.

## Success Criteria (Summary)

- Wygląd ekranów potwierdzony na Androidzie/iOS, przy bazie 390 i próbach 360/430 oraz skali tekstu 1.3.
- Dotychczasowy przepływ działa; TypeScript, ESLint, istniejące testy i eksport web przechodzą.
- Jedyny stan wykonania jest w Progress pełnego planu; brak dowodów nie oznacza zaliczenia.

## References

[Change](./change.md) · [Research](./research.md) · [Stitch](https://stitch.withgoogle.com/projects/15128905486952736847) · [Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/)
