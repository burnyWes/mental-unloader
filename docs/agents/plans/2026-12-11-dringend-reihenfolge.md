---
date: 2026-12-11T10:50:52.071222+00:00
git_commit: 8fd8df70d77d7dedab345757326f143a801c62b6
branch: main
story: MUL-020
topic: "Eigene Reihenfolge der Seite Dringend und Zurücksetzen im Sortiermodus"
tags: [plan, aufgaben, dringend, reihenfolge, spinbutton, voiceover, localstorage, e2e]
status: ready
---

# PLAN: MUL-020 — Dringend-Seite sortieren

Die Seite „Dringend“ lässt sich wie die Listen aus MUL-019
(`docs/agents/plans/2026-12-11-aufgaben-reihenfolge.md`) in eine eigene Reihenfolge
bringen. Diese gilt nur auf diesem Gerät und ist unabhängig von den Reihenfolgen der
Listen. Zurückgesetzt wird künftig in jedem Sortiermodus direkt, nicht mehr auf „Liste
bearbeiten“.

## Akzeptanzkriterien

- Auf „Dringend“ steht ab 2 Zeilen rechts neben der Überschrift der Knopf ⇅ („Aufgaben
  sortieren“). Er öffnet per Seitenwechsel „Dringend sortieren“. Die Seite hat keine
  Navigationsleiste, aber „‹ Zurück“, und der Fokus liegt auf der Überschrift.
- Im Sortiermodus ist jede dringende Aufgabe ein `spinbutton`. Sichtbar sind der Name und
  darunter „Ordner › Liste“. VoiceOver liest „<Name>, <Ordner>, <Liste>, Position n von m,
  anpassbar“.
- ▲/▼, `ArrowUp`/`ArrowDown`, die Töne `arrow`/`refuse`, fehlender Ringlauf und der Fokus
  auf der verschobenen Aufgabe verhalten sich wie in MUL-019.
- Jeder Schritt wird sofort im localStorage-Schlüssel `urgentTaskOrder` gespeichert.
  Firestore, die Reihenfolgen der Listen (`taskOrders`) und andere Geräte bleiben
  unberührt.
- Die Seite „Dringend“ zeigt die eigene Reihenfolge. Aufgaben, die darin fehlen (neu
  🔥, 📅-Vorlauf erreicht, wiederkehrend wieder fällig, wieder geöffnet), stehen hinter
  ihrem automatischen Vorgänger **innerhalb der Dringend-Liste**. Ohne Vorgänger stehen
  sie ganz vorn.
- Der Fokus nach Erledigen, Löschen, Zurück, Abbrechen und „nicht mehr dringend“ folgt der
  angezeigten, also der eigenen Reihenfolge.
- Der Badge-Zähler am Dringend-Knopf bleibt unverändert.
- Ändern sich die dringenden Aufgaben während des Sortierens (anderes Gerät,
  Mitternacht), passen sich die Zeilen an und die Seite bleibt offen.
- „Fertig“ (Ton `confirm`) und „‹ Zurück“ führen zur Seite „Dringend“, der Fokus liegt
  dann auf der Überschrift.
- Jeder Sortiermodus, „<Liste> sortieren“ wie „Dringend sortieren“, zeigt in der
  `BottomBar` „⟲ Zurücksetzen“ vor „✓ Fertig“. Der Knopf erscheint nur, wenn eine eigene
  Reihenfolge besteht, und wirkt sofort und ohne Rückfrage. Danach gilt:
  - Die Zeilen stehen in automatischer Reihenfolge.
  - Es wird „Reihenfolge zurückgesetzt.“ angesagt, es ertönt `confirm`.
  - Der Knopf verschwindet, der Fokus liegt auf der Überschrift, der Sortiermodus bleibt
    offen.
- „Liste bearbeiten“ hat keinen Knopf „Reihenfolge zurücksetzen“ mehr. Beim Löschen von
  Listen und Ordnern werden ihre Reihenfolgen weiterhin entfernt.

## Wesentliche Entscheidungen und Abwägungen

1. **Eigene, unabhängige Dringend-Reihenfolge je Gerät:**
   - Warum: Die Dringend-Seite mischt Listen. Aus den Reihenfolgen der Listen ergibt sich
     keine sinnvolle Gesamtreihenfolge.
   - Auswirkung: Gespeichert wird eine Folge von `TaskId`s. Sortieren auf „Dringend“
     wirkt nicht auf die Listen, und umgekehrt.
