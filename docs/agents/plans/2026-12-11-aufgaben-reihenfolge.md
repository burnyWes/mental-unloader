---
date: 2026-12-11T09:35:55.499915+00:00
git_commit: f8eb5383cc928d9bea4b3bb624bebeaa78fed39b
branch: main
story: MUL-019
topic: "Eigene Reihenfolge der offenen Aufgaben je Liste und Gerät"
tags: [plan, aufgaben, reihenfolge, spinbutton, voiceover, localstorage, e2e]
status: ready
---

# PLAN: MUL-019 — Eigene Reihenfolge der Aufgaben

Offene Aufgaben einer Liste lassen sich in eine eigene Reihenfolge bringen, zum Beispiel
TODO 2 von Platz 2 auf Platz 1. Das funktioniert mit und ohne VoiceOver. Mit VoiceOver
verhält sich jede Aufgabe im Sortiermodus wie ein Spinner: Wischen nach oben oder unten
verschiebt sie um einen Platz. Die Reihenfolge gilt nur auf diesem Gerät und wird nicht
synchronisiert. Auf „Liste bearbeiten“ lässt sie sich zurücksetzen.

## Akzeptanzkriterien

- In einer Liste mit mindestens 2 offenen Aufgaben öffnet der Knopf ⇅ („Aufgaben
  sortieren“) den Sortiermodus „<Liste> sortieren“. Der Knopf erscheint nur im Filter
  „Offen“.
- Im Sortiermodus ist jede offene Aufgabe ein `spinbutton`. VoiceOver liest
  „<Name>, Position n von m, anpassbar“.
- Wischen nach oben (`ArrowUp`) bzw. Tippen auf ▲ verschiebt die Aufgabe einen Platz nach
  oben. Wischen nach unten (`ArrowDown`) bzw. Tippen auf ▼ verschiebt sie einen Platz nach
  unten. Der Fokus bleibt auf der verschobenen Aufgabe, VoiceOver liest die neue
  Position.
- An den Rändern gibt es keinen Ringlauf. Die Aufgabe bleibt stehen und es ertönt
  `refuse`. Jeder erfolgreiche Schritt spielt `arrow`.
- Jeder Schritt wird sofort im localStorage dieses Geräts gespeichert. Firestore bleibt
  unberührt.
- „Fertig“ und „‹ Zurück“ führen zurück in die Liste, der Fokus liegt dann auf der
  Überschrift.
- Hat eine Liste auf diesem Gerät eine eigene Reihenfolge, zeigt die offene Ansicht genau
  diese. Wird eine Aufgabe 🔥 oder rückt ihr 📅 näher, ändert sich ihr Platz nicht.
- Aufgaben, die in der eigenen Reihenfolge fehlen, stehen direkt hinter der Aufgabe, die
  ihnen in der automatischen Sortierung vorausgeht, oder ganz vorn, wenn es keine solche
  Aufgabe gibt. Das gilt für neue, auf einem anderen Gerät angelegte, aus einer anderen
  Liste verschobene und wieder geöffnete Aufgaben.
- Erledigte Aufgaben bleiben nach Erledigungsdatum sortiert, die Seite „Dringend“ bleibt
  automatisch sortiert.
- Der Fokus nach dem Erledigen oder Löschen einer Aufgabe folgt der angezeigten, also der
  eigenen Reihenfolge.
- „Liste bearbeiten“ zeigt „Reihenfolge zurücksetzen“ nur, wenn für die Liste auf diesem
  Gerät eine eigene Reihenfolge besteht. Der Knopf wirkt sofort und ohne Rückfrage,
  unabhängig von „Speichern“. Danach wird „Reihenfolge zurückgesetzt.“ angesagt, der
  Knopf verschwindet und der Fokus geht auf die Überschrift.
- Wird eine Liste oder ein Ordner gelöscht, wird die gespeicherte Reihenfolge der
  betroffenen Listen auf diesem Gerät entfernt.
