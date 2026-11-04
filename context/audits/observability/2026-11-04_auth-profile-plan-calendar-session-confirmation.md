---
type: observability-audit
date: 2026-11-04 20:44
mode: audit
commit: b76edcf
branch: main
dirty_tree: true
areas: [auth, profile, plan-calendar, session-confirmation]
area_source: foundation
runtime_proof: not-run
error_tracker: none-found-in-repo
previous_report: null
findings: { critical: 0, high: 1, medium: 5, low: 1 }
---

# Audyt observability — auth, profil, plan i treningi (2026-11-04)

## 1. TL;DR

- Błędy odczytu profilu trafiają do stanu hooka, którego ekran profilu nie odczytuje; formularz może wyglądać jak nowy, pusty profil.
- Warstwa UI redukuje wiele błędów Supabase do samego `message`, przez co kody, statusy i szczegóły operacji nie są dostępne do diagnozy.
- Niepowodzenie podczas zastępowania planu może nastąpić już po usunięciu poprzedniego planu; zapis nie jest atomowy.
- Audyt jest statyczny. Aplikacja nie jest wdrożona, a zachowanie zewnętrznego monitoringu nie zostało potwierdzone.

## 2. Model przechwytywania

- **Runtime:** mobilna aplikacja Expo / React Native z Expo Router. Root layout opakowuje router w `AuthProvider` i chroni trasy przez `Stack.Protected` (`src/app/_layout.tsx:10-18, 30-39`).
- **Backend i dane:** aplikacja korzysta z `@supabase/supabase-js`; klient powstaje w `src/lib/supabase.ts:67-82`. Nie znaleziono własnego serwera, workerów ani kolejki w kodzie objętym audytem.
- **Tracker i granice:** nie znaleziono SDK trackera, wywołań `capture*`, globalnego handlera błędów ani app-level error boundary w `src/**` i zależnościach `package.json`. To opis repozytorium, nie wniosek o ustawieniach usług zewnętrznych.
- **Logowanie:** przegląd kodu aplikacji nie znalazł wywołań loggera ani `console.error/warn/log`. Błędy auth są zwracane jako tekst (`src/hooks/use-auth.tsx:50-58`); błędy planu są zapisywane w stanie hooka (`src/hooks/use-training-plan.ts:204-210, 250-256`).
- **Pamięć sesji:** na natywnych platformach `LargeSecureStore` szyfruje wartość i przechowuje klucz w SecureStore, a szyfrogram w AsyncStorage (`src/lib/supabase.ts:7-18, 22-46`). Na webie używa AsyncStorage bez szyfrowania (`src/lib/supabase.ts:37-45`).
- **Wdrożenie i tożsamość zdarzeń:** użytkownik potwierdził, że aplikacja nie jest wdrożona. Nie można zweryfikować logów Expo, monitoringu projektu Supabase, alertów ani tagów środowiska; nie są traktowane jako ustalone braki.

**Założenia poza repo:** brak środowiska produkcyjnego potwierdzony przez użytkownika. Logowanie/monitoring w Expo lub Supabase oraz reguły alertów: niezweryfikowane.

## 3. Co dociera do trackera

Ocena statyczna; żadna z poniższych ścieżek nie była uruchamiana jako runtime probe.

| Kształt błędu                                         | Zachowanie aplikacji                                                                      | Log aplikacji                                     | Tracker                                                                  | Wniosek                                                                                |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Błąd Supabase podczas auth/profilu/planu              | Wynik bywa zamieniany na tekst albo stan UI; odczyt profilu nie pokazuje błędu na ekranie | Brak jawnego wywołania loggera w kodzie aplikacji | Brak app-level wywołania trackera w repo; integracja zewnętrzna nieznana | Statycznie: część błędów jest widoczna wyłącznie w UI, część nie jest tam prezentowana |
| Brak klucza SecureStore przy istniejącym szyfrogramie | `decrypt()` zwraca `null`; warstwa auth może potraktować sesję jak nieobecną              | Brak jawnego logu aplikacji                       | Nieznane poza repo                                                       | Błąd jest zrównany z brakiem sesji                                                     |
| Nieoczekiwany wyjątek poza obsługiwanymi ścieżkami    | Brak app-level boundary widocznej w repo                                                  | Zależne od Expo / platformy                       | Nieznane poza repo                                                       | Nie można ustalić zachowania platformowego bez uruchomienia                            |