2. **Einreihung wie in MUL-019:**
   - Warum: Das Verhalten ist überall gleich, und die erprobte Logik wird wiederverwendet.
   - Auswirkung: `placeBehindAutomaticPredecessor` wird generisch über eine Id-Funktion.
     Neu ist `urgentTasksInCustomOrder(urgentTasks, customOrder)` in `organizer.ts`. Die
     „automatische Reihenfolge“ ist dabei die Ausgabe von `urgentTasksOf`, also nur die
     dringenden Aufgaben. Gespeicherte Ids, die gerade nicht dringend sind, werden beim
     Anzeigen ignoriert. Beim nächsten Schritt speichert `moveTaskInOrder` nur die
     angezeigten Ids, sie fallen dann also heraus. Kommt eine Aufgabe vorher zurück, steht
     sie wieder an ihrem alten Platz.
3. **Herkunft in der Sortierzeile:**
   - Warum: Gleichnamige Aufgaben aus verschiedenen Listen bleiben unterscheidbar.
   - Auswirkung: Die Zeilen von `TaskSortPage` tragen eine optionale `TaskOrigin`. Das
     `aria-label` wird zu „Name, Ordner, Liste“, die sichtbare Herkunft ist `aria-hidden`.
4. **`TaskOrderClient` erweitern statt neuen Port anlegen:**
   - Warum: keine Migration der vorhandenen `taskOrders` und kein doppelter Code zum
     Lesen, Prüfen und Schreiben.
   - Auswirkung: Neu sind `readUrgentOrder(): CustomTaskOrder | null`,
     `writeUrgentOrder(order)` und `removeUrgentOrder()` mit dem Schlüssel
     `URGENT_TASK_ORDER_KEY = 'urgentTaskOrder'`. Ein ungültiger Inhalt gilt als `null`.
5. **Badge unberührt, `UrgentArea` ordnet selbst:**
   - Warum: Die Reihenfolge ändert die Anzahl nicht. `SignedInApp` muss keinen
     Reihenfolge-Zustand halten.
   - Auswirkung: `SignedInApp` reicht `taskOrderClient` an `UrgentArea` weiter.
     `UrgentArea` hält `useUrgentTaskOrder(client)` und rechnet
     `shownUrgentTasks = urgentTasksInCustomOrder(urgentTasks, customOrder)`. Alle
     Fokus- und Index-Berechnungen (`openTask`, `focusAfterLeaving`, `UrgentPage`) laufen
     über `shownUrgentTasks`.
6. **`TaskSortPage` verallgemeinert:**
   - Warum: Listen und „Dringend“ nutzen dieselbe Seite.
   - Auswirkung: Die Seite bekommt `heading: string` statt `list`, `rows: readonly
     TaskSortRow[]` statt `tasks`, `canReset: boolean` und `onReset: () => void`.
     Den Fokus nach dem Zurücksetzen setzt die Seite selbst auf ihre Überschrift.
7. **Zurücksetzen nur noch im Sortiermodus:**
   - Warum: Es gibt einen Ort zum Zurücksetzen, nämlich den, an dem man auch sortiert.
   - Auswirkung: `resetTaskOrder` und `editListHeading` in `FoldersArea.tsx` sowie die
     Prop `headingRef` von `NameFormPage.tsx` entfallen. `tabIndex={-1}` am `h1` von
     `NameFormPage` bleibt, es stört nicht.

## Ausgangslage

```
SignedInApp (src/SignedInApp.tsx:79)
  urgentTasks = urgentTasksOf(organizer, today)          ← Badge (areasWithUrgentCount)
     └─ openTasksInOrder(alle).filter(isUrgentOn).map(withOrigin)
                                                         src/tasks/domain/organizer.ts:124
  └─ UrgentArea (urgentTasks)                            src/tasks/ui/UrgentArea.tsx:33
       ├─ page: overview | task                          src/tasks/ui/urgentAreaPage.ts:15
       ├─ openTask → openedAt = Index in urgentTasks     :58
       ├─ leaveTask → focusAfterLeaving(urgentTasks)     :67
       └─ UrgentPage: „Dringend“ ohne Knöpfe             src/tasks/ui/UrgentPage.tsx:44

MUL-019:
  TaskOrderClient (readOrders, writeOrder, removeOrders) src/tasks/api/taskOrderClient.ts
    localStorage 'taskOrders' = { [listId]: TaskId[] }   src/tasks/api/localStorageTaskOrderClient.ts
  placeBehindAutomaticPredecessor(Task[], order)         src/tasks/domain/taskOrder.ts:59
  TaskSortPage(list, tasks, onMove, onDone, onBack)      src/tasks/ui/TaskSortPage.tsx
  Zurücksetzen auf „Liste bearbeiten“                    src/tasks/ui/FoldersArea.tsx:669
    resetTaskOrder :369, editListHeading :111, NameFormPage.headingRef
```