- Ist der localStorage nicht verfügbar oder blockiert, bleibt die App benutzbar. Sortieren
  wirkt dann nur bis zum Neuladen.

## Wesentliche Entscheidungen und Abwägungen

1. **Die eigene Reihenfolge ersetzt die automatische vollständig:**
   - Warum: vorhersehbar. Nichts springt unerwartet weg, was gerade für VoiceOver wichtig
     ist. 🔥 ist in der Zeile weiterhin sichtbar.
   - Auswirkung: Gespeichert wird je Liste eine Folge von `TaskId`s. Aufgaben, die darin
     fehlen, werden nach der automatischen Sortierung eingereiht (siehe Zielbild).
     Gespeicherte Ids, die nicht mehr zu einer offenen Aufgabe der Liste gehören, werden
     beim Anzeigen ignoriert und beim nächsten Schritt nicht mehr mitgespeichert.
2. **Sortiermodus statt dauerhaft verschiebbarer Zeilen und statt Drag & Drop:**
   - Warum: Die normale Liste bleibt unverändert, es gibt keinen dritten Wisch-Stopp pro
     Zeile und kein versehentliches Verschieben. Drag & Drop wäre teuer und brächte
     VoiceOver nichts.
   - Auswirkung: neue Seite `sortList` in `FoldersAreaPage`, erreicht per
     `slideForward`/`slideBack` wie alle Unterseiten. Ihr Verschwinden auf einem anderen
     Gerät läuft über `shownWithList` wie bei `list`.
3. **Spinbutton je Zeile, aufbauend auf dem vorhandenen `SpinButton`:**
   - Warum: VoiceOver auf iOS schickt beim Wischen auf `role="spinbutton"` simulierte
     `keydown`-Ereignisse `ArrowUp`/`ArrowDown` (WebKit r263823, siehe MUL-006). Die
     Komponente ist dafür schon erprobt.
   - Auswirkung: `aria-valuenow` = Position (1 = oben), `aria-valuemin` 1,
     `aria-valuemax` = Anzahl, `aria-valuetext` „Position n von m“. `ArrowUp` heißt
     **nach oben**, also Position − 1. Die Richtung ist hier umgekehrt zum Stichtag, wo
     `ArrowUp` den Wert erhöht.
   - `SpinButton` bekommt zusätzlich zu `labelledBy` eine Prop `label` für `aria-label`.
   - Am Rand ändert sich `aria-valuenow` nicht, deshalb schickt WebKit die Taste ein
     zweites Mal (siehe MUL-006). Das ergibt höchstens einen zweiten `refuse`-Ton, aber
     keine falsche Verschiebung. Ein Test sichert, dass ein zweites `ArrowUp` auf Platz 1
     nichts ändert.
4. **Nach jedem Schritt wird die verschobene Zeile ausdrücklich fokussiert:**
   - Warum: React verschiebt beim Umsortieren DOM-Knoten. Dabei kann der Browser den
     Fokus verlieren.
   - Auswirkung: `TaskSortPage` merkt sich die zuletzt verschobene `TaskId` und
     fokussiert deren Spinbutton in einem `useEffect`.
5. **Fachlogik rein in `tasks/domain/taskOrder.ts`:**
   - `openTasksInCustomOrder(tasks, customOrder)` und `moveTaskInOrder(order, id, step)`
     sind reine Funktionen und werden ohne Mocks getestet.
6. **Port `TaskOrderClient` in `tasks/api/` mit localStorage-Adapter:**
   - Warum: Das ist dasselbe Muster wie bei `ChorePersonChoiceClient`
     (`src/chores/api/`). Der Port ist synchron, weil localStorage synchron ist.
   - Auswirkung: Es gibt einen Schlüssel `taskOrders` mit JSON
     `{ [listId]: TaskId[] }`. Ungültige Inhalte gelten als „keine eigene Reihenfolge“.
     Der Client wird von `main.tsx` über `App` und `SignedInApp` an `FoldersArea`
     gereicht. Der Hook `useTaskOrders` hält den Zustand für die Darstellung.
