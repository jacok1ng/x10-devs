---
project: "Runing Adjuster"
context_type: greenfield
created: 2026-09-14
updated: 2026-09-14
product_type: mobile
target_scale:
  users: medium
  qps: low
  data_volume: small
timeline_budget:
  mvp_weeks: 1
  hard_deadline: 2026-12-06
  after_hours_only: true
checkpoint:
  current_phase: 8
  phases_completed: [1, 2, 3, 4, 5, 6, 7]
  gray_areas_resolved:
    - topic: "pain category"
      decision: "Decision paralysis + missing capability (nie wiedzą od czego zacząć / jak ocenić wynik; brak darmowej ścieżki do planu)"
    - topic: "insight"
      decision: "Istniejące płatne narzędzia chowają prosty plan za paywallem — insight: dać trafny plan bez subskrypcji"
    - topic: "primary persona scope"
      decision: "Hobbyści-amatorzy, początkujący biegacze ogólnie (nie jedna organizacja)"
    - topic: "access model"
      decision: "Login (konto), płaski model uprawnień — brak ról"
    - topic: "MVP scope"
      decision: "Zawężono z 7-krokowego przepływu (z adaptacyjnym replanowaniem i cyklem miesięcznym) do 4-krokowego statycznego planu; replanowanie po nieodbytym treningu i pytanie 'co dalej po miesiącu' przesunięte na kolejną iterację"
    - topic: "FR-003 priority"
      decision: "Replanowanie po nieodbytym treningu zostaje nice-to-have, poza MVP, zgodnie z decyzją o zawężeniu"
    - topic: "FR-004 priority"
      decision: "Użytkownik jednak chce wprowadzanie/zatwierdzanie danych treningu (tempo itp.) jako must-have w MVP — niewielkie rozszerzenie ponad zawężony przepływ z Fazy 3"
    - topic: "product framing"
      decision: "product_type: mobile app; target_scale: medium (kilkanaście-100 osób); deadline: 2026-12-06 (23:59); praca po godzinach"
  frs_drafted: 6
  quality_check_status: accepted
---

# Runing Adjuster — Shape Notes

## Vision & Problem Statement

Osoby zaczynające przygodę z bieganiem nie wiedzą, od ilu kilometrów zacząć ani czy ich wyniki są dobre, czy złe — a jedyną drogą do dostania takiego planu jest kupno nietaniej subskrypcji (aplikacje, trenerzy personalni).

Istniejące płatne narzędzia chowają prosty, dobrze dobrany plan treningowy za paywallem; insight tego produktu to dostarczenie takiego planu bez konieczności płacenia za subskrypcję.

## User & Persona

Hobbyści-amatorzy: początkujący biegacze ogólnie, niezwiązani z jedną organizacją (nie klub, nie siłownia — indywidualni użytkownicy).

## Access Control

Login (konto — email/OAuth). Płaski model uprawnień: wszyscy zalogowani użytkownicy mają te same uprawnienia, brak ról.

## Success Criteria

### Primary

- Użytkownik wprowadza swoje dane (kilometraż, poziom, cel/dystans, data zawodów) i otrzymuje statyczny plan tygodniowy z progresją kilometrażu, widoczny jako kalendarz/lista treningów do wykonania.

### Secondary

- Możliwość porównywania się z innymi użytkownikami i ich treningami.

### Guardrails

- Nie może dojść do sytuacji, w której aplikacja nie zaproponuje użytkownikowi żadnego planu.

> Note: pierwotny przepływ (7 kroków) obejmował też adaptacyjne replanowanie po nieodbytym treningu i cykliczne pytanie o kontynuację po ok. miesiącu. Zawężono do 4 kroków (statyczny plan, bez replanowania) — te elementy wracają jako kolejna iteracja po pierwszej wersji, nie w MVP zakresie tej fazy.

## Functional Requirements