## Zielbild

### Seite „Dringend“ (vorher → nachher)

```
Vorher                                  Nachher (≥ 2 Zeilen)
[Navigation 🔥3 …]                      [Navigation 🔥3 …]
Dringend                                Dringend                     [⇅]
╭──────────────────────┬────╮           ╭──────────────────────┬────╮
│ Müll rausbringen     │ ✓  │           │ Reifen wechseln      │ ✓  │  ← eigene
│ 🔥 dringend          │    │           │ 📅 08.10. überfällig │    │    Reihenfolge
│ Familie › Haushalt   │    │           │ Auto › Wartung       │    │
╰──────────────────────┴────╯           ╰──────────────────────┴────╯
╭──────────────────────┬────╮           ╭──────────────────────┬────╮
│ Reifen wechseln      │ ✓  │           │ Müll rausbringen     │ ✓  │
│ 📅 08.10. überfällig │    │           │ 🔥 dringend          │    │
│ Auto › Wartung       │    │           │ Familie › Haushalt   │    │
╰──────────────────────┴────╯           ╰──────────────────────┴────╯
```

Der Seitenkopf nutzt dieselben Klassen wie `ListPage` (`pageHeader` mit Knopfgruppe).

### Sortiermodus „Dringend sortieren“ (neu)

```
‹ Zurück
Dringend sortieren
╭───┬──────────────────────────┬───╮
│ ▲ │ Reifen wechseln          │ ▼ │   role="spinbutton",
│   │ Auto › Wartung           │   │   aria-label="Reifen wechseln, Auto, Wartung",
╰───┴──────────────────────────┴───╯   aria-valuetext="Position 1 von 2"
╭───┬──────────────────────────┬───╮
│ ▲ │ Müll rausbringen         │ ▼ │
│   │ Familie › Haushalt       │   │
╰───┴──────────────────────────┴───╯
────────────────────────────────────
[ ⟲ Zurücksetzen ][ ✓ Fertig ]         „Zurücksetzen“ nur bei eigener Reihenfolge
```

### Sortiermodus einer Liste (vorher → nachher)

```
Vorher                                  Nachher (eigene Reihenfolge besteht)
‹ Zurück                                ‹ Zurück
Haushalt sortieren                      Haushalt sortieren
╭───┬──────────────────┬───╮            ╭───┬──────────────────┬───╮
│ ▲ │ Reifen wechseln  │ ▼ │            │ ▲ │ Reifen wechseln  │ ▼ │
╰───┴──────────────────┴───╯            ╰───┴──────────────────┴───╯
──────────────────────────────          ──────────────────────────────
[ ✓ Fertig ]                            [ ⟲ Zurücksetzen ][ ✓ Fertig ]
```

Listenzeilen bleiben ohne Herkunft.

### Liste bearbeiten (vorher → nachher)

```
Vorher (eigene Reihenfolge besteht)     Nachher
‹ Zurück                                ‹ Zurück
Liste bearbeiten                        Liste bearbeiten
Name    [Haushalt         ]             Name    [Haushalt         ]
Ordner  [Familie         ▾]             Ordner  [Familie         ▾]
[ ⟲ Reihenfolge zurücksetzen ]
────────────────────────────            ────────────────────────────
[ 💾 Speichern ][ 🗑 Löschen ]          [ 💾 Speichern ][ 🗑 Löschen ]
```

### Einreihen auf „Dringend“

```
dringend automatisch:  🔥A  🔥B  📅C  📅D  📅E      (E heute neu dringend)
eigene:                D  A  C  B
angezeigt:             D  E  A  C  B              E hinter D, seinem Vorgänger
```

### Schichten