7. **Zurücksetzen sofort und ohne Rückfrage auf „Liste bearbeiten“:**
   - Warum: Es geht nur eine Sortierung auf diesem Gerät verloren, keine Daten.
   - Auswirkung: Der Knopf steht als Kind von `NameFormPage` unter `FolderSelect`, nicht in
     der `BottomBar`.

## Ausgangslage

```
ListPage (src/tasks/ui/ListPage.tsx:42)
  └─ tasksShownIn(filter, tasks)              src/tasks/ui/foldersAreaPage.ts:189
       ├─ 'open'      → openTasksInOrder()          src/tasks/domain/taskOrder.ts:41
       │                 🔥 (nach since) → 📅 (nach Datum) → ☕; dann createdAt, id
       └─ 'completed' → completedTasksInOrder()     src/tasks/domain/taskOrder.ts:45
  └─ <li><TaskRow>  = [Name → öffnen][✓]           src/tasks/ui/TaskRow.tsx:274

FoldersArea (src/tasks/ui/FoldersArea.tsx)
  ├─ followingTask()  :264  ─┐  Fokus-Index nach Erledigen/Löschen,
  ├─ followingPlace() :273  ─┘  ebenfalls über tasksShownIn('open')
  ├─ deleteList()     :221
  ├─ deleteFolder()   :190
  └─ case 'editList'  :570  → NameFormPage + FolderSelect

Seite „Dringend“: urgentTasksOf → openTasksInOrder (src/tasks/domain/organizer.ts:128)
Geräte-Einstellung als Vorbild: src/chores/api/localStorageChorePersonChoiceClient.ts
Spinner: src/shared/ui/SpinButton.tsx, genutzt in src/tasks/ui/DeadlineStepper.tsx
```

Heute gibt es keine Reihenfolge, die man selbst festlegt. Die offene Liste wird bei jedem
Rendern automatisch nach Fälligkeit sortiert.

## Zielbild

### Listenseite (vorher → nachher)

```
Vorher                                  Nachher (Filter „Offen“, ≥ 2 offene Aufgaben)
‹ Zurück                                ‹ Zurück
Liste A                  [✎][+]         Liste A               [⇅][✎][+]
[ Offen 3 ][ Erledigt 2 ]               [ Offen 3 ][ Erledigt 2 ]
╭─────────────────────┬────╮            ╭─────────────────────┬────╮
│ Müll rausbringen    │ ✓  │            │ Reifen wechseln     │ ✓  │  ← eigene
╰─────────────────────┴────╯            ╰─────────────────────┴────╯    Reihenfolge
╭─────────────────────┬────╮            ╭─────────────────────┬────╮
│ Reifen wechseln     │ ✓  │            │ Müll rausbringen    │ ✓  │
╰─────────────────────┴────╯            ╰─────────────────────┴────╯
```

⇅ hat `aria-label="Aufgaben sortieren"` und steht vor ✎ und +.

### Sortiermodus (neu)

```
‹ Zurück
Liste A sortieren
╭───┬──────────────────────────┬───╮
│ ▲ │ Reifen wechseln          │ ▼ │   role="spinbutton", aria-label="Reifen wechseln",
╰───┴──────────────────────────┴───╯   aria-valuenow=1, aria-valuetext="Position 1 von 3"
╭───┬──────────────────────────┬───╮
│ ▲ │ Müll rausbringen         │ ▼ │
╰───┴──────────────────────────┴───╯
╭───┬──────────────────────────┬───╮
│ ▲ │ Keller aufräumen         │ ▼ │
╰───┴──────────────────────────┴───╯
────────────────────────────────────
[ ✓ Fertig ]                           BottomBar
```