## 4. Systemowe przyczyny

1. **Błędy auth i storage są sprowadzane do stanu sesji.** Kod nie rozróżnia „brak sesji” od wyniku `getSession()` zawierającego błąd, a błąd `signOut()` jest ignorowany (F-01, F-03).
2. **Odczyt profilu nie przekazuje błędu do ekranu.** Hook ustawia `error`, lecz ekran nie pobiera tej wartości (F-04).
3. **Warstwy UI zachowują głównie tekst błędu.** Kody, statusy, `details` i kontekst operacji nie są przekazywane w ustrukturyzowanej postaci (F-05, F-06, F-07).
4. **Zastępowanie planu to kilka niezależnych zapisów.** Błąd po usunięciu starego planu może pozostawić stan niekompletny (F-06).

## 5. Ustalenia

### Auth i sesja

| ID   | Lokalizacja                                                     | Kategoria | Waga   | Skutek                                                                                                                                                                                                                                                     | Kierunek naprawy                                                                                        |
| ---- | --------------------------------------------------------------- | --------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| F-01 | `src/hooks/use-auth.tsx:32-35`; `src/app/_layout.tsx:22-29`     | swallowed | medium | `getSession()` zwraca również pole `error`, ale hook odczytuje tylko `data`. Gdy SDK zwróci błąd bez sesji, aplikacja ustawia stan jak dla wylogowanego użytkownika i pokazuje ekran logowania bez wyjaśnienia; nie ma jawnego logu ani raportu aplikacji. | Obsłużyć `error` osobno od braku sesji i przekazać kontrolowany komunikat / możliwość ponowienia.       |
| F-02 | `src/lib/supabase.ts:22-25`                                     | swallowed | medium | Gdy istnieje zaszyfrowana wartość w AsyncStorage, ale brak klucza w SecureStore, `decrypt()` zwraca `null`. Dla klienta auth wygląda to jak brak zapisanej sesji, bez informacji o niespójności pamięci.                                                   | Rozróżnić brak wartości od błędu deszyfrowania i zachować bezpieczny, niesekretny sygnał diagnostyczny. |
| F-03 | `src/hooks/use-auth.tsx:57-58`; `src/app/(app)/profile.tsx:209` | swallowed | medium | `signOut()` oczekuje na Supabase, ale odrzuca zwracane `{ error }`. Domyślny zakres SDK to globalny; przy błędzie aplikacja nie informuje, że wynik zdalnego unieważnienia sesji jest niepewny. Lokalna sesja może zostać usunięta mimo błędu zdalnego.    | Sprawdzić wynik `signOut()` i zakomunikować błąd zakresu zdalnego bez ujawniania tokenów.               |

### Profil

| ID   | Lokalizacja                                                                        | Kategoria | Waga   | Skutek                                                                                                                                                                                                                                                              | Kierunek naprawy                                                                                       |
| ---- | ---------------------------------------------------------------------------------- | --------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| F-04 | `src/hooks/use-profile.ts:25-32`; `src/app/(app)/profile.tsx:32, 113-120, 190-196` | swallowed | medium | Przy błędzie odczytu hook ustawia własne `error` i kończy ładowanie, ale ekran nie pobiera błędu hooka. Użytkownik dostaje formularz z wartościami domyślnymi zamiast informacji, że zapisany profil się nie wczytał; może uznać go za nowy i zapisać nad nim dane. | Przekazać błąd odczytu do ekranu i odróżnić stan „nie ma profilu” od „profilu nie udało się odczytać”. |

### Plan i kalendarz

| ID   | Lokalizacja                                       | Kategoria     | Waga | Skutek                                                                                                                                                                                                                                                                                         | Kierunek naprawy                                                                                                              |
| ---- | ------------------------------------------------- | ------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| F-06 | `src/hooks/use-training-plan.ts:143-175, 188-195` | identity-lost | high | Regeneracja najpierw usuwa poprzedni plan, a dopiero potem tworzy nowy i jego sesje w osobnych żądaniach. Błąd wstawienia planu usuwa poprzedni plan; błąd wstawienia sesji zostawia nowy plan bez sesji. UI dostaje tekst błędu, ale nie ma atomowego rollbacku ani kontekstu etapu operacji. | Wykonać zastąpienie atomowo po stronie Supabase (np. funkcją RPC/transakcją) i zachować bezpieczny identyfikator etapu błędu. |

