# Redesign zgodny ze Stitch — Implementation Plan

## Overview

Dostosować istniejące ekrany Runing Adjuster do mobilnych designów Free Runner
Training Planner w Stitch. Zakres obejmuje tokeny, fonty, komponenty i powłokę
aplikacji; nie zmienia danych, algorytmu, tras ani funkcji produktu.
Podział na pięć faz i decyzje poniżej zatwierdzono 2026-11-23.

## Current State Analysis

- [Research](./research.md) zawiera identyfikatory ekranów S1–S5, wartości
  referencyjne i mapowanie na obecną aplikację.
- [theme.ts](../../../src/constants/theme.ts) ma osobne palety light/dark,
  typografię bez podłączonych fontów oraz tokeny odstępów/promieni.
- Systemowy schemat jest odczytywany osobno przez
  [root layout](../../../src/app/_layout.tsx),
  [useTheme](../../../src/hooks/use-theme.ts) i
  [AppTabs](../../../src/components/app-tabs.tsx).
  Zmiana samego useTheme nie ujednolici całej aplikacji.
- Shared UI już istnieje. Home i Calendar mają lokalne, różne SessionRow;
  Profile używa natywnych Host/Picker i RaceDateField. Nie budujemy drugiego
  zestawu komponentów obok istniejącego.
- [AnimatedSplashOverlay](../../../src/components/animated-icon.tsx) obecnie
  zwalnia native splash przy swoim onLayout, niezależnie od fontów.
  Dodanie fontów wymaga skoordynowania tego momentu.
- Obecne testy Vitest obejmują generator i hooki narzędziowe, nie rendering RN.
  UI wymaga odbioru na urządzeniach. Niezależne zmiany hooka/testu hooków
  i lokalna konfiguracja MCP nie są częścią tego redesignu.

## Desired End State

Logowanie, profil, podsumowanie i kalendarz mają wspólny ciemny styl Stitch:
tonalne karty, koralowy CTA, cyjan/limonkę, Sora/Hanken Grotesk, odpowiednie
odstępy, metryki i pigułki statusu. Wygląd pozostaje ciemny przy jasnym
i ciemnym ustawieniu telefonu. Zmiana zachowuje aktualne interakcje i dane.

### Key Discoveries:

- Wzorcem są screenshoty i odpowiadające im HTML ekranów, nie sprzeczne fragmenty
  opisowego DESIGN.md: [research, sekcja 2](./research.md#2-kontrakt-wizualny-wynikający-z-html).
- [ThemedText:21](../../../src/components/themed-text.tsx#L21) nie przypisuje
  rodziny fontu. TextInput i etykiety zakładek wymagają osobnego sprawdzenia.
- [AppTabs:6](../../../src/components/app-tabs.tsx#L6) odczytuje systemowy
  schemat bez użycia useTheme; pozostawienie tego kodu odtworzyłoby jasne taby.
- [Profile:76](../../../src/app/(app)/profile.tsx#L76) zawiera walidację, którą
  należy zachować; [Calendar:130](../../../src/app/(app)/calendar.tsx#L130)
  zawiera istniejący formularz potwierdzania.
- Deklaracje zainstalowanego @expo/ui 57.0.18 potwierdzają Host
  `colorScheme`/`seedColor` i DateTimePicker `accentColor`.
  `themeVariant` date pickera dotyczy iOS; nie traktować go jako rozwiązania
  wymuszania dark mode na Androidzie.

## What We're NOT Doing

- Nowych ekranów, zakładki społecznościowej, wizardu, selektora dni,
  przewijania tygodni z mocka lub osobnej trasy szczegółów treningu.
- RPE, rzeczywistego dystansu/czasu, tętna, replanowania, deloadu,
  stref wysiłku, prognoz tempa i nowych reguł treningowych.
- Migracji Supabase, zmian RLS, auth, zapisu profilu, generatora ani logiki
  potwierdzania sesji; nie poprawiamy przy okazji ich zastanych problemów.
- Zdjęć stockowych, przykładowego avatara, logo/nazwy PaceCraft, fikcyjnych danych
  i obietnic z mocków niepopartych implementacją.
- Jasnego wariantu, ręcznego przełącznika motywu, nowej biblioteki UI,
  nowej infrastruktury E2E lub testów powtarzających same wartości tokenów.
- Rebrandingu identyfikatorów aplikacji, schematu URL i ikon launchera;
  aktualizacja tła splash i usunięcie starterowej dekoracji overlay są w zakresie.
- Tłumaczenia interfejsu: zachować obecną nazwę i język komunikatów.

## Implementation Approach

Kolejność: tokeny i uruchamianie → istniejące komponenty → formularze →
Home → Calendar → końcowy odbiór. Fazy 3 i 4 korzystają z kontraktów fazy 2;
realizacja pozostaje sekwencyjna, żeby łatwo ocenić i cofnąć lokalne zmiany.

### Ustalone decyzje

| Obszar | Kontrakt |
| --- | --- |
| Motyw | Dark-only, niezależnie od systemu; bez przełącznika |
| Źródło stylu | Screenshot i HTML odpowiedniego ekranu mają pierwszeństwo przed opisem DESIGN.md |
| Kontrolki | Zachować NativeTabs, Host/Picker i natywny date picker; akceptujemy geometrię właściwą platformie |
| Grafiki | Ikony, powierzchnie i dyskretne efekty; bez fotografii i fikcyjnego profilu |
| Odbiór | Android oraz iOS; web jako podstawowy podgląd/smoke, nie zastępstwo odbioru native |
| Brakujące mocki | Przenieść ten sam język wizualny na istniejące logowanie, formularze i stany błędne/puste |
| Dane | Prezentować obecne pola i listy; nie dodawać metryk/chartów wymagających nowej logiki |

### Docelowe role wizualne

Wprowadzić role semantyczne w istniejącym systemie; zachować dotychczasowe
nazwy eksportów i propsów tam, gdzie pozwala to uniknąć zbędnych zmian.
Nie duplikować hexów w ekranach. Usunąć zależność Type.link od starej palety light.

| Rola | Wartość / wymaganie |
| --- | --- |
| Canvas | `#10141a` |
| Powierzchnie | lowest `#0a0e14`, low `#181c22`, base `#1c2026`, high `#262a31`, highest `#31353c` |
| Tekst | główny `#dfe2eb`, drugorzędny `#e4beb4` |
| Koral | akcja `#ff5722`, jasny akcent `#ffb5a0` |
| Cyjan / limonka | `#00e3fd` / `#abd600`; jasny cyjan `#bdf4ff` |
| Błąd | tekst `#ffb4ab`, kontener `#93000a` |
| Tekst głównego CTA | `#541200`, wariant obecny w S4; kontrast z `#ff5722` około 4.54:1 |
| Promienie | standard 4/8/12 jednostek; przyciski i badges pill; bez powiększania według screenshotu 2x |
| Rytm | 4/8/16/24/32; gutter 16; większy padding karty 20 tylko tam, gdzie ma odpowiednik |
| CTA | minimalna wysokość primary 56, secondary 48; pozwolić rosnąć przy dużym tekście |
| Nagłówki | Sora: tytuł 24/30, sekcja 18/24, duży nagłówek 32/38 |
| Treść | Hanken Grotesk: body 14/20, większy tekst 16/24 |
| Metryki i etykiety | Sora: metryka 28/32, label 12/16, mały label 10/14 |

To mapowanie istniejących ról palety Stitch, nie nowa paleta. Wybór tekstu CTA
z S4 zamiast `#5f1500` z S1–S3 unika kontrastu około 4.17:1 dla małego tekstu.
Pozostałe pary tekst/tło sprawdzić w rzeczywiście użytych stanach, również
przy opacity i nakładkach. Minimalny kontrast tekstu: 4.5:1; dużego tekstu
według definicji WCAG: 3:1. Ikony i obrysy istotne dla interakcji: 3:1.

## Critical Implementation Details

### Timing & lifecycle

Fonty muszą być gotowe przed odsłonięciem właściwego interfejsu.
Obecne `onLayout → hideAsync → animacja` overlay nie może odsłonić
niezaładowanej typografii. Błąd ładowania ma zakończyć oczekiwanie i pokazać
widoczny komunikat diagnostyczny w systemowym foncie, nie cichy fallback
udający gotowy redesign; nie zmieniać przy tym reguł auth i Stack.Protected.

### User experience spec

Dark-only obejmuje tokeny, ThemeProvider, NativeTabs, pola, native Host,
status bar i tło splash. Date picker na Androidzie ma własny Host;
trzeba sprawdzić jego wygląd także przy jasnym systemie. Stosować
obsługiwane API platformy i konfigurację aplikacji, nie zastępować pickera.
Zmiany native konfiguracji potwierdzić w nowym buildzie; Expo Go nie jest
miarodajnym odbiorem produkcyjnego splash.

## Phase 1: Fundamenty

### Overview

Ujednolicić tokeny, typografię, motyw i uruchamianie przed zmianą ekranów.

### Changes Required:

#### 1. Tokeny i fonty

**Files**: [theme.ts](../../../src/constants/theme.ts),
[global.css](../../../src/global.css),
[themed-text.tsx](../../../src/components/themed-text.tsx),
[text-field.tsx](../../../src/components/text-field.tsx),
[package.json](../../../package.json), [package-lock.json](../../../package-lock.json).

**Intent**: Zastąpić poprzedni kontrakt wizualny rolami z tabeli i dostarczyć
fonty bez zależności runtime od Google Fonts/CDN.

**Contract**: Zachować używane eksporty Colors, ThemeColor, Type, Radius,
Spacing, Shadow, Motion, BottomTabInset i MaxContentWidth; rozszerzyć role tylko
do faktycznych zastosowań. Dodać pakiety @expo-google-fonts/sora oraz
@expo-google-fonts/hanken-grotesk, następnie zaktualizować lock przez npm.
Użyć lokalnych wariantów Sora 600/700/800 i Hanken Grotesk 400/500/600.
Pakiety sprawdzono w npm: 0.4.2 i 0.4.3, licencja MIT AND OFL-1.1;
zachować dostarczone noty licencyjne. W tej fazie podłączyć jedną mapę nazw
fontów do ThemedText, TextInput i dostępnych stylów etykiet native,
bez sztucznego pogrubiania; faza 2 dopracowuje wygląd tych komponentów.
Przeliczyć tracking z em na jednostki RN według rozmiaru fontu.

#### 2. Globalny wygląd i gotowość UI

**Files**: [use-theme.ts](../../../src/hooks/use-theme.ts),
[root layout](../../../src/app/_layout.tsx),
[AppTabs](../../../src/components/app-tabs.tsx), [app.json](../../../app.json).

**Intent**: Zapewnić jednolity dark mode niezależnie od ustawienia urządzenia
i zapobiec odsłanianiu UI przed gotowością fontów.

**Contract**: Jeden aktywny ciemny zestaw tokenów dla komponentów i zakładek;
ThemeProvider dopasowany do tych samych ról, `userInterfaceStyle` dark,
czytelny status bar. Wymusić ciemną aparycję native przez obsługiwane API
aplikacji także w środowisku testowym; nie polegać wyłącznie na hooku tematu.
Zachować kolejność/identyfikatory i etykiety zakładek oraz ochronę tras.
Uruchamianie rozróżnia fonty pending/loaded/error; błędy są widoczne
i logowane z przyczyną. Nie dodawać automatycznych prób lub nowego auth flow.

#### 3. Powłoka startowa

**Files**: [animated-icon.tsx](../../../src/components/animated-icon.tsx),
[app.json](../../../app.json).

**Intent**: Usunąć niebieską starterową powłokę i widoczne dekoracje Expo
z overlay; zastosować canvas i tekstową tożsamość Runing Adjuster.

**Contract**: Zachować działającą ścieżkę ukrywania overlay i istniejące
wywołania komponentów; nie dodawać nowych animacji/gestów.
Konfiguracja splash używa ciemnego tła i nie wprowadza logo PaceCraft
ani nowych ikon launchera.

### Success Criteria:

#### Automated Verification:

- TypeScript przechodzi: `npm run typecheck`.
- ESLint przechodzi: `npm run lint`.
- Lokalne fonty są zainstalowane bez błędów zależności: `npm ls @expo-google-fonts/sora @expo-google-fonts/hanken-grotesk expo-font`.

#### Manual Verification:

- Na Androidzie i iOS, przy jasnym oraz ciemnym systemie, start, zakładki i treść pozostają ciemne; tekst nie miga systemowym fontem.
- W kontrolowanej lokalnej próbie błędu fontu aplikacja pokazuje diagnostykę zamiast pustego ekranu lub nieskończonego splash; po próbie przywrócono poprawne zasoby.

**Implementation Note**: Po automatach zatrzymać się na potwierdzenie odbioru
manualnego. Brak urządzenia oznacza pending, nie zaliczenie przez domniemanie.

## Phase 2: Wspólne UI i formularze

### Overview

Zastosować nowy język wizualny do współdzielonych komponentów, logowania i profilu.

### Changes Required:

#### 1. Istniejące prymitywy UI

**Files**: [themed-text.tsx](../../../src/components/themed-text.tsx),
[themed-view.tsx](../../../src/components/themed-view.tsx),
[card.tsx](../../../src/components/card.tsx),
[button.tsx](../../../src/components/button.tsx),
[text-field.tsx](../../../src/components/text-field.tsx),
[empty-state.tsx](../../../src/components/empty-state.tsx).

**Intent**: Uzyskać tonalne karty, właściwą typografię, pill CTA, pola i stany
zgodne z referencjami. Współdzielić wygląd, zamiast kopiować style na ekranach.

**Contract**: Zachować aktualne propsy i zachowanie. ThemedText dobiera rodzinę
oraz wariant typograficzny; TextInput dostaje tę samą strategię rodzin fontów.
Button zachowuje blokadę disabled/loading i accessibilityState; TextField
zachowuje value, focus/blur, error/hint, multiline i accessibilityLabel.
Kolory komunikatów error/success muszą odpowiadać znaczeniu, nie znikać.
Obrysy focus/pressed są widoczne; stan nie jest sygnalizowany samym kolorem.
Dodatkowe warianty Card/Type są opcjonalne dla starych wywołań.
Nowe shared komponenty wydzielać wyłącznie z rzeczywiście powtórzonego
fragmentu tego redesignu, nie tworzyć katalogu komponentów na zapas.

#### 2. Logowanie

**File**: [sign-in.tsx](../../../src/app/sign-in.tsx).

**Intent**: Przenieść styl Stitch na istniejący ekran bez osobnego mocka.

**Contract**: Zachować Runing Adjuster, pola, przełączanie sign-in/sign-up,
warunki blokady akcji i komunikaty auth. Dostosować layout do małego ekranu
i klawiatury; przewijanie/KeyboardAvoidingView to zmiana układu, nie formularza.
Bez nowego providera, social login i zmian tekstów produktowych.

#### 3. Profil i kontrolki native

**Files**: [profile.tsx](../../../src/app/(app)/profile.tsx),
[race-date-field.tsx](../../../src/components/race-date-field.tsx).

**Intent**: Nadać istniejącym sekcjom i polom wygląd S2, zachowując native pickery.

**Contract**: Zachować mileage 0–300, poziomy beginner/intermediate/advanced,
obecne cele z custom distance, dotychczasowy warunek daty i payload zapisu.
Host otrzymuje ciemny schemat i obsługiwany tint/seed, date picker akcent
oraz ciemny wariant na wspieranych platformach; nie zmieniać jego prezentacji
dialog/inline ani semantyki wyboru/anulowania. Save/Sign out i komunikaty
pozostają dostępne. Zapewnić przewijanie po powiększeniu sekcji/fontów
i miejsce ponad klawiaturą oraz tab barem.

### Success Criteria:

#### Automated Verification:

- TypeScript przechodzi: `npm run typecheck`.
- ESLint przechodzi: `npm run lint`.

#### Manual Verification:

- Button i TextField zachowują default, pressed/focus, disabled/loading oraz error/hint; etykiety są dostępne, a treść nie jest obcinana przy font scale 1.3.
- Logowanie, rejestracja i przełączenie trybu działają jak wcześniej; błąd auth jest widoczny, a klawiatura nie zasłania wymaganych pól i akcji.
- Profil zachowuje walidację, custom goal, datę, Save i Sign out; natywne pickery są czytelne w dark mode, a komunikaty błędu i Saved pozostają widoczne.

**Implementation Note**: Po automatach uzyskać potwierdzenie formularzy na native;
nie przechodzić dalej, jeśli zapis lub dostępność pól uległy regresji.

## Phase 3: Podsumowanie planu

### Overview

Przenieść stylistykę S1 na istniejące podsumowanie i listę pierwszego tygodnia.

### Changes Required:

#### 1. Home

**File**: [index.tsx](../../../src/app/(app)/index.tsx).

**Intent**: Wprowadzić wyraźny nagłówek, hierarchię kart/metryk i koralowy CTA
na wzór S1, z dotychczasowymi danymi.

**Contract**: Zachować Duration, Weekly distance, Race date, ostrzeżenie
reached_goal, week-one sessions i obecne Generate/Regenerate.
Układ może rozdzielić istniejące metryki na kafle; nie uzupełniać czwartego
kafla fikcyjną prognozą ani dodawać wykresów. Nadal pokazywać pierwszy tydzień,
nie zmieniać go w algorytm wyboru „najbliższego treningu”.
Zachować hooki, sortowanie, warunki kompletności profilu, błędy i obsługę akcji.

### Success Criteria:

#### Automated Verification:

- Kontrole statyczne przechodzą: `npm run typecheck` oraz `npm run lint`.
- Istniejące testy generatora przechodzą: `npm test -- "src\lib\training-plan-generator.test.ts"`.

#### Manual Verification:

- Home prezentuje rzeczywiste dane planu i pierwszego tygodnia w stylu S1; brak/niekompletny profil, loading, brak sesji, shortfall i błąd generowania nadal mają widoczny komunikat oraz dotychczasowe akcje.
- Na szerokościach 360, 390 i 430 jednostek oraz przy font scale 1.3 metryki, daty i CTA mieszczą się lub poprawnie zawijają bez poziomego przewijania i kolizji z tab barem.

**Implementation Note**: Potwierdzić wygląd na koncie testowym; generowanie
i regenerowanie zastępuje plan, więc nie używać danych produkcyjnego użytkownika.

## Phase 4: Kalendarz i sesje

### Overview

Zastosować S3/S4 do istniejącej listy tygodni i rozwijanej sesji.

### Changes Required:

#### 1. Calendar i lokalny SessionRow

**File**: [calendar.tsx](../../../src/app/(app)/calendar.tsx).

**Intent**: Uporządkować karty tygodni, hierarchię dat/dystansów, oznaczenie
potwierdzenia oraz wygląd formularza zgodnie z S3/S4.

**Contract**: Zachować grupowanie i kolejność tygodni/dat, expandedSessionId
oraz rozwijanie jednej sesji. Zachować tempo/notes jako opcjonalne pola,
payload confirmSession, busy state i istniejący kanał błędów.
Status wizualny wynika z completed_at; nie wyliczać nowych stanów missed,
intensywności lub etapów biegu. Nie dodawać interaktywnego paska dni,
filtrów, nowej trasy lub automatycznego replanowania.
Zachować role/expanded w dostępności i możliwość przewinięcia do Confirm.

### Success Criteria:

#### Automated Verification:

- TypeScript przechodzi: `npm run typecheck`.
- ESLint przechodzi: `npm run lint`.

#### Manual Verification:

- Kalendarz zachowuje kolejność i rozwijanie sesji; Confirm działa z pustymi opcjonalnymi polami i z wpisanymi tempo/notes, pokazuje busy oraz aktualny status lub widoczny błąd.
- Stany loading, error, brak planu, brak sesji i expanded zachowują czytelność; na Androidzie i iOS klawiatura oraz tab bar nie zasłaniają formularza i Confirm.

**Implementation Note**: Potwierdzenia wykonywać na sesjach konta testowego.
Zmiana wyglądu nie może zmieniać liczby żądań lub reguł ponownego potwierdzania.

## Phase 5: Odbiór i dokumentacja

### Overview

Wykazać zgodność ze stylistyką Stitch i brak regresji w istniejącym przepływie.

### Changes Required:

#### 1. Domknięcie porównania wizualnego

**Files**: zmienione pliki UI z faz 1–4;
[plan.md](./plan.md), wyłącznie kanoniczny Progress podczas realizacji.

**Intent**: Porównać wdrożony wygląd z referencjami i poprawić bezpośrednio
związane odchylenia bez rozszerzania funkcjonalności.

**Contract**: Przed porównaniem pobrać aktualne screenshoty/HTML S1–S4
przez MCP i odnotować zmianę względem źródeł researchu, jeśli wystąpiła;
nie mieszać po cichu różnych wersji designu.
Porównanie bazowe przy szerokości 390 jednostek i skali tekstu 1.0,
dodatkowo próby 360/430 oraz 1.3. Rozróżniać piksele obrazu od jednostek UI.
Oceniać role kolorów, rzeczywiście załadowane rodziny/wagi fontów, odstępy,
promienie, hierarchię i stany; akceptowane wyjątki to natywna geometria,
brak fotografii, wariant tekstu CTA opisany wyżej oraz brak funkcji mocków.
Kontrola kontrastu dotyczy faktycznych par po uwzględnieniu opacity.
Screenshoty/uwagi odbioru zachować jako dowody sesji; nie dodawać danych
użytkownika lub sekretów do repozytorium.

#### 2. Reguła utrzymania systemu

**File**: [AGENTS.md](../../../AGENTS.md).

**Intent**: Utrwalić bezpośrednio związany kontrakt, aby kolejne zmiany UI
korzystały z tokenów i komponentów zamiast odtwarzać poprzednią paletę.

**Contract**: Krótko opisać dark-only, źródło Stitch, rodziny fontów,
ponowne użycie shared UI i odbiór native. W sekcji testów odnotować istniejący
Vitest oraz realne komendy z package.json, nie tworzyć nowego runnera.
Nie przebudowywać pozostałych instrukcji repo.

### Success Criteria:

#### Automated Verification:

- Pełny istniejący zestaw testów przechodzi: `npm test`.
- TypeScript przechodzi: `npm run typecheck`.
- ESLint przechodzi: `npm run lint`.
- Eksport web przechodzi bez błędów bundlowania fontów i UI: `npx expo export --platform web`.

#### Manual Verification:

- Android i iOS mają zapisany odbiór screenshotów logowania, profilu, Home i kalendarza; role kolorów, fonty, odstępy i promienie odpowiadają zatwierdzonemu kontraktowi z udokumentowanymi wyjątkami native.
- Na obu platformach zaliczono przepływ auth → profil → plan → potwierdzenie oraz kontrolę małego ekranu, font scale 1.3, kontrastu, focus i czytnika ekranu; nie pojawiły się funkcje lub dane z mocków.
- Web przechodzi smoke logowania, profilu, Home i kalendarza bez crashy i utraty podstawowych akcji; wygląd splash po zmianie native konfiguracji potwierdzono w buildzie, nie wyłącznie w Expo Go.

**Implementation Note**: Nie oznaczać całej zmiany jako ukończonej bez dowodów
odbioru native. Brak dostępu do iOS/Android/builda pozostawia właściwe pozycje
Manual niezaliczone i jest jawnie raportowany; web export nie jest ich substytutem.

## Testing Strategy

### Unit Tests

Zachować istniejące testy generatora i narzędzi. Nie dodawać testów wartości
hexów, stałych rozmiarów ani zachowania frameworka. Zmiana ma charakter UI;
nie instalować Jest/RNTL/Playwright tylko po to, aby uzyskać pozorne pokrycie.
Jeśli realizacja wymaga wydzielenia nowej nietrywialnej logiki, dodać niewielki
test tej konkretnej logiki i jawnie włączyć plik w istniejącą konfigurację Vitest.

### Integration Tests

Przepływ integracyjny wykonywać na istniejącym koncie testowym i backendzie
deweloperskim. Nie seedować produkcji, nie osłabiać auth/RLS, nie dodawać
stałych danych do produkcyjnego UI. Weryfikacja obejmuje dotychczasowe payloady
i zachowanie błędów, nie implementuje odłożonego test-rolloutu backendu.

### Manual Testing Steps

1. Zanotować platformę, wersję systemu, rozmiar, skalę tekstu i stan danych;
   zrobić baseline przed zmianami. Nie używać prywatnych danych w dowodach.
2. Sprawdzić start z jasnym/ciemnym systemem i lokalną próbę awarii fontu;
   przywrócić poprawne zasoby przed dalszym odbiorem.
3. Przejść logowanie/rejestrację oraz błędną autoryzację.
4. W profilu sprawdzić dolny/górny limit mileage, custom distance,
   minimalną dopuszczalną datę, Save, błąd zapisu i Saved.
5. Na Home sprawdzić stany planu/bez planu, niekompletny profil, shortfall,
   błędy i Generate/Regenerate. Nie zmieniać algorytmu ani jego danych testowych.
6. W kalendarzu rozwinąć i zwinąć sesję, potwierdzić bez opcjonalnych danych
   i z nimi, sprawdzić loading/błąd i widoczność Confirm z klawiaturą.
7. Zestawić screenshoty z odpowiednimi źródłami S1–S4; skontrolować
   małe/szersze telefony, duży tekst, dostępność oraz smoke web.
8. Potwierdzić splash w nowym buildzie native; odnotować urządzenia i dowody
   przy aktualizacji Progress. Niezaliczone próby pozostawić pending.

## Performance Considerations

Fonty są zasobami paczek, nie żądaniami do zewnętrznego CDN przy starcie.
Nie dodawać zdjęć, bibliotek wykresów ani animowanych efektów na listach.
Zachować istniejący model pobierania danych; redesign nie dokłada zapytań.
W offline porównać wyświetlanie lokalnych fontów z oczekiwanym zachowaniem
błędów sieciowych auth/danych, nie obiecywać nowego trybu offline produktu.

## Migration Notes

Brak migracji danych i backendu. Zmiana `userInterfaceStyle`/native splash
wymaga nowego builda do odbioru konfiguracji produkcyjnej.
Rollback to wycofanie wyłącznie zmian UI/config/fontów tej zmiany wraz
z odpowiadającym lockfile; nie cofać niezależnych zmian hooków/MCP.
Nie uruchamiać reset-project ani destrukcyjnych poleceń Git.
Przy braku urządzeń zatrzymać odbiór, nie zmieniać zaakceptowanego celu.

## References

- [Change request](./change.md), [research](./research.md), [plan brief](./plan-brief.md).
- [Projekt Stitch](https://stitch.withgoogle.com/projects/15128905486952736847);
  screen IDs S1–S5 w researchu.
- [Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/),
  [Font](https://docs.expo.dev/versions/v57.0.0/sdk/font.md),
  [NativeTabs](https://docs.expo.dev/versions/v57.0.0/sdk/router/native-tabs.md),
  [Symbols](https://docs.expo.dev/versions/v57.0.0/sdk/symbols.md),
  [SplashScreen](https://docs.expo.dev/versions/v57.0.0/sdk/splash-screen.md).
- [Pakiet Sora](https://www.npmjs.com/package/@expo-google-fonts/sora),
  [pakiet Hanken Grotesk](https://www.npmjs.com/package/@expo-google-fonts/hanken-grotesk);
  metadane/eksporty potwierdzono bez instalacji podczas planowania.
- [Theme:10](../../../src/constants/theme.ts#L10),
  [Root:10](../../../src/app/_layout.tsx#L10),
  [AppTabs:6](../../../src/components/app-tabs.tsx#L6),
  [Profile:76](../../../src/app/(app)/profile.tsx#L76),
  [Calendar:130](../../../src/app/(app)/calendar.tsx#L130).
- Deklaracje zainstalowanego @expo/ui 57.0.18:
  `src/universal/Host/types.ts`,
  `src/community/datetime-picker/types.tsx` i `DateTimePicker.android.tsx`
  w pakiecie node_modules; bez edycji zależności.

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: Fundamenty

#### Automated

- [x] 1.1 TypeScript przechodzi: `npm run typecheck`.
- [x] 1.2 ESLint przechodzi: `npm run lint`.
- [x] 1.3 Lokalne fonty są zainstalowane bez błędów zależności: `npm ls @expo-google-fonts/sora @expo-google-fonts/hanken-grotesk expo-font`.

#### Manual

- [ ] 1.4 Na Androidzie i iOS, przy jasnym oraz ciemnym systemie, start, zakładki i treść pozostają ciemne; tekst nie miga systemowym fontem.
- [ ] 1.5 W kontrolowanej lokalnej próbie błędu fontu aplikacja pokazuje diagnostykę zamiast pustego ekranu lub nieskończonego splash; po próbie przywrócono poprawne zasoby.

### Phase 2: Wspólne UI i formularze

#### Automated

- [x] 2.1 TypeScript przechodzi: `npm run typecheck`.
- [x] 2.2 ESLint przechodzi: `npm run lint`.

#### Manual

- [ ] 2.3 Button i TextField zachowują default, pressed/focus, disabled/loading oraz error/hint; etykiety są dostępne, a treść nie jest obcinana przy font scale 1.3.
- [ ] 2.4 Logowanie, rejestracja i przełączenie trybu działają jak wcześniej; błąd auth jest widoczny, a klawiatura nie zasłania wymaganych pól i akcji.
- [ ] 2.5 Profil zachowuje walidację, custom goal, datę, Save i Sign out; natywne pickery są czytelne w dark mode, a komunikaty błędu i Saved pozostają widoczne.

### Phase 3: Podsumowanie planu

#### Automated

- [x] 3.1 Kontrole statyczne przechodzą: `npm run typecheck` oraz `npm run lint`.
- [x] 3.2 Istniejące testy generatora przechodzą: `npm test -- "src\lib\training-plan-generator.test.ts"`.

#### Manual

- [ ] 3.3 Home prezentuje rzeczywiste dane planu i pierwszego tygodnia w stylu S1; brak/niekompletny profil, loading, brak sesji, shortfall i błąd generowania nadal mają widoczny komunikat oraz dotychczasowe akcje.
- [ ] 3.4 Na szerokościach 360, 390 i 430 jednostek oraz przy font scale 1.3 metryki, daty i CTA mieszczą się lub poprawnie zawijają bez poziomego przewijania i kolizji z tab barem.

### Phase 4: Kalendarz i sesje

#### Automated

- [x] 4.1 TypeScript przechodzi: `npm run typecheck`.
- [x] 4.2 ESLint przechodzi: `npm run lint`.

#### Manual

- [ ] 4.3 Kalendarz zachowuje kolejność i rozwijanie sesji; Confirm działa z pustymi opcjonalnymi polami i z wpisanymi tempo/notes, pokazuje busy oraz aktualny status lub widoczny błąd.
- [ ] 4.4 Stany loading, error, brak planu, brak sesji i expanded zachowują czytelność; na Androidzie i iOS klawiatura oraz tab bar nie zasłaniają formularza i Confirm.

### Phase 5: Odbiór i dokumentacja

#### Automated

- [ ] 5.1 Pełny istniejący zestaw testów przechodzi: `npm test`.
- [ ] 5.2 TypeScript przechodzi: `npm run typecheck`.
- [ ] 5.3 ESLint przechodzi: `npm run lint`.
- [ ] 5.4 Eksport web przechodzi bez błędów bundlowania fontów i UI: `npx expo export --platform web`.

#### Manual

- [ ] 5.5 Android i iOS mają zapisany odbiór screenshotów logowania, profilu, Home i kalendarza; role kolorów, fonty, odstępy i promienie odpowiadają zatwierdzonemu kontraktowi z udokumentowanymi wyjątkami native.
- [ ] 5.6 Na obu platformach zaliczono przepływ auth → profil → plan → potwierdzenie oraz kontrolę małego ekranu, font scale 1.3, kontrastu, focus i czytnika ekranu; nie pojawiły się funkcje lub dane z mocków.
- [ ] 5.7 Web przechodzi smoke logowania, profilu, Home i kalendarza bez crashy i utraty podstawowych akcji; wygląd splash po zmianie native konfiguracji potwierdzono w buildzie, nie wyłącznie w Expo Go.