- ▲/▼ sind `aria-hidden="true"`, `tabIndex={-1}` und behalten den Fokus per
  `onPointerDown` → `preventDefault()`, genau wie in `DeadlineStepper.tsx:17`.
- Die Zeile zeigt nur den Namen. Fälligkeitsdetails werden nicht gebraucht, die Zeile soll
  kurz bleiben.

VoiceOver-Ablauf:

```
Fokus: „Müll rausbringen, Position 2 von 3, anpassbar“
Wisch ↑  → Müll steht oben, Ton arrow, VoiceOver: „Position 1 von 3“
Wisch ↑  → bleibt oben, Ton refuse, VoiceOver: „Position 1 von 3“
```

### Liste bearbeiten (vorher → nachher)

```
Vorher                                  Nachher (eigene Reihenfolge besteht)
‹ Zurück                                ‹ Zurück
Liste bearbeiten                        Liste bearbeiten
Name    [Liste A          ]             Name    [Liste A          ]
Ordner  [Haushalt        ▾]             Ordner  [Haushalt        ▾]

                                        [ ⟲ Reihenfolge zurücksetzen ]
────────────────────────────            ────────────────────────────
[ 💾 Speichern ][ 🗑 Löschen ]          [ 💾 Speichern ][ 🗑 Löschen ]
```

### Einreihen fehlender Aufgaben

```
automatisch:   A  B  N  C  D        (N ist neu)
eigene:        C  A  B  D
angezeigt:     C  A  B  N  D        N steht hinter B, seinem automatischen Vorgänger

Ohne automatischen Vorgänger (N ganz vorn in der automatischen Sortierung):
angezeigt:     N  C  A  B  D
```

Die Regel: Man geht die automatische Sortierung von vorn nach hinten durch. Jede fehlende
Aufgabe wird direkt hinter ihren automatischen Vorgänger in die bereits aufgebaute Folge
eingefügt. Hat sie keinen Vorgänger, kommt sie an den Anfang. Mehrere fehlende
Aufgaben in Folge behalten so ihre automatische Reihenfolge untereinander.

### Schichten

```
main.tsx ── createLocalStorageTaskOrderClient()
   └─ App ─ SignedInApp ─ FoldersArea(taskOrderClient)
                              └─ useTaskOrders(client)      tasks/ui
                                    ├─ customOrderOf(listId)
                                    ├─ saveOrder(listId, ids)
                                    └─ clearOrders(listIds)
                              └─ tasksShownIn(filter, tasks, customOrder)
                                    └─ openTasksInCustomOrder()   tasks/domain
TaskOrderClient (tasks/api) ◄── localStorage- / InMemory-Adapter
```

## Abstraktionen und Wiederverwendung

- `src/tasks/domain/`
  - `taskOrder.ts`:
    - `CustomTaskOrder = readonly TaskId[]` (neuer Typ)
    - `openTasksInCustomOrder(tasks, customOrder: CustomTaskOrder | null)` (neu). Bei
      `null` liefert es dasselbe wie `openTasksInOrder`.
    - `moveTaskInOrder(order: readonly TaskId[], id: TaskId, step: OrderStep): readonly TaskId[] | null`
      (neu). `OrderStep = 'up' | 'down'`, liefert `null` am Rand oder bei unbekannter Id.
  - `announcements.ts`: `taskPositionLabel(position, count)` → „Position 2 von 3“,
    `sortListHeading(name)` → „Liste A sortieren“,
    `TASK_ORDER_RESET_ANNOUNCEMENT` → „Reihenfolge zurückgesetzt.“
