---
project: Runing Adjuster
version: 1
status: draft
created: 2026-09-24
updated: 2026-10-05
prd_version: 1
main_goal: speed
top_blocker: capacity
milestone_id: mvp-training-plan-flow
milestone_seq: 1
milestone_status: open
---

# Roadmap: Runing Adjuster

> Wygenerowane z `context/foundation/prd.md` + auto-zbadanego baseline'u kodu.
> Edytuj w miejscu; archiwizuj gdy zostanie zastąpione.
> Slice'y poniżej są w kolejności zależności. Tabela "At a glance" to indeks.

## Milestone

**M-1: MVP — kompletny przepływ planu treningowego** — Status: open

- **Intent:** Dostarczyć cały wymagany (must-have) przepływ MVP z PRD: logowanie, wprowadzanie danych profilu, wygenerowanie i podgląd planu treningowego w kalendarzu, oraz zatwierdzanie odbytych treningów.
- **Source materials:** `context/foundation/prd.md` (v1)
- **Done when:** F-01 i wszystkie S-NN poniżej są `done`.
- **Scope anchors:** FR-001, FR-002, FR-004, FR-005, FR-006, US-01

## Vision recap

Początkujący biegacze nie wiedzą, od ilu kilometrów zacząć ani czy ich wyniki są dobre — a jedyną drogą do dobrego planu jest płatna subskrypcja. Runing Adjuster ma dać trafny, statyczny plan treningowy z progresją kilometrażu bez konieczności płacenia za subskrypcję.

## North star

**S-03: Użytkownik generuje plan treningowy i widzi go jako podsumowanie + kalendarz** — to dosłowna treść głównego kryterium sukcesu z PRD; reszta produktu nie ma wartości bez tego kroku.

> "Gwiazda przewodnia" (north star) = najmniejszy kompletny przepływ, który — jeśli zadziała — dowodzi, że produkt spełnia swój główny cel. Umieszczona tak wcześnie, jak pozwalają na to jej zależności (S-02, F-01), bo cała reszta ma sens tylko jeśli to zadziała.

## At a glance

| ID   | Change ID               | Outcome (user can …)                                                                                    | Prerequisites | PRD refs                 | Status      |
| ---- | ----------------------- | ------------------------------------------------------------------------------------------------------- | ------------- | ------------------------ | ----------- |
| F-01 | supabase-schema-as-code | (foundation) zmiany schematu Supabase idą przez wersjonowane migracje, nie ręczne edycje w SQL editorze | —             | NFR (prywatność profilu) | ready       |
| S-01 | supabase-auth           | użytkownik może się zalogować i wylogować                                                               | —             | FR-005                   | done        |
| S-02 | profile-data-entry      | użytkownik może wprowadzić i edytować dane profilu (kilometraż, poziom, cel/dystans, data zawodów)      | S-01, F-01    | FR-001                   | in-progress |
| S-03 | generate-training-plan  | użytkownik generuje plan treningowy i widzi go jako podsumowanie + kalendarz                            | S-02, F-01    | FR-002, FR-006, US-01    | in-progress |
| S-04 | log-training-session    | użytkownik loguje odbyty trening (opcjonalne pola, np. tempo) i go zatwierdza                           | S-03, F-01    | FR-004                   | in-progress |

## Baseline

Co już jest gotowe w kodzie na dzień `2026-09-24` (auto-zbadane + potwierdzone przez użytkownika).
Foundations poniżej zakładają, że to jest obecne i NIE odtwarzają tego od nowa.

- **Frontend:** present — Expo Router + React Native, taby w `src/app/(app)/_layout.tsx`, theming w `src/constants/theme.ts`
- **Backend / API:** absent (celowo) — brak własnego serwera; logika i dane idą przez Supabase jako BaaS
- **Data:** partial — tabela `profiles` + RLS istnieją (utworzone ręcznie w Supabase SQL editorze), ale brak schematu/migracji w repo i brak jakiegokolwiek schematu dla planów treningowych/treningów
- **Auth:** present — Supabase Auth okablowany (`src/lib/supabase.ts`, `src/hooks/use-auth.tsx`), `Stack.Protected` guard w `src/app/_layout.tsx`, ekran `src/app/sign-in.tsx`
- **Deploy / infra:** partial — CI (`.github/workflows/ci.yml`: lint + typecheck + unit tests) działa; cloud hosting i wdrożenie do sklepów mobilnych nie są zaimplementowane (celowo). Expo Go służy wyłącznie do developmentu/testów, a wymaganie wdrożenia 10xBuilder nie jest spełnione.
- **Observability:** absent — brak logowania błędów/metryk