- FR-001: Użytkownik może wprowadzić swoje dane do aplikacji. Priority: must-have
  > Socratic: Counter-argument considered: "dane mogą być wprowadzone w złym formacie." Resolution: kept; dodajemy walidację formatu danych wejściowych.
- FR-002: Użytkownik może wygenerować dla siebie plan treningu biegowego, z progresją dostosowaną do poziomu doświadczenia z profilu. Priority: must-have
  > Socratic: Counter-argument considered: "jedna uniwersalna reguła progresji nie pasuje do wszystkich poziomów doświadczenia." Resolution: kept; reguła progresji przyjmuje różne parametry w zależności od zadeklarowanego poziomu.
- FR-003: Użytkownik może oznaczyć, że trening się nie odbył (opcjonalnie podając powód), co pozwala zreschedulować pozostały plan. Priority: nice-to-have
  > Socratic: Counter-argument considered: "reschedulowanie bez znajomości przyczyny (kontuzja vs lenistwo) może dać zły plan." Resolution: kept jako nice-to-have; przy oznaczeniu pytamy opcjonalnie o powód.
- FR-004: Użytkownik może wprowadzić dane dotyczące treningu (np. tempo, pola opcjonalne) i go zatwierdzić. Priority: must-have
  > Socratic: Counter-argument considered: "dodatkowy krok tarcia po każdym treningu może zniechęcać do regularnego używania." Resolution: kept; pola są opcjonalne, można zatwierdzić bez ich wypełniania.
- FR-005: Użytkownik może się zalogować i wylogować. Priority: must-have
  > Socratic: No counter-argument considered; stands as written.
- FR-006: Użytkownik ma dostęp do kalendarza z treningami wraz z ich podglądem. Priority: must-have
  > Socratic: No counter-argument considered; stands as written.

## User Stories

### US-01: Użytkownik generuje plan treningowy i przegląda go w kalendarzu

- **Given** zalogowany użytkownik, który wprowadził swoje dane (kilometraż, poziom, cel/dystans, data zawodów)
- **When** klika przycisk generowania planu
- **Then** widzi podsumowanie wygenerowanego planu treningowego, a wchodząc do kalendarza — rozpisane, zaplanowane treningi

#### Acceptance Criteria

- Plan musi obejmować cały wybrany okres (do daty zawodów lub ustalonego horyzontu)
- Podsumowanie planu jest widoczne od razu po wygenerowaniu, bez dodatkowej nawigacji
- Kalendarz pokazuje wszystkie zaplanowane treningi z ich szczegółami (dystans, dzień)

## Business Logic

Aplikacja co tydzień zwiększa dystans treningowy o procent zależny od poziomu doświadczenia użytkownika, dążąc do celu na dzień zawodów.

Reguła przyjmuje jako wejście dane podane przez użytkownika: obecny kilometraż, poziom doświadczenia, cel/dystans i datę zawodów. Jej wynikiem jest tygodniowy plan treningowy — konkretne dystanse do przebiegnięcia w kolejnych tygodniach, aż do daty zawodów. Użytkownik spotyka tę regułę od razu po wprowadzeniu danych (podsumowanie wygenerowanego planu) oraz później w kalendarzu, gdzie widzi rozpisane, zaplanowane treningi wynikające z tej progresji.

## Non-Functional Requirements

- Dane profilu użytkownika (wiek, waga, wyniki, historia treningów) nie są udostępniane osobom trzecim ani widoczne dla innych użytkowników bez wyraźnej zgody.

## Non-Goals

- Bez integracji z zewnętrznymi urządzeniami/serwisami (np. Strava, Garmin) — dane wprowadzane wyłącznie ręcznie w tej wersji.
- Bez funkcji społecznościowych/zespołowych poza prostym porównywaniem się z innymi użytkownikami (Secondary success criterion) — brak grup, trenerów, wspólnych planów.
- Bez innych dyscyplin poza bieganiem.

## Quality cross-check

All checked elements present — no gaps. quality_check_status: accepted.