- `src/tasks/api/`
  - `taskOrderClient.ts` (neu): `TaskOrderClient` mit `readOrders(): TaskOrders`,
    `writeOrder(listId, order)`, `removeOrders(listIds)`. Dazu
    `TaskOrders = Readonly<Record<ListId, CustomTaskOrder>>`.
  - `localStorageTaskOrderClient.ts` (neu): Schlüssel `TASK_ORDERS_KEY = 'taskOrders'`,
    robust wie `localStorageChorePersonChoiceClient.ts` (try/catch, `DeviceStorage`
    aus `shared/appearance/appearanceClient.ts`). Beim Lesen werden nur Einträge
    übernommen, die ein Array von Strings sind.
  - `inMemoryTaskOrderClient.ts` (neu): Fake mit `storedOrders()` für Tests.
- `src/shared/ui/SpinButton.tsx`: optionale Prop `label` (`aria-label`). `labelledBy`
  wird optional, eines von beiden ist Pflicht (Union-Typ der Props).
- `src/tasks/ui/`
  - `useTaskOrders.ts` (neu): Hook nach dem Muster von `useChorePersonChoice.ts`, aber
    mit allen Listen.
  - `foldersAreaPage.ts`: `tasksShownIn(filter, tasks, customOrder)`, neue Seite
    `{ kind: 'sortList'; id; folderId }` bzw. `{ kind: 'sortList'; list; folder }`,
    aufgelöst in `resolveFoldersAreaPage` über `shownWithList`.
  - `TaskSortPage.tsx` (neu): Sortiermodus. Nutzt `useHeadingFocus`, `BottomBar`,
    `SpinButton`, `usePageSlide().playSound`.
  - `SortIcon.tsx` (neu): ⇅-Icon im Stil der übrigen Icons (`PencilIcon.tsx` als Vorlage).
  - `ListPage.tsx`: Props `customOrder` und `onSort`, ⇅-Knopf.
  - `FoldersArea.tsx`: Prop `taskOrderClient`, Hook, Seite `sortList`,
    `followingTask`/`followingPlace` mit eigener Reihenfolge, Zurücksetzen in `editList`,
    Aufräumen in `deleteList`/`deleteFolder`.
  - `foldersAreaHarness.tsx`: optionaler In-Memory-`TaskOrderClient`, in
    `renderFoldersArea` zurückgegeben.
- `src/App.tsx`, `src/SignedInApp.tsx`, `src/main.tsx`: Durchreichen von
  `taskOrderClient`. `App.test.tsx` bekommt den In-Memory-Fake.
- `src/index.css`: Klassen für die Sortierzeile (`taskSortRow`, `taskSortName`) auf
  Basis der vorhandenen `taskRow`-/`stepButton`-Stile.

## Logging und Beobachtbarkeit

Keine Änderungen.

## Umsetzung

### Phase 1: Eigene Reihenfolge per Sortiermodus

Abhängigkeiten: keine

Offene Aufgaben lassen sich im Sortiermodus verschieben. Die Reihenfolge wird je Gerät
gespeichert und in der Liste angezeigt.

**Aufgaben**:

- [x] `taskOrder.test.ts` zuerst schreiben, dann `taskOrder.ts`:
  - `openTasksInCustomOrder` mit `null` entspricht `openTasksInOrder`.
  - Die eigene Reihenfolge gewinnt gegen die Fälligkeit (eine ☕-Aufgabe vor einer
    🔥-Aufgabe bleibt vorn).
  - Eine fehlende Aufgabe steht hinter ihrem automatischen Vorgänger (Beispiel aus dem
    Zielbild).
  - Eine fehlende Aufgabe ohne Vorgänger steht vorn.
  - Mehrere fehlende Aufgaben behalten untereinander die automatische Reihenfolge.
  - Ids erledigter, gelöschter oder fremder Aufgaben werden ignoriert.
  - Eine erledigte wiederkehrende Aufgabe bleibt an ihrem eigenen Platz.
  - `moveTaskInOrder` nach oben und unten, `null` an beiden Rändern und bei unbekannter
    Id.