## Foundations

### F-01: Supabase — schemat jako kod (migracje)

- **Outcome:** (foundation) Zmiany schematu Supabase (tabele, kolumny, RLS) są wprowadzane przez wersjonowane migracje (`supabase` CLI + katalog migracji w repo), zaczynając od zacommitowania istniejącej tabeli `profiles` + RLS jako pierwszej migracji.
- **Change ID:** supabase-schema-as-code
- **PRD refs:** NFR (prywatność profilu)
- **Unlocks:** S-02, S-03, S-04 (każdy dodaje nowe tabele/kolumny); zamyka lukę z `## Baseline` (Data: partial — brak wersjonowanego schematu) istotną dla NFR prywatności
- **Prerequisites:** — (zewnętrzny stan: istniejący projekt Supabase, już podłączony)
- **Parallel with:** —
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Bez wersjonowanych migracji każda przyszła zmiana schematu/RLS to ręczna, nierecenzowana edycja w SQL editorze — ryzykowne dla tabeli z danymi wrażliwymi; mały koszt teraz zapobiega dryfowi później.
- **Status:** ready

## Slices

### S-01: Użytkownik może się zalogować i wylogować

- **Outcome:** użytkownik może się zalogować i wylogować (dostarczone bezpośrednio w tej sesji — Supabase Auth okablowany, zweryfikowane ręcznie w Expo Go: rejestracja → natychmiastowe zalogowanie → wylogowanie → ponowne logowanie)
- **Change ID:** supabase-auth
- **PRD refs:** FR-005
- **Prerequisites:** — (zewnętrzny stan: istniejący projekt Supabase)
- **Parallel with:** —
- **Blockers:** —
- **Unknowns:** —
- **Risk:** — (już gotowe i zweryfikowane)
- **Status:** done

### S-02: Użytkownik może wprowadzić i edytować dane profilu

- **Outcome:** użytkownik może wprowadzić i edytować swoje dane profilu (kilometraż, poziom doświadczenia, cel/dystans, data zawodów)
- **Change ID:** profile-data-entry
- **PRD refs:** FR-001
- **Prerequisites:** S-01, F-01
- **Parallel with:** —
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Walidacja formatu danych wejściowych (FR-001) musi obsłużyć błędne dane bez wywalania możliwości wygenerowania planu (guardrail PRD: nigdy brak planu).
- **Status:** in-progress

### S-03: Użytkownik generuje plan treningowy i widzi go jako podsumowanie + kalendarz

- **Outcome:** użytkownik generuje plan treningowy i widzi jego podsumowanie od razu, a w kalendarzu — rozpisane, zaplanowane treningi
- **Change ID:** generate-training-plan
- **PRD refs:** FR-002, FR-006, US-01
- **Prerequisites:** S-02, F-01
- **Parallel with:** —
- **Blockers:** —
- **Unknowns:**
  - Dokładne wartości procentowe progresji kilometrażu per poziom doświadczenia nie są podane w PRD (`## Business Logic` mówi "procent zależny od poziomu" bez liczb). Owner: user. Block: yes.
- **Risk:** To najważniejszy przepływ (główne kryterium sukcesu) — błąd w regule progresji uderza we wszystkich użytkowników jednocześnie.
- **Status:** in-progress

### S-04: Użytkownik loguje odbyty trening i go zatwierdza

- **Outcome:** użytkownik wprowadza dane dotyczące odbytego treningu (np. tempo, pola opcjonalne) i go zatwierdza
- **Change ID:** log-training-session
- **PRD refs:** FR-004
- **Prerequisites:** S-03, F-01
- **Parallel with:** —
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Pola muszą pozostać opcjonalne (socratic note przy FR-004) — dodatkowe tarcie po każdym treningu zniechęci do regularnego używania.
- **Status:** in-progress