```
main.tsx ── createLocalStorageTaskOrderClient()
   └─ App ─ SignedInApp ─┬─ FoldersArea(taskOrderClient) ─ useTaskOrders
                         └─ UrgentArea(taskOrderClient)  ─ useUrgentTaskOrder   tasks/ui
                               └─ urgentTasksInCustomOrder()                     tasks/domain
                                     └─ placeBehindAutomaticPredecessor (generisch)
TaskOrderClient (tasks/api): + readUrgentOrder / writeUrgentOrder / removeUrgentOrder
   localStorage: 'taskOrders' (unverändert), 'urgentTaskOrder' = TaskId[] (neu)
```

## Abstraktionen und Wiederverwendung

- `src/tasks/domain/`
  - `taskOrder.ts`: `placeBehindAutomaticPredecessor` wird generisch und exportiert:
    ```ts
    export function inCustomOrder<Item>(
      automaticOrder: readonly Item[],
      customOrder: CustomTaskOrder,
      idOf: (item: Item) => TaskId,
    ): readonly Item[]
    ```
    `openTasksInCustomOrder` nutzt sie mit `(task) => task.id`, das Verhalten bleibt
    gleich.
  - `organizer.ts`: `urgentTasksInCustomOrder(urgentTasks: readonly UrgentTask[],
    customOrder: CustomTaskOrder | null): readonly UrgentTask[]` (neu). Bei `null`
    liefert sie die Eingabe unverändert.
  - `announcements.ts`: `URGENT_SORT_HEADING = 'Dringend sortieren'` und
    `taskWithOriginLabel(name, folderName, listName)` → „Reifen wechseln, Auto, Wartung“ (reine Strings, die Domäne kennt `TaskOrigin` aus der UI nicht). Beide sind neu.
- `src/tasks/api/`
  - `taskOrderClient.ts`: `readUrgentOrder`, `writeUrgentOrder`, `removeUrgentOrder`.
  - `localStorageTaskOrderClient.ts`: `URGENT_TASK_ORDER_KEY`. Lesen nutzt
    `isCustomTaskOrder`, Schreiben und Entfernen sind wie bisher robust (try/catch).
  - `inMemoryTaskOrderClient.ts`: Startwert `urgentOrder` als optionaler zweiter
    Parameter, dazu `storedUrgentOrder()`.
- `src/tasks/ui/`
  - `TaskSortPage.tsx`: Props `heading`, `rows: readonly TaskSortRow[]` mit
    `TaskSortRow = { task: Task; origin?: TaskOrigin }`, `onMove`, `canReset`, `onReset`,
    `onDone`, `onBack`. Optional wird darunter die Herkunft `aria-hidden` angezeigt.
  - `useUrgentTaskOrder.ts` (neu): `{ customOrder, saveOrder, removeOrder }` nach dem
    Muster von `useTaskOrders.ts`.
  - `urgentAreaPage.ts`: neue Seite `{ kind: 'sort' }` in `UrgentAreaPage` und
    `ShownUrgentAreaPage`. `resolveUrgentAreaPage` reicht sie durch.
  - `UrgentPage.tsx`: Prop `onSort`, ⇅-Knopf (`SortIcon`) ab 2 Zeilen.
  - `UrgentArea.tsx`: Prop `taskOrderClient`, Hook, `shownUrgentTasks`, `case 'sort'`.
  - `FoldersArea.tsx`: `TaskSortPage` mit neuen Props, `resetTaskOrder` wandert in den
    Sortiermodus, `editListHeading` und der Knopf in `editList` entfallen.
  - `NameFormPage.tsx`: Prop `headingRef` entfällt.
- `src/SignedInApp.tsx`: `taskOrderClient` an `UrgentArea`.
- `src/index.css`: Herkunftszeile in `.taskSortRow`. Die Klasse von `TaskRow`
  `taskRowOrigin` (`TaskRow.tsx:266`) wird wiederverwendet, wenn sie im Spinbutton
  passt.

## Logging und Beobachtbarkeit

Keine Änderungen.

## Umsetzung

### Phase 1: Zurücksetzen im Sortiermodus der Listen

Abhängigkeiten: keine

`TaskSortPage` bekommt den Knopf „⟲ Zurücksetzen“ und wird für eine zweite Nutzung
vorbereitet. Auf „Liste bearbeiten“ entfällt der Knopf.