- [x] `announcements.ts` + Tests: `taskPositionLabel`, `sortListHeading`.
- [x] `taskOrderClient.ts`, `inMemoryTaskOrderClient.ts`.
- [x] `localStorageTaskOrderClient.ts` + `localStorageTaskOrderClient.test.ts` nach dem
  Muster von `localStorageChorePersonChoiceClient.test.ts`:
  - liest gespeicherte Reihenfolgen
  - liest `null`, kaputtes JSON, Nicht-Objekte und Einträge, die kein String-Array
    sind, als leer bzw. ohne diesen Eintrag
  - `writeOrder` ergänzt bzw. überschreibt nur die eine Liste
  - bleibt ohne Speicher und bei blockiertem Speicher benutzbar
- [x] `SpinButton.tsx`: Prop `label`. `SpinButton.test.tsx` um einen Fall mit
  `aria-label` ergänzen.
- [x] `useTaskOrders.ts`:
  ```ts
  export function useTaskOrders(client: TaskOrderClient) {
    const [orders, setOrders] = useState(() => client.readOrders())
    function customOrderOf(listId: ListId): CustomTaskOrder | null
    function saveOrder(listId: ListId, order: CustomTaskOrder): void
    function removeOrders(listIds: readonly ListId[]): void
    return { customOrderOf, saveOrder, removeOrders }
  }
  ```
- [x] `foldersAreaPage.ts`: `tasksShownIn` bekommt `customOrder: CustomTaskOrder | null`
  (wirkt nur bei `'open'`). Neue Seite `sortList` in `FoldersAreaPage`,
  `ShownFoldersAreaPage` und `resolveFoldersAreaPage`. `foldersAreaPage.test.ts`
  ergänzen: `sortList` wird aufgelöst, eine verschwundene Liste führt zum Ordner mit
  `vanished: 'list'`.
- [x] `SortIcon.tsx`.
- [x] `ListPage.tsx`: Props `customOrder`, `onSort`. Den ⇅-Knopf nur zeigen, wenn
  `filter === 'open'` und mindestens 2 offene Aufgaben angezeigt werden.
- [x] `TaskSortPage.tsx`: Props `list`, `tasks` (bereits in angezeigter Reihenfolge),
  `onMove(id, step)`, `onDone`, `onBack`.
  - Überschrift `sortListHeading(list.name)` mit `useHeadingFocus`.
  - Je Zeile ▲, `SpinButton` und ▼. `onStep(1)` (ArrowUp) bedeutet `'up'`.
  - `onMove` liefert `boolean` (verschoben oder nicht). Danach spielt die Seite `arrow`
    bzw. `refuse`.
  - Die zuletzt bewegte Id wird nach dem Rendern fokussiert.
  - In der `BottomBar` steht `[✓ Fertig]` (`CheckIcon`).
- [x] `FoldersArea.tsx`:
  - Prop `taskOrderClient`, `useTaskOrders`.
  - `ListPage` bekommt `customOrder` und `onSort` → `slideForward` auf `sortList`.
  - `case 'sortList'`: `moveTask` berechnet aus der angezeigten Reihenfolge
    `moveTaskInOrder` und speichert bei Erfolg mit `saveOrder`. `onDone`/`onBack` führen
    per `slideBack` zur Liste mit Filter `'open'` und `LIST_HEADING_FOCUS`.
  - `followingTask`/`followingPlace` übergeben `customOrderOf(task.listId)` an
    `tasksShownIn`.
- [x] `App.tsx`, `SignedInApp.tsx`, `main.tsx`, `App.test.tsx`,
  `foldersAreaHarness.tsx`: `taskOrderClient` durchreichen.