## Backlog Handoff

| Roadmap ID | Change ID               | Suggested issue title                                 | Ready for `/10x-plan` | GitHub Issue                                                 | Notes                                                                                               |
| ---------- | ----------------------- | ----------------------------------------------------- | --------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| F-01       | supabase-schema-as-code | Set up Supabase migrations (schema-as-code)           | yes                   | [#2](https://github.com/jacok1ng/x10-devs/issues/2)          | Run `/10x-plan supabase-schema-as-code`                                                             |
| S-01       | supabase-auth           | User sign-in / sign-out via Supabase                  | no                    | [#3](https://github.com/jacok1ng/x10-devs/issues/3) (closed) | Już zaimplementowane bezpośrednio (poza `/10x-plan`) — nic do zrobienia                             |
| S-02       | profile-data-entry      | Profile data entry (distance, level, goal, race date) | no                    | [#4](https://github.com/jacok1ng/x10-devs/issues/4)          | Czeka na F-01                                                                                       |
| S-03       | generate-training-plan  | Generate & view weekly training plan                  | no                    | [#6](https://github.com/jacok1ng/x10-devs/issues/6)          | Zablokowane — patrz Open Roadmap Questions #1 ([#5](https://github.com/jacok1ng/x10-devs/issues/5)) |
| S-04       | log-training-session    | Log a completed training session                      | no                    | [#7](https://github.com/jacok1ng/x10-devs/issues/7)          | Czeka na S-03                                                                                       |

GitHub milestone: [M-1](https://github.com/jacok1ng/x10-devs/milestone/1). Labels: `roadmap`, `type:foundation`/`type:slice`/`type:question`, `status:ready`/`status:proposed`/`status:blocked` (closed state conveys `done`).

## Open Roadmap Questions

1. **Jakie są dokładne progi procentowej progresji kilometrażu per poziom doświadczenia?** PRD (`## Business Logic`) mówi tylko "procent zależny od poziomu doświadczenia", bez konkretnych liczb ani listy poziomów. Owner: user. Block: S-03 (i pośrednio kształt pól "poziom" w S-02). Tracked in [#5](https://github.com/jacok1ng/x10-devs/issues/5).
2. **Wtórne kryterium sukcesu "możliwość porównywania się z innymi użytkownikami" nie ma żadnego FR/US w PRD.** Nie da się tego zroadmapować bez doprecyzowania zakresu (co dokładnie się porównuje, z kim, gdzie w UI). Owner: user. Block: — (nie blokuje istniejących slice'ów; nie dostanie własnego S-NN, dopóki się nie doprecyzuje). Nie ma osobnego issue (niebllokująca).

## Parked

- **Replanowanie po nieodbytym treningu (FR-003)** — Why parked: nice-to-have, jawnie wyłączone z zakresu MVP w `shape-notes.md` (decyzja o zawężeniu z 7- do 4-krokowego przepływu).
- **Adaptacyjne cykliczne pytanie o kontynuację po ok. miesiącu** — Why parked: część pierwotnego 7-krokowego przepływu, jawnie odłożona na kolejną iterację po MVP (`shape-notes.md`).
- **Integracja z zewnętrznymi urządzeniami/serwisami (Strava, Garmin)** — Why parked: PRD `## Non-Goals` — dane wprowadzane wyłącznie ręcznie w tej wersji.
- **Funkcje społecznościowe/zespołowe (grupy, trenerzy, wspólne plany)** — Why parked: PRD `## Non-Goals` — poza prostym porównywaniem się z innymi użytkownikami.
- **Inne dyscypliny poza bieganiem** — Why parked: PRD `## Non-Goals`.

## Milestone History

(Pusta — pierwszy milestone tego projektu.)

## Done

(Pusta na pierwszej generacji. `/10x-archive` dopisze wpis tutaj, gdy zmiana z pasującym Change ID zostanie zarchiwizowana.)