**Aufgaben**:

- [x] `FoldersAreaTaskOrder.test.tsx` zuerst anpassen:
  - Die Tests „offers no reset without a custom order“, „offers the reset accessibly…“,
    „resets the order at once and keeps the draft“ und „shows the automatic order again
    after the reset“ beziehen sich jetzt auf den Sortiermodus:
    - Ohne eigene Reihenfolge fehlt „Zurücksetzen“.
    - Nach dem ersten Schritt erscheint „Zurücksetzen“.
    - Der Klick entfernt die Reihenfolge (`storedOrders()`), die Zeilen stehen
      automatisch, „Reihenfolge zurückgesetzt.“ wird angesagt, `confirm` ertönt, der Knopf
      verschwindet, der Fokus liegt auf „Haushalt sortieren“, und die Seite bleibt offen.
    - Keine axe-Verstöße mit Knopf.
  - Neuer Test: „Liste bearbeiten“ zeigt auch bei eigener Reihenfolge keinen Knopf
    „Reihenfolge zurücksetzen“.
  - Die Tests zum Löschen von Liste und Ordner bleiben unverändert.
- [x] `TaskSortPage.tsx`:
  - `list` wird zu `heading: string`, `tasks` zu `rows: readonly TaskSortRow[]`.
  - Neue Props `canReset` und `onReset`.
  - In der `BottomBar` steht `{canReset && <button>⟲ Zurücksetzen</button>}` (mit
    `ReopenIcon`) vor „Fertig“.
  - Beim Klick wird `onReset()` aufgerufen. Danach setzt die Seite `movedTask` auf `null`
    und fokussiert `heading.current`.
- [x] `FoldersArea.tsx`, `case 'sortList'`:
  - `heading={sortListHeading(shown.list.name)}`
  - `rows` aus `tasksShownInList('open', …)` als `{ task }`
  - `canReset={customOrderOf(shown.list.id) !== null}`
  - `onReset` ruft `removeOrders([list.id])`, `announce(TASK_ORDER_RESET_ANNOUNCEMENT)`
    und `playSound('confirm')` auf.
  - In `case 'editList'` entfällt der Knopf, ebenso `editListHeading` und die alte
    Fokuszeile in `resetTaskOrder`.
- [x] `NameFormPage.tsx`: Prop `headingRef` entfernen.
- [x] `index.css`: `.resetOrderButton` (`index.css:236`) entfernen, er ist danach ungenutzt. Der Knopf in der
  `BottomBar` nutzt deren Standardstil.

**Automatisierte Verifikation**:

- [x] `npx vitest run src/tasks/ui/FoldersAreaTaskOrder.test.tsx` läuft grün.
- [x] `npm run test && npm run test:rules` läuft grün.
- [x] `npm run lint` läuft fehlerfrei, inklusive Architekturgrenzen.
- [x] `npm run build` läuft fehlerfrei.

**Manuelle Verifikation**:

- [ ] iPhone mit VoiceOver: In einer sortierten Liste ⇅ öffnen. „Zurücksetzen“ ist
  vorhanden. Nach dem Doppeltippen wird „Reihenfolge zurückgesetzt“ angesagt, der Fokus
  steht auf „<Liste> sortieren“, und die Zeilen sind automatisch sortiert. „Liste
  bearbeiten“ zeigt keinen Knopf zum Zurücksetzen mehr.

### Phase 2: Seite „Dringend“ sortieren

Abhängigkeiten: Phase 1

Die Dringend-Seite bekommt eine eigene, gerätelokale Reihenfolge mit Sortiermodus und
Zurücksetzen.

**Aufgaben**:

- [x] `taskOrder.test.ts` muss mit dem generischen `inCustomOrder` unverändert grün
  bleiben. Ein Test mit Objekten statt `Task` (eigene `idOf`) kommt dazu.
- [x] `organizer.test.ts` zuerst schreiben, dann `urgentTasksInCustomOrder`:
  - `null` liefert die Eingabe unverändert.
  - Die eigene Reihenfolge gewinnt über Listen hinweg.
  - Eine neu dringende Aufgabe steht hinter ihrem Vorgänger in der Dringend-Liste (Beispiel
    aus dem Zielbild), ohne Vorgänger steht sie vorn.
  - Ids nicht dringender, erledigter oder gelöschter Aufgaben werden ignoriert.
  - Herkunft (`list`, `folder`) bleibt an jeder Zeile erhalten.