- [x] `index.css`: Sortierzeile.
- [x] Neuer Komponententest `src/tasks/ui/FoldersAreaTaskOrder.test.tsx`:
  - ⇅ fehlt bei einer offenen Aufgabe und im Filter „Erledigt“, erscheint ab 2 offenen.
  - Der Sortiermodus zeigt die Überschrift „Liste A sortieren“, die Spinbuttons mit Name
    und „Position n von m“, und hat keine axe-Verstöße (`src/testSupport/accessibility.ts`).
  - `ArrowUp` auf Position 2 verschiebt nach oben. Der Fokus bleibt auf dem Spinbutton
    der Aufgabe, der Ton `arrow` wird gespielt, `storedOrders()` enthält die neue
    Reihenfolge.
  - `ArrowUp` auf Position 1 zweimal ändert nichts und spielt `refuse`.
  - ▲/▼ per Klick verschieben ebenso.
  - Nach „Fertig“ zeigt die Liste die eigene Reihenfolge, der Fokus liegt auf der
    Überschrift.
  - Eine neu angelegte Aufgabe wird nach der Einreihungsregel einsortiert.
  - Eine mit eigener Reihenfolge vorbelegte Liste zeigt diese Reihenfolge direkt.
  - Erledigt man eine Aufgabe in eigener Reihenfolge, landet der Fokus auf der Aufgabe,
    die dort folgt.
  - Wird die Liste während des Sortierens auf einem anderen Gerät gelöscht, erscheint der
    Ordner mit der bekannten Ansage.
- [x] E2E `e2e/taskOrder.spec.ts`: Liste mit 3 Aufgaben anlegen, Sortiermodus öffnen,
  per Tastatur (`ArrowUp`) die dritte Aufgabe nach oben schieben, „Fertig“ drücken, neu
  laden: Die Reihenfolge bleibt, und der Fokus bleibt im echten Browser nach jedem
  Schritt auf dem Spinbutton.

**Automatisierte Verifikation**:

- [x] `npx vitest run src/tasks/domain/taskOrder.test.ts src/tasks/api/localStorageTaskOrderClient.test.ts src/tasks/ui/FoldersAreaTaskOrder.test.tsx src/shared/ui/SpinButton.test.tsx src/tasks/ui/foldersAreaPage.test.ts` läuft grün.
- [x] `npm run test && npm run test:rules` läuft grün.
- [x] `npm run lint` läuft fehlerfrei, inklusive Architekturgrenzen.
- [x] `npm run build` läuft fehlerfrei.
- [x] `npm run test:e2e` läuft grün: `e2e/taskOrder.spec.ts` grün; die zwei bekannten
  Ausfälle aus `docs/notes.txt` (lists.spec.ts:65, urgent.spec.ts:22) sind auch ohne
  diese Änderung rot.

**Manuelle Verifikation**:

- [ ] iPhone mit VoiceOver: In einer Liste mit 3 Aufgaben ⇅ öffnen. Auf der zweiten
  Aufgabe liest VoiceOver „<Name>, Position 2 von 3, anpassbar“. Ein Wisch nach oben
  verschiebt sie auf Platz 1 und liest „Position 1 von 3“, der VoiceOver-Cursor bleibt
  auf ihr. Ein weiterer Wisch nach oben ändert nichts und spielt den Ablehnungston.
- [ ] iPhone ohne VoiceOver: ▲/▼ verschieben die Aufgaben, die Seite scrollt dabei
  nicht.
- [ ] Nach „Fertig“ und einem Neuladen der App bleibt die Reihenfolge erhalten. Auf
  einem zweiten Gerät ist die Liste weiterhin automatisch sortiert.

### Phase 2: Reihenfolge zurücksetzen

Abhängigkeiten: Phase 1

Die eigene Reihenfolge lässt sich auf „Liste bearbeiten“ zurücksetzen. Beim Löschen von
Listen und Ordnern wird sie aufgeräumt.

**Aufgaben**:

- [x] `announcements.ts` + Test: `TASK_ORDER_RESET_ANNOUNCEMENT`.
- [x] `FoldersArea.tsx`, `case 'editList'`: Unter `FolderSelect` den Knopf
  `[⟲ Reihenfolge zurücksetzen]` (`ReopenIcon` als ⟲) nur zeigen, wenn
  `customOrderOf(list.id) !== null`. Beim Klick:
  - `removeOrders([list.id])` aufrufen
  - `announce(TASK_ORDER_RESET_ANNOUNCEMENT)`, `playSound('confirm')`
  - den Fokus auf die Überschrift „Liste bearbeiten“ setzen
  - den Entwurf (Name, Ordner) unverändert lassen
- [x] `NameFormPage.tsx`: neue optionale Prop `headingRef?: Ref<HTMLHeadingElement>`,
  das `h1` bekommt `ref={headingRef}` und `tabIndex={-1}`. `FoldersArea` hält
  `const editListHeading = useRef<HTMLHeadingElement>(null)`, übergibt ihn bei
  `editList` und ruft im Reset-Handler `editListHeading.current?.focus()` auf. Die
  Überschrift bleibt beim Neurendern stehen, deshalb geht der Fokus nicht verloren, wenn
  der Knopf verschwindet. Das Namensfeld wird beim Öffnen weiterhin zuerst fokussiert.
- [x] `deleteList` ruft `removeOrders([list.id])` auf, `deleteFolder` ruft
  `removeOrders(idsOf(listsOfFolder(...)))` auf.
- [x] Komponententests in `FoldersAreaTaskOrder.test.tsx`:
  - Ohne eigene Reihenfolge fehlt der Knopf.
  - Mit eigener Reihenfolge: Der Klick entfernt sie (`storedOrders()`), sagt
    „Reihenfolge zurückgesetzt.“ an, der Knopf verschwindet, der Fokus liegt auf der
    Überschrift, der Name im Entwurf bleibt geändert. „Zurück“ zeigt danach die
    automatische Sortierung.
  - Beim Löschen einer Liste bzw. eines Ordners wird die Reihenfolge entfernt.
  - Keine axe-Verstöße auf „Liste bearbeiten“ mit Knopf.

**Automatisierte Verifikation**:

- [x] `npx vitest run src/tasks/ui/FoldersAreaTaskOrder.test.tsx src/tasks/domain/announcements.test.ts` läuft grün.
- [x] `npm run test && npm run test:rules` läuft grün.
- [x] `npm run lint` läuft fehlerfrei.
- [x] `npm run build` läuft fehlerfrei.

**Manuelle Verifikation**:

- [ ] iPhone mit VoiceOver: Nach dem Sortieren auf „Liste bearbeiten“ wechseln.
  „Reihenfolge zurücksetzen“ ist vorhanden, nach dem Doppeltippen wird
  „Reihenfolge zurückgesetzt“ angesagt und der Fokus steht auf der Überschrift. Zurück
  in der Liste ist die automatische Sortierung wieder aktiv.

## Notizen zur Umsetzung

- `SpinButton` nimmt `ref` als normale Prop (React 19) statt `forwardRef`. `TaskSortPage`
  fokussiert darüber nach jedem Schritt den Spinbutton der verschobenen Aufgabe.
- Das `h1` von `NameFormPage` hat jetzt überall `tabIndex={-1}`, damit der Fokus nach
  dem Zurücksetzen dort landen kann.
- „Fertig“ spielt `confirm`, „‹ Zurück“ den normalen Seitenwechsel.

## Verweise

- `docs/agents/plans/2026-10-10-stichtag.md` (MUL-006): VoiceOver-Wischgesten auf
  `role="spinbutton"`, WebKit r263823 / Bug 213744, doppelte Taste bei unverändertem
  `aria-valuenow`, Bug 221102 zu `aria-valuemin`/`aria-valuemax`.
- `src/chores/api/localStorageChorePersonChoiceClient.ts`: Muster für Geräte-Einstellungen.
- `src/tasks/ui/DeadlineStepper.tsx`: ▲/▼-Knöpfe neben `SpinButton`.
