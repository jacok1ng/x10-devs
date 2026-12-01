---
date: 2026-11-23T22:06:57.1380555+01:00
researcher: AI assistant using Copilot SDK in VS Code
git_commit: dadc9c07bf1df5d732e7f21073ab8840dd15138e
branch: main
repository: jacok1ng/x10-devs
topic: "Redesign aplikacji zgodny ze Stitch bez zmiany funkcjonalności"
tags: [research, stitch, expo, design-system, theme, typography]
status: complete
last_updated: 2026-11-23
last_updated_by: AI assistant using Copilot SDK in VS Code
---

# Research: Redesign aplikacji zgodny ze Stitch

## Research Question

Jak dopasować istniejącą aplikację do stylistyki projektu Free Runner Training
Planner w Stitch: komponentów, kolorów, typografii, odstępów i stanów, bez
odtwarzania funkcji z mocków? Zakres pochodzi z [change.md](./change.md).
To rozpoznanie do planowania, nie zatwierdzony plan ani implementacja.

## Summary

- Aplikacja ma już współdzielone tokeny i komponenty. Redesign dotyczy ich
  kontraktu oraz prezentacji logowania, podsumowania, profilu i kalendarza,
  a nie budowy odrębnej aplikacji z HTML. Punkty wejścia:
  [theme.ts:10](../../../src/constants/theme.ts#L10),
  [ThemedText:13](../../../src/components/themed-text.tsx#L13),
  [AppTabs:10](../../../src/components/app-tabs.tsx#L10).
- W odczytanym projekcie Stitch zbadano pięć ekranów DESIGN przez ich HTML,
  metadane projektu oraz wizualnie screenshot podsumowania. Motyw to ciemne
  powierzchnie, koralowy CTA, cyjan, limonka oraz Sora/Hanken Grotesk. Identyfikatory
  i zakres dowodów są w sekcji źródeł Stitch poniżej.
- Trzeba rozdzielić wygląd od funkcji: ekran społeczności, RPE, rzeczywisty
  dystans/czas, przesuwanie treningów i deload z mocków nie mają odpowiedników
  w zbadanych kontraktach danych. Nie należą do obecnego zlecenia:
  [typy sesji:37](../../../src/types/training-plan.ts#L37),
  [zapis treningu:214](../../../src/hooks/use-training-plan.ts#L214),
  [roadmap:140](../../foundation/roadmap.md#L140).
- Istotne rozbieżności do świadomego rozstrzygnięcia w planie: ciemne mocki
  kontra obecny automatyczny motyw; tokeny HTML kontra opis DESIGN.md;
  natywne zakładki/pickery kontra webowe mocki. Nie rozstrzygnięto ich przez
  przypadkową zmianę zachowania.

## Detailed Findings

### 1. Źródła Stitch i ich wiarygodność

Projekt: [Free Runner Training Planner](https://stitch.withgoogle.com/projects/15128905486952736847),
zasób MCP `projects/15128905486952736847`.
Odczytane metadane projektu miały `updateTime: 2026-11-23T21:06:08.423737Z`.

| Źródło | Screen ID w tym projekcie | Odczytany materiał |
| --- | --- | --- |
| S1: Podsumowanie Wygenerowanego Planu | `df5c2dccff2044d2aeaa59c56938bd23` | HTML, metadane, screenshot |
| S2: Kreator i Parametry Planu | `e6f9a2bad073410187074ae313134e21` | HTML, metadane |
| S3: Kalendarz Treningów | `3ed9755ff1714177839dc083c4bab675` | HTML, metadane |
| S4: Szczegóły i Logowanie Treningu | `f22236f8eb894b2e90f1684d33014d59` | HTML, metadane |
| S5: Porównania i Benchmarki Społeczności | `1028dc72af9b48b586756befaa5792bb` | HTML, metadane |

Dla powyższych identyfikatorów pełna nazwa ekranu to
`projects/15128905486952736847/screens/<screen-id>`.
HTML pobrano narzędziem `stitch-download_file`, przez zasoby
`projects/15128905486952736847/files/<screen-id>`.
Pola `fileEntries/html` z metadanych i URL pobierania nie są publicznym hostowaniem
stron; bezpośrednia próba HTTP zwróciła 401. Kolejny etap powinien użyć MCP.
Zdekodowane HTML i screenshot S1 zachowano w plikach sesji, nie w kodzie aplikacji.

W porównaniu sekcji `tailwind.config.theme.extend` odczytanych HTML S1–S5
konfiguracje były identyczne. Projekt zawiera również dokument „Specyfikacja
Produktowa - Biegacze”; jego treści nie użyto do rozszerzania funkcjonalności.

### 2. Kontrakt wizualny wynikający z HTML

Poniższe wartości dotyczą odczytanych HTML S1–S5, sekcji `tailwind-config`,
nie alternatywnych kolorów z opisowej części projektu:

| Rola | Wartość z HTML |
| --- | --- |
| Tło / `surface`, `background` | `#10141a` |
| Powierzchnie od najniższej do najwyższej | `#0a0e14`, `#181c22`, `#1c2026`, `#262a31`, `#31353c` |
| Główny tekst / `on-surface` | `#dfe2eb` |
| Drugorzędny tekst / `on-surface-variant` | `#e4beb4` |
| CTA / `primary-container` | `#ff5722` |
| Jasny koral / `primary` | `#ffb5a0` |
| Tekst przycisków S1–S3 / `on-primary` | `#5f1500` |
| Cyjan / `secondary-container`; jasny wariant / `secondary` | `#00e3fd`; `#bdf4ff` |
| Limonka / `tertiary` | `#abd600` |
| Obrys / `outline`; subtelniejszy / `outline-variant` | `#ab8980`; `#5b4039` |
| Błąd / `error`; jego kontener | `#ffb4ab`; `#93000a` |

W HTML S4 przycisk zapisu używa `on-primary-container: #541200`, więc rola
tekstu na akcencie nie jest identyczna w każdej instancji przycisku.

Typografia z `tailwind-config` S1–S5:

- Sora: nagłówki, etykiety, metryki; Hanken Grotesk: tekst opisowy.
- `headline-md`: 24/30 px, waga 600; `headline-sm`: 18/24 px, waga 600;
  `headline-lg`: 32/38 px, waga 700.
- `body-md`: 14/20 px, waga 400; `body-lg`: 16/24 px, waga 400.
- `metric-numeral-md`: 28/32 px, waga 700; duży wariant: 48/48 px, waga 700.
- `label-md`: 12/16 px, waga 600, tracking `0.04em`;
  `label-sm`: 10/14 px, waga 700, tracking `0.06em`.

W HTML S1–S5 `space-xs/sm/md/lg/xl` to odpowiednio
`0.25/0.5/1/1.5/2rem`; `gutter` to `1rem`, `margin` to `1.25rem`.
Przy bazie przeglądarki 16 px odpowiada to rytmowi 4/8/16/24/32 px,
gutterowi 16 px i paddingowi `margin` 20 px. S1 i S4 pokazują użycie tych ról,
a nie jednego paddingu dla dowolnej karty.

W konfiguracji HTML `borderRadius.DEFAULT/lg/xl/full` wynosi
`0.25rem/0.5rem/0.75rem/9999px`, czyli przy bazie 16 px: 4/8/12 px i pill.
Karty S1–S4 używają `rounded-xl`, CTA `rounded-full`; główne CTA mają
`h-14` (56 px przy tej bazie), drugorzędne w S1 `h-12` (48 px).

Powtarzalne motywy w S1–S4: tonalnie oddzielone karty, duże liczby,
małe uppercase labels, pigułki statusu, ikony w kontenerach, lokalne
koralowe/limonkowe poświaty oraz półprzezroczysty nagłówek.
S3 dodaje segmenty dni i gradientowy pasek postępu. To wzorce prezentacji,
nie dowód istnienia odpowiadających im danych w aplikacji.

**Sprzeczność źródeł:** opis `designTheme.designMd` („Kinetic Pace”) podaje
m.in. tło `#0D1117`, karty `#161B22`, tekst `#F0F6FC`, cyjan `#00E5FF`,
limonkę `#CCFF00` i większe promienie. Jego frontmatter oraz HTML używają
innych wartości; opis przycisku mówi też o białym tekście, podczas gdy CTA S1
ma ciemny tekst. Nie należy mieszać tych zestawów pod pozorem wiernego
odtworzenia. Dla zgodności z widocznymi ekranami mocniejszym dowodem są
ich HTML i screenshot; plan powinien jawnie zapisać przyjętą hierarchię źródeł.

Metadane S1 podają screenshot szerokości 780, a instancja na płótnie projektu
ma szerokość 390. Nie należy przeliczać wymiarów komponentów bezpośrednio
z pikseli takiego screenshotu na podwojone jednostki React Native.

### 3. Obecny system prezentacji

- [theme.ts:10](../../../src/constants/theme.ts#L10) zawiera palety light/dark.
  Obecny dark ma tło `#171B1D`, surface `#22282A`, accent `#FF7452`,
  tekst `#F2F0EA` i progress `#27A98B`; to inna paleta niż S1–S5.
  Light pozostaje osobną paletą w tym samym pliku.
- [Type:39](../../../src/constants/theme.ts#L39) definiuje obecną hierarchię,
  m.in. title 28/34 i body 16/24.
  [Radius:54](../../../src/constants/theme.ts#L54) ma sm/md/lg 8/12/20.
  [Spacing:98](../../../src/constants/theme.ts#L98) ma wartości 2/4/8/16/24/32/64;
  istniejące nazwy nie stanowią liniowej skali.
- [Fonts:67](../../../src/constants/theme.ts#L67) i
  [global.css:1](../../../src/global.css#L1) deklarują rodziny systemowe/CSS.
  [ThemedText:21](../../../src/components/themed-text.tsx#L21) stosuje `Type`,
  ale nie rodzinę `Fonts`. W przeglądzie `src` i assets wykonanym dla tego
  researchu nie znaleziono użycia `fontFamily` ani plików fontów.
  Sama zmiana deklaracji `Fonts` nie podłączy Sora/Hanken Grotesk.
- [useTheme:8](../../../src/hooks/use-theme.ts#L8),
  [root layout:10](../../../src/app/_layout.tsx#L10) oraz
  [app.json:7](../../../app.json#L7) wiążą wygląd z systemowym motywem.
  Motyw Routera i tokeny komponentów są odrębnymi punktami integracji.
- [Card:13](../../../src/components/card.tsx#L13),
  [Button:13](../../../src/components/button.tsx#L13),
  [TextField:14](../../../src/components/text-field.tsx#L14),
  [EmptyState:10](../../../src/components/empty-state.tsx#L10) i
  [ThemedView:6](../../../src/components/themed-view.tsx#L6)
  są istniejącą warstwą współdzielenia wyglądu.
- Button obsługuje warianty primary/secondary/ghost, rozmiary sm/md,
  blokadę podczas loading/disabled i stany dostępności
  ([button.tsx:35](../../../src/components/button.tsx#L35)).
  TextField zachowuje focus/error/hint/multiline i etykietę dostępności
  ([text-field.tsx:24](../../../src/components/text-field.tsx#L24)).
  Te kontrakty trzeba zachować przy zmianie wyglądu.
- [AppTabs:10](../../../src/components/app-tabs.tsx#L10) korzysta z NativeTabs
  i kolorów motywu. [AnimatedSplashOverlay:76](../../../src/components/animated-icon.tsx#L76)
  nadal zawiera obrazy Expo i niebieskie style niezależne od palety.
  Sam redesign kart nie obejmie więc całej widocznej powłoki aplikacji.

### 4. Mapowanie ekranów, bez dodawania funkcji

| Referencja Stitch | Obecny odpowiednik | Granica zakresu |
| --- | --- | --- |
| S1: podsumowanie | [Home:53](../../../src/app/(app)/index.tsx#L53) | Styl kart, metryk i CTA; wartości wyłącznie z aktualnego planu |
| S2: kreator | [Profile:119](../../../src/app/(app)/profile.tsx#L119) i akcja generowania na [Home:133](../../../src/app/(app)/index.tsx#L133) | Styl pól i wyborów; bez przenoszenia procesu do nowego wizardu |
| S3: kalendarz | [Calendar:57](../../../src/app/(app)/calendar.tsx#L57) | Obecne grupowanie tygodni i interakcje; pasek dni z mocka nie ustanawia nowej nawigacji |
| S4: szczegóły | lokalny [SessionRow:130](../../../src/app/(app)/calendar.tsx#L130) | Styl rozwijanej sesji i potwierdzania; bez nowej trasy szczegółów |
| S5: społeczność | brak odpowiednika w [AppTabs:20](../../../src/components/app-tabs.tsx#L20) i zbadanych typach/hooks | Referencja stylistyczna kart; bez zakładki, rankingu i fikcyjnych danych |
| Brak osobnego mocka logowania | [SignIn:14](../../../src/app/sign-in.tsx#L14) | Zastosowanie wspólnego języka wizualnego do istniejącego sign-in/sign-up |

Home ma też własny [SessionRow:156](../../../src/app/(app)/index.tsx#L156).
Nie ma współdzielonego komponentu sesji w zbadanym katalogu komponentów;
podobne karty na Home i Calendar mogą inaczej zareagować na lokalne poprawki.

Stanów niewidocznych na mockach nie można pominąć:
loading, brak/niekompletny profil, brak planu, pusta lista sesji, błąd pobierania,
błąd generowania/potwierdzania, zapisane dane i rozwinięta sesja.
Gałęzie są w [Home:53](../../../src/app/(app)/index.tsx#L53),
[Calendar:57](../../../src/app/(app)/calendar.tsx#L57) oraz
[Profile:107](../../../src/app/(app)/profile.tsx#L107).

### 5. Kontrakty zachowania do zachowania

- Auth: logowanie, rejestracja, wylogowanie i aktualizacja sesji:
  [use-auth.tsx:6](../../../src/hooks/use-auth.tsx#L6).
- Profil: pobieranie i upsert użytkownika:
  [use-profile.ts:9](../../../src/hooks/use-profile.ts#L9).
  Pola i cele: [profile.ts:1](../../../src/types/profile.ts#L1).
  Wartości experience level z S2 nie są zamiennikiem obecnej domeny;
  jego `recreational` nie występuje w obecnym typie.
- Walidacja formularza, niestandardowy cel, komunikaty zapisu i sign-out
  pozostają częścią [Profile:127](../../../src/app/(app)/profile.tsx#L127).
  [RaceDateField:3](../../../src/components/race-date-field.tsx#L3)
  ustala minimalną datę za siedem dni. Nie kopiować dat/limitów suwaka z S2.
- Generowanie wymaga danych profilu, zastępuje plan użytkownika i zapisuje sesje:
  [use-training-plan.ts:114](../../../src/hooks/use-training-plan.ts#L114).
  Progresja zależy od poziomu; generator ma minimalny krok wzrostu,
  limit celu i określony rozkład sesji:
  [generator:34](../../../src/lib/training-plan-generator.ts#L34),
  [stałe:3](../../../src/types/training-plan.ts#L3).
  Hasła S2 „maksymalnie +10%”, deload i etapy treningu nie opisują
  zbadanej implementacji i nie powinny zostać obietnicami w nowym UI.
- Potwierdzenie sesji zapisuje czas potwierdzenia oraz opcjonalne tempo i notatki:
  [use-training-plan.ts:214](../../../src/hooks/use-training-plan.ts#L214).
  Zbadany [TrainingSessionRow:37](../../../src/types/training-plan.ts#L37)
  nie zawiera rzeczywistego dystansu, czasu trwania, RPE, tętna ani etapów
  rozgrzewki. Nie wyprowadzać tych danych z przykładowych liczb S4.
- Przesuwanie treningów pozostaje odłożonym zakresem:
  [roadmap:145](../../foundation/roadmap.md#L145).
  Zbadane hooks/types nie udostępniają operacji rankingu społecznościowego.

### 6. Platformy, integracje i weryfikacja

- W kodzie są cele native i web: [app.json:22](../../../app.json#L22),
  warunki web w [Home:53](../../../src/app/(app)/index.tsx#L53) i
  [Calendar:31](../../../src/app/(app)/calendar.tsx#L31).
  S1–S5 to mobilne referencje; brak zbadanej alternatywy tabletowej/desktopowej.
- [MaxContentWidth:108](../../../src/constants/theme.ts#L108) ogranicza treść,
  a Home/Calendar uwzględniają safe area i dolne zakładki.
  Zmiana wysokości/paddingów CTA i nawigacji musi zachować widoczność treści,
  klawiaturę, przewijanie i duży tekst systemowy.
- [Profile:141](../../../src/app/(app)/profile.tsx#L141) używa natywnych
  Host/Picker, a RaceDateField natywnego date pickera. Ich wygląd nie wynika
  z klas CSS mocka. Podobnie NativeTabs nie jest zwykłym webowym paskiem.
- Odczytano dokładne [dokumenty Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/),
  [Font](https://docs.expo.dev/versions/v57.0.0/sdk/font.md),
  [Native tabs](https://docs.expo.dev/versions/v57.0.0/sdk/router/native-tabs.md),
  [Symbols](https://docs.expo.dev/versions/v57.0.0/sdk/symbols.md)
  i [SplashScreen](https://docs.expo.dev/versions/v57.0.0/sdk/splash-screen.md).
  Font dokumentuje runtime loading i plugin; sam link Google Fonts w HTML
  nie dostarcza fontów do natywnych Text. NativeTabs ma właściwości kolorów
  i etykiet, ale np. `blurEffect` jest właściwością iOS.
- W mockach są Material Symbols; aplikacja używa Expo Symbols z nazwami
  per platform. Dokumentacja SDK 57 potwierdza SF Symbols na iOS i Material
  Symbols na Android/web. Różnica glyphów nie uzasadnia kopiowania webfontu
  ikon bez uwzględnienia platform.
- Screenshot S1 pokazuje niedziałający obraz logo i napis PaceCraft.
  To nie zgoda na rebranding ani wymaganie kopiowania uszkodzonego assetu.
  Własność/dostępność docelowych obrazów i plików fontów nie została potwierdzona.
- Istnieją polecenia `npm run lint`, `npm run typecheck`, `npm test`
  ([package.json](../../../package.json)). Obecna konfiguracja zawiera
  test generatora i test hooków ([vitest.config.mjs:12](../../../vitest.config.mjs#L12)).
  Są to testy logiki/narzędzi, nie dowód zgodności wizualnej.
- W tej fazie researchu nie uruchamiano aplikacji, testów ani buildu.
  Nie potwierdzono aktualnego wyglądu w runtime ani zgodności pikselowej.
  Plan potrzebuje porównania screenshotów tych samych stanów, przy ustalonym
  rozmiarze i skali, oraz kontroli native. Dla splash dokumentacja SDK 57
  ostrzega, że Expo Go nie odwzorowuje w pełni wydania produkcyjnego.

## Architecture Insights

Naturalny punkt zmiany to istniejąca ścieżka tokeny → komponenty współdzielone →
układy ekranów. Nie ma podstaw do zmiany backendu, algorytmu lub domeny danych.
Podłączenie rodzin fontów, motywu Routera i powłoki splash jest osobnym
zagadnieniem od podmiany kolorów w kartach. Zachowanie propsów i gałęzi stanów
jest granicą między redesignem a zmianą funkcji.

## Historical Context

- [Poprzedni plan-brief:34](../redesign-app/plan-brief.md#L34) opisuje wspólny
  system wizualny; bieżący kod theme/components potwierdza istnienie tego wzorca.
  Nie oznacza to, że jego poprzednia paleta jest nadal specyfikacją docelową.
- [Poprzedni plan:33](../redesign-app/plan.md#L33) wyłączał logikę biznesową
  i opisywał ręczną kontrolę wizualną. To zgodne z granicą obecnego zlecenia,
  ale nie stanowi dowodu, że obecne ekrany wyglądają poprawnie.
- [Test plan:89](../../foundation/test-plan.md#L89) mówi o jednym pliku testowym.
  Ta konkretna informacja jest nieaktualna wobec obecnego include w Vitest;
  nie unieważnia to jego zaleceń dotyczących ryzyk.
- [PRD:4](../../foundation/prd.md#L4) ma status draft, a roadmapa opisuje
  część prac jako in progress. Obecne zachowanie ustalono z kodu, nie z samych
  historycznych statusów. W sprawdzonym katalogu
  [foundation](../../foundation/) nie było pliku lessons.md.

## Related Research

Materiały poprzedniego redesignu:
[plan-brief.md](../redesign-app/plan-brief.md) i
[plan.md](../redesign-app/plan.md).
Nie utworzono ani nie zatwierdzono planu implementacji tej zmiany.

## Open Questions for Planning

1. Czy aplikacja ma być stale ciemna jak S1–S5, czy nadal podążać za systemem?
   Nie zbadano jasnego wariantu Stitch; wyłączenie obecnego light mode byłoby
   jawną zmianą UX, nie technicznym szczegółem.
2. Czy akceptowana jest zgodność stylu przy zachowaniu natywnych zakładek/pickerów,
   czy wymagana jest identyczna geometria webowych kontrolek? Ewentualna wymiana
   kontrolek musi zachować ich interakcje i dostępność.
3. Utrwalić hierarchię źródeł przy sprzecznościach DESIGN.md/HTML/screenshot,
   sposób dostarczenia fontów oraz zakres dozwolonych assetów. Bez odrębnej
   decyzji nazwa PaceCraft nie jest wymaganiem rebrandingu.
4. Ustalić platformy i referencyjne rozmiary do odbioru oraz adaptację logowania,
   pustych/błędnych stanów i szerokich ekranów, dla których nie zbadano mocków.

## Research Provenance

Rozpoznanie UI: agent `81aa7328-bc50-422c-9baa-88473c8ca0e0`;
kontrakty zachowania i wcześniejsze decyzje:
`97ec176f-c891-472d-9223-316c0df92341`.
Źródła Stitch, dokumentację SDK i syntezę odczytał/przygotował główny asystent.
Zakończono oba zakresy oraz doprecyzowano luki w odnośnikach i kontraktach danych.
Zmiany hooka/testu hooków oraz lokalna konfiguracja MCP w worktree były
niezależne od tego researchu; nie są częścią redesignu ani dowodem wdrożenia UI.