- [x] `announcements.ts` + Tests: `URGENT_SORT_HEADING`, `taskWithOriginLabel`.
- [x] `taskOrderClient.ts`, `inMemoryTaskOrderClient.ts`: Urgent-Methoden.
- [x] `localStorageTaskOrderClient.test.ts` zuerst ergänzen, dann den Adapter:
  - liest die gespeicherte Reihenfolge
  - liest `null`, kaputtes JSON und Werte, die kein String-Array sind, als `null`
  - `writeUrgentOrder` lässt `taskOrders` unberührt, und umgekehrt
  - `removeUrgentOrder` entfernt den Schlüssel
  - bleibt ohne Speicher und bei blockiertem Speicher benutzbar
- [x] `useUrgentTaskOrder.ts`:
  ```ts
  export function useUrgentTaskOrder(client: TaskOrderClient) {
    const [customOrder, setCustomOrder] = useState(() => client.readUrgentOrder())
    function saveOrder(order: CustomTaskOrder): void
    function removeOrder(): void
    return { customOrder, saveOrder, removeOrder }
  }
  ```
- [x] `urgentAreaPage.ts` + `urgentAreaPage.test.ts`: Seite `{ kind: 'sort' }` wird
  unverändert aufgelöst.
- [x] `TaskSortPage.tsx`: Zeile mit Herkunft:
  - Ist `origin` gesetzt, wird `label` zu `taskWithOriginLabel(task.name, origin.folderName, origin.listName)`.
  - Unter `taskSortName` steht `<span className="taskRowOrigin" aria-hidden="true">Ordner › Liste</span>`.
- [x] `UrgentPage.tsx`: Prop `onSort`. Der Kopf wird wie in `ListPage` mit ⇅
  (`aria-label="Aufgaben sortieren"`, `SortIcon`) aufgebaut, sichtbar nur bei
  `rows.length >= 2`.
- [x] `UrgentArea.tsx`:
  - Prop `taskOrderClient`, `useUrgentTaskOrder`.
  - `shownUrgentTasks = urgentTasksInCustomOrder(urgentTasks, customOrder)` ersetzt
    `urgentTasks` in `openTask`, `leaveTask` und `UrgentPage`.
  - `onSort` → `slideForward(() => setPage({ kind: 'sort' }))`.
  - `case 'sort'`: `TaskSortPage` mit
    - `heading={URGENT_SORT_HEADING}`
    - `rows` aus `shownUrgentTasks` mit `origin = { folderName, listName }`
    - `onMove`: `moveTaskInOrder(ids of shownUrgentTasks, id, step)`, bei Erfolg
      `saveOrder`
    - `canReset={customOrder !== null}`
    - `onReset`: `removeOrder()`, Ansage, `confirm`
    - `onDone`: `slideBack(…, 'confirm')`
    - `onBack`: `slideBack(…)`
    
    Beide führen zu `{ kind: 'overview', focus: URGENT_HEADING_FOCUS }`.
- [x] `SignedInApp.tsx`: `taskOrderClient` an `UrgentArea` durchreichen.
- [x] `index.css`: Herkunftszeile in der Sortierzeile.
- [x] `UrgentArea.test.tsx`: `UrgentAreaHarness` bekommt einen
  `createInMemoryTaskOrderClient`, `renderUrgentArea` gibt ihn zurück. Neuer
  `describe('UrgentArea sorting the urgent tasks')`:
  - ⇅ fehlt bei einer Zeile und erscheint ab 2.
  - Der Sortiermodus zeigt „Dringend sortieren“ mit Fokus und Spinbuttons namens
    „Müll rausbringen, Familie, Haushalt“ mit „Position n von m“. Die Navigation fehlt,
    und es gibt keine axe-Verstöße.
  - `ArrowUp` verschiebt, der Fokus bleibt, `arrow` ertönt, `storedUrgentOrder()` ist
    aktuell, die Listen-Reihenfolgen bleiben leer.
  - Am Rand ertönt `refuse`, und nichts ändert sich.
  - „Fertig“ zeigt die eigene Reihenfolge, der Fokus liegt auf „Dringend“.
  - Eine vorbelegte Reihenfolge wird direkt angezeigt.
  - Eine Aufgabe, die neu dringend wird (per Client 🔥 gesetzt), wird nach der Regel
    eingereiht.
  - Erledigt man eine Aufgabe in eigener Reihenfolge, landet der Fokus auf der dort
    folgenden Zeile. Abbrechen führt zurück auf ihr ✓.
  - „Zurücksetzen“: Ansage, automatische Reihenfolge, `storedUrgentOrder()` ist `null`,
    der Fokus liegt auf der Überschrift.
  - Wird während des Sortierens eine Aufgabe auf einem anderen Gerät erledigt,
    verschwindet ihre Zeile und die Seite bleibt offen.