### Potwierdzanie treningu

| ID   | Lokalizacja                                                                            | Kategoria       | Waga | Skutek                                                                                                                                                                                                                                                                                                | Kierunek naprawy                                                                                                       |
| ---- | -------------------------------------------------------------------------------------- | --------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| F-07 | `src/hooks/use-training-plan.ts:238-255`; `src/app/(app)/calendar.tsx:70, 86, 155-161` | missing-context | low  | Niepowodzenie `confirmSession()` nie jest całkiem ciche: hook ustawia globalny `error`, który kalendarz renderuje nad listą. Jednak wiersz treningu ignoruje zwrócony wynik, a komunikat nie jest przypięty do konkretnego wiersza; przy długiej liście łatwo go przeoczyć lub nie skojarzyć z akcją. | Zwrócić błąd do wiersza i pokazać go przy przycisku potwierdzenia, zachowując ogólny stan strony dla błędów ładowania. |

### Wspólna warstwa

| ID   | Lokalizacja                                                                                                                                       | Kategoria     | Waga   | Skutek                                                                                                                                                                                                                                                                        | Kierunek naprawy                                                                                                      |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| F-05 | `src/hooks/use-auth.tsx:50-55`; `src/hooks/use-profile.ts:26-27, 44-47`; `src/hooks/use-training-plan.ts:58-61, 84-87, 148-150, 173-195, 238-255` | identity-lost | medium | Wiele błędów Supabase jest sprowadzanych do `.message`; nie przechodzą dalej `code`, status, `details` ani `hint`. Użytkownik może dostać tekst, ale kod aplikacji nie zachowuje danych potrzebnych do rozróżnienia np. problemu sieciowego od odmowy RLS czy błędu schematu. | Ujednolicić bezpieczny typ błędu z operacją, kodem i statusem; nie logować haseł, tokenów, emaili ani treści notatek. |

## 6. Zalecana kolejność napraw

1. **F-06:** atomowa regeneracja planu, aby awaria nie usuwała poprzedniego planu ani nie zostawiała planu bez sesji.
2. **F-04:** pokaż błąd odczytu profilu i nie prezentuj stanu domyślnego tak, jakby odczyt zakończył się sukcesem.
3. **F-01 / F-02 / F-03:** rozróżnij błąd sesji od braku sesji, deszyfrowania od braku danych oraz lokalne wylogowanie od niepewnego wyniku globalnego.
4. **F-05:** zachowaj ustrukturyzowane, zminimalizowane dane błędu; po wybraniu trackera dodaj pojedynczy punkt raportowania z sanitizacją prywatnych danych.
5. **F-07:** przypnij błąd potwierdzenia treningu do akcji, która go wywołała.

## 8. Metoda i ograniczenia

- Pięć niezależnych, tylko-odczytowych przeglądów: cztery przepływy i wspólna warstwa; wyniki scalono i ręcznie sprawdzono w kodzie.
- Ręcznie sprawdzono: błąd profilu nie jest pobierany przez ekran; błąd `confirmSession()` trafia do wspólnego stanu i jest renderowany u góry kalendarza; `generatePlan()` ma obsługę błędów dla zapytań `await`; klient PostgREST w zainstalowanej wersji mapuje odrzucenie fetch na wynik `{ error }`, więc sam brak `.catch()` przy zwykłym zapytaniu nie został uznany za osobne ustalenie.
- Skan aplikacyjnego `src/**` z pominięciem testów: 3 bloki `catch` (wszystkie z nazwanym błędem), 0 pustych `catch`, 0 `.catch()` do wartości domyślnej, 0 wywołań `console.*` i loggera. Dwa `throw new Error` dotyczą braku wymaganych zmiennych środowiskowych i użycia hooka poza providerem; nie są opakowaniem przechwyconego wyjątku. Nie znaleziono kodu workerów/kolejek.
- Runtime proof: nieuruchomiony. Aplikacja nie jest wdrożona, a użytkownik nie zlecił opcjonalnego testu w odizolowanej kopii. Wyniki są statyczne; nie potwierdzają zachowania Expo Go ani dashboardów Supabase.
- Drzewo było zmienione przed audytem przez pobranie materiałów M3L5; raport odnotowuje `dirty_tree: true`. Nie modyfikowano kodu aplikacji w ramach audytu.