- [x] `App.test.tsx`: Den In-Memory-Client gibt es dort bereits. Es ist nur zu prüfen,
  ob Anpassungen nötig sind.
- [x] E2E `e2e/taskOrder.spec.ts`, neuer Test: zwei 🔥-Aufgaben in verschiedenen Listen
  anlegen, auf „Dringend“ ⇅ öffnen, die zweite per `ArrowUp` nach oben schieben,
  „Fertig“ drücken und neu laden. Die Reihenfolge bleibt erhalten, und der Fokus bleibt
  nach dem Schritt auf dem Spinbutton.

**Automatisierte Verifikation**:

- [x] `npx vitest run src/tasks/domain/taskOrder.test.ts src/tasks/domain/organizer.test.ts src/tasks/domain/announcements.test.ts src/tasks/api/localStorageTaskOrderClient.test.ts src/tasks/ui/urgentAreaPage.test.ts src/tasks/ui/UrgentArea.test.tsx` läuft grün.
- [x] `npm run test && npm run test:rules` läuft grün.
- [x] `npm run lint` läuft fehlerfrei, inklusive Architekturgrenzen.
- [x] `npm run build` läuft fehlerfrei.
- [x] `npm run test:e2e`: `e2e/taskOrder.spec.ts` läuft grün. Die bekannten Ausfälle aus
  `docs/notes.txt` (lists.spec.ts „moves a list to another folder“, urgent.spec.ts
  „completes an urgent task…“) sind auch ohne diese Änderung rot.

**Manuelle Verifikation**:

- [ ] iPhone mit VoiceOver: Auf „Dringend“ ⇅ öffnen. Auf der zweiten Zeile liest
  VoiceOver „<Name>, <Ordner>, <Liste>, Position 2 von n, anpassbar“. Ein Wisch nach
  oben verschiebt die Aufgabe, VoiceOver liest „Position 1 von n“, und der Cursor bleibt
  auf ihr. Nach „Fertig“ steht sie oben, und die Badge-Zahl ist unverändert.
- [ ] Nach einem Neuladen bleibt die Reihenfolge erhalten. Auf einem zweiten Gerät ist
  „Dringend“ weiterhin automatisch sortiert.
- [ ] „Zurücksetzen“ im Sortiermodus „Dringend“ stellt die automatische Reihenfolge
  wieder her.

## Notizen zur Umsetzung

- `DeviceStorage` kennt kein `removeItem`. Der Adapter nutzt daher den eigenen Typ
  `TaskOrderStorage = DeviceStorage & Pick<Storage, 'removeItem'>`, die anderen
  localStorage-Adapter bleiben unberührt.
- `inCustomOrder` ist auf `Item extends object` beschränkt, sonst kann TypeScript
  `null`/`undefined` nicht von einem Element unterscheiden.
- Name und Herkunft stehen in der Sortierzeile in einem Wrapper `.taskSortText`
  (Spalte), damit die Herkunft unter dem Namen steht.
- `App.test.tsx` brauchte keine Anpassung.
- `npm run test:e2e`: 28 grün, rot nur die zwei bekannten Ausfälle aus `docs/notes.txt`.

## Verweise

- `docs/agents/plans/2026-12-11-aufgaben-reihenfolge.md` (MUL-019): Sortiermodus,
  Einreihungsregel, Port `TaskOrderClient`, VoiceOver-Spinbutton.
- `docs/agents/plans/2026-10-10-dringend-seite.md` (MUL-007): Dringend-Seite, Herkunft,
  Fokus nach Rückkehr.
- `docs/agents/plans/2026-10-10-stichtag.md` (MUL-006): VoiceOver-Wischgesten auf
  `role="spinbutton"` (WebKit r263823).
