---
date: 2026-12-21T10:21:37.769743+00:00
git_commit: ab20456e50bff1b74117b4fe6b6668142dfb63e5
branch: main
story: MUL-021
topic: "Erledigte Listen und Aufgaben gesammelt wieder öffnen"
tags: [plan, tasks, ListPage, FolderPage, ConfirmationPage, organizerClient]
status: ready
---

# PLAN: MUL-021 — Erledigte Listen und Aufgaben gesammelt wieder öffnen

Unter „erledigt“ einer Liste bzw. eines Ordners öffnet ein Kopf-Button nach einer
Bestätigung alle Einträge auf einmal wieder.

## Akzeptanzkriterien

- Liste mit Filter „erledigt“: Oben rechts, links von ✎, erscheint der Button „Alle
  Aufgaben wieder öffnen“ mit dem `ReopenAllIcon`. Er erscheint nur, wenn mindestens
  eine nicht wiederkehrende erledigte Aufgabe in der Liste steht.
- Ordner mit Filter „erledigt“: Derselbe Button erscheint als „Alle Listen wieder
  öffnen“, aber nur bei mindestens einer erledigten Liste.
- Unter „offen“ erscheint der Button nie. Der Sortier-Button bleibt unverändert.
- Ein Klick führt auf eine Bestätigungsseite (`ConfirmationPage`) mit Bestätigungs-Button
  „Wieder öffnen“ und den Texten aus dem Zielbild. Die Einzahl wird berücksichtigt.
- „Abbrechen“ und „Zurück“ führen zur Erledigt-Ansicht zurück.
- Nach dem Bestätigen ist bei allen betroffenen Aufgaben `completions` leer.
  Wiederkehrende Aufgaben bleiben samt Verlauf unberührt. Danach geht es mit Filter
  „offen“ zurück, der Fokus liegt auf der Überschrift. Dazu kommen der
  Bestätigungs-Sound und die Ansage „N Aufgaben wieder geöffnet.“ bzw. „N Listen
  wieder geöffnet.“
- Die Änderung erscheint auf allen Geräten.

## Wesentliche Entscheidungen und Abwägungen

1. **Wiederkehrende Aufgaben bleiben unberührt:** Gesammelt geöffnet werden nur
   Aufgaben mit `hasCompletions && !isRecurring`.
   - Warum: Wiederkehrende Aufgaben sind immer offen, und die Aufgabenseite bietet für
     sie auch kein „Wieder öffnen“ an (`TaskPage.tsx:116`). Ein Reset würde ihren
     Verlauf löschen.
   - Auswirkung: Stehen unter „erledigt“ nur wiederkehrende Aufgaben, erscheint kein
     Button. In Ordnern stellt sich die Frage nicht: Eine erledigte Liste enthält nie
     eine wiederkehrende Aufgabe (`isListCompleted`).
2. **Nach dem Bestätigen wird „offen“ gezeigt:** Zurück auf Liste bzw. Ordner mit
   Filter „offen“, Fokus auf der Überschrift.
   - Warum: Man sieht sofort, was wieder da ist. Die Erledigt-Ansicht wäre leer.
3. **Fachfunktionen in `tasks/domain/organizer.ts`:** `reopenableTasksOfList`,
   `completedListsOfFolder` und `reopenableTasksOfFolder`.
   - Warum: Was sich öffnen lässt, ist Fachlichkeit und wird test-getrieben gebaut.
   - Auswirkung: Die Oberfläche fragt nur ab und zählt.
4. **Neue Port-Methode `OrganizerClient.reopenTasks(ids)`:** In Firestore als
   `writeBatch`, aufgeteilt in Pakete zu höchstens 500 Schreibvorgängen. In-memory
   reicht ein einziges `publish()`.
   - Warum: Kein Flackern durch viele Einzel-Snapshots. 500 Schreibvorgänge sind die
     Obergrenze je Batch (https://firebase.google.com/docs/firestore/manage-data/transactions#batched-writes).
   - Auswirkung: `reopenTask(id)` bleibt für die Einzel-Aufgabe bestehen.
5. **Zwei neue Seitenarten `confirmReopenList` und `confirmReopenFolder`** in
   `foldersAreaPage.ts`. Sie werden aufgelöst wie die übrigen Seiten, der Fall
   „auf anderem Gerät verschwunden“ eingeschlossen.
6. **Betroffene IDs erst beim Bestätigen ermitteln:** Hat ein anderes Gerät
   inzwischen alles geöffnet, wird nichts geschrieben (kein Aufruf mit leerer Liste),
   die Navigation geht trotzdem nach „offen“. Die Ansage nennt die tatsächliche
   Anzahl, bei 0 gibt es keine Ansage.
7. **Icon `ReopenAllIcon`:** Zwei versetzte Pfeile gegen den Uhrzeigersinn im
   Strichstil von `ReopenIcon` (24×24, `stroke="currentColor"`, `strokeWidth="2"`).
8. **Eigene Reihenfolge unverändert:** Wieder geöffnete Aufgaben ordnen sich über
   `openTasksInCustomOrder`/`inCustomOrder` ein wie neu angelegte. Es kommt keine
   eigene Logik dazu.

## Ausgangslage

```
FoldersArea.tsx (Zustandsautomat der Seiten)
 ├─ 'folder' → FolderPage      Kopf: [✎][+]        Filter: offen | erledigt
 ├─ 'list'   → ListPage        Kopf: [⇅][✎][+]     [⇅] nur bei „offen“ und ≥ 2
 ├─ 'confirmDeletion' / 'confirmListDeletion' → ConfirmationPage
 └─ 'task'   → TaskFlow → reopen() → organizer.reopenTask(id)  (completions = [])
```

- Port: `src/tasks/api/organizerClient.ts:29` `reopenTask(id)`
- Firestore: `src/tasks/api/firestoreOrganizerClient.ts:336` (einzelnes `updateDoc`).
  Vorbild für Batch-Schreiben: `removeFolder` (`:290`).
- In-memory: `src/tasks/api/inMemoryOrganizerClient.ts:120`
- Erledigt-Filter: `tasksShownIn` und `listsShownIn` in `src/tasks/ui/foldersAreaPage.ts:195`

## Zielbild

Liste, Filter „erledigt“ (vorher und nachher):

```
vorher                                 nachher
< Zurück                               < Zurück
Haushalt              [✎][+]           Haushalt           [↶↶][✎][+]
| offen (3) || erledigt (3) |          | offen (3) || erledigt (3) |
 ( Fenster putzen     ✓ 12.12. )        ( Fenster putzen     ✓ 12.12. )
 ( Müll raus        ↻ ✓ 18.12. )        ( Müll raus        ↻ ✓ 18.12. )
 ( Glühbirne kaufen   ✓ 20.12. )        ( Glühbirne kaufen   ✓ 20.12. )
```

Ordner, Filter „erledigt“:

```
vorher                                 nachher
Garten                [✎][+]           Garten             [↶↶][✎][+]
| offen (1) || erledigt (3) |          | offen (1) || erledigt (3) |
```

Bestätigungsseiten:

```
< Zurück                               < Zurück

2 Aufgaben in Haushalt                 3 Listen in Garten
wieder öffnen?                         wieder öffnen?

Sie stehen auf allen Geräten           Ihre Aufgaben stehen auf allen
wieder unter „offen“.                  Geräten wieder unter „offen“.

[ Wieder öffnen ] [ Abbrechen ]        [ Wieder öffnen ] [ Abbrechen ]
```

Ablauf:

```
'list' (erledigt) ──[↶↶]──▶ 'confirmReopenList' ──Wieder öffnen──▶ 'list' (offen, Überschrift)
        ▲                          │                                 + Ansage, Sound „confirm“
        └──── Abbrechen / Zurück ──┘
'folder' (erledigt) ─[↶↶]─▶ 'confirmReopenFolder' ── analog ──▶ 'folder' (offen)
```

## Abstraktionen und Wiederverwendung

- `src/tasks/domain`
  - `organizer.ts`: neu `reopenableTasksOfList`, `completedListsOfFolder`,
    `reopenableTasksOfFolder`
  - `announcements.ts`: neu `reopenTasksHeading(name, count)`,
    `REOPEN_TASKS_EXPLANATION`, `tasksReopenedAnnouncement(count)`,
    `reopenListsHeading(name, count)`, `REOPEN_LISTS_EXPLANATION`,
    `listsReopenedAnnouncement(count)`. Nutzt die vorhandenen `taskCountLabel` und
    `listCountLabel`.
- `src/tasks/api`
  - `organizerClient.ts`: neu `reopenTasks(ids: readonly TaskId[]): void`
  - `inMemoryOrganizerClient.ts`, `firestoreOrganizerClient.ts`: Umsetzung
- `src/tasks/ui`
  - `useOrganizer.ts`: `reopenTasks` durchreichen
  - `ReopenAllIcon.tsx`: neu
  - `ListPage.tsx`, `FolderPage.tsx`: Props `canReopenAll` und `onReopenAll`, Kopf-Button
  - `foldersAreaPage.ts`: Seitenarten `confirmReopenList` und `confirmReopenFolder`
    samt Auflösung
  - `FoldersArea.tsx`: Navigation, Bestätigen, Ansage
- Wiederverwendet: `ConfirmationPage`, `slideForward`/`slideBack(..., 'confirm')`,
  `LIST_HEADING_FOCUS` und `FOLDER_HEADING_FOCUS`, CSS-Klasse `headerButton`

## Logging und Beobachtbarkeit

Keine Änderungen. Schreibfehler laufen wie bisher über `writeInBackground` und `onFailure`.

## Umsetzung

### Phase 1: Liste – alle erledigten Aufgaben wieder öffnen

Abhängigkeiten: keine

**Aufgaben**:
- [x] `organizer.test.ts`: Fehlschlagende Tests für `reopenableTasksOfList`. Sie liefert
  nur Aufgaben der Liste mit `hasCompletions && !isRecurring` und lässt offene und
  wiederkehrende Aufgaben weg.
- [x] `organizer.ts`: `reopenableTasksOfList` umsetzen
  ```ts
  export function reopenableTasksOfList(organizer: Organizer, listId: ListId): readonly Task[] {
    return tasksOfList(organizer, listId).filter((task) => !isOpen(task))
  }
  ```
- [x] `announcements.test.ts` und `announcements.ts`: `reopenTasksHeading`
  („1 Aufgabe in X wieder öffnen?“, „2 Aufgaben in X wieder öffnen?“),
  `REOPEN_TASKS_EXPLANATION` („Sie stehen auf allen Geräten wieder unter „offen“.“) und
  `tasksReopenedAnnouncement` („1 Aufgabe wieder geöffnet.“, „2 Aufgaben wieder geöffnet.“)
- [x] `organizerClient.ts`: `reopenTasks(ids)` im Port ergänzen
- [x] `inMemoryOrganizerClient.ts`: `completions: []` für alle IDs, ein `publish()`
- [x] `firestoreOrganizerClient.ts`: IDs in Pakete zu 500 aufteilen, je Paket ein
  `writeBatch` mit `batch.update(taskDocument(id), { completions: [] })`, Commit über
  `writeInBackground`
- [x] Integrationstest für `reopenTasks` gegen den Firestore-Emulator, nach dem Muster
  der vorhandenen Adaptertests (`vitest.rules.config.ts` bzw. `firestore.rules.test.ts`).
  Er prüft, dass mehrere Aufgaben danach leere `completions` haben.
- [x] `useOrganizer.ts`: `reopenTasks` als `useCallback` durchreichen
- [x] `ReopenAllIcon.tsx` anlegen (zwei versetzte Pfeile gegen den Uhrzeigersinn)
- [x] `ListPage.tsx`: Props `canReopenAll` und `onReopenAll`. Button mit
  `aria-label="Alle Aufgaben wieder öffnen"` und `className="headerButton"` an der
  Stelle des Sortier-Buttons, sichtbar bei `filter === 'completed' && canReopenAll`.
- [x] `foldersAreaPage.ts`: `{ kind: 'confirmReopenList'; id: ListId; folderId: FolderId }`
  samt Shown-Variante und Auflösung über `shownWithList`, Test in `foldersAreaPage.test.ts`
- [x] `FoldersArea.tsx`: `onReopenAll` → `slideForward` auf `confirmReopenList`.
  Abbrechen → `slideBack(() => showList(list, folder.id, 'completed'), sound)`.
  Bestätigen → `slideBack(() => reopenAllTasks(list), 'confirm')`, das ermittelt die IDs,
  ruft bei mindestens einer `organizer.reopenTasks`, zeigt `showList(..., 'open')` und
  sagt bei mindestens einer an.
- [x] `FoldersAreaTasks.test.tsx`: Button nur unter „erledigt“ mit öffenbaren Aufgaben,
  fehlt bei nur wiederkehrenden. Abbrechen führt zurück zu „erledigt“. Bestätigen
  öffnet alle, wiederkehrende behalten ihren Verlauf, Filter „offen“, Fokus auf der
  Überschrift, Ansage.
- [x] `e2e/tasks.spec.ts`: zwei Aufgaben erledigen, gesammelt wieder öffnen, beide
  stehen unter „offen“

**Automatisierte Verifikation**:
- [x] `npm run test && npm run test:rules` grün
- [x] `npm run lint` grün
- [x] `npm run build` erfolgreich
- [x] `npm run test:e2e` — neuer Test in `e2e/tasks.spec.ts` grün (die bekannten roten
  Tests aus `docs/notes.txt` bleiben außen vor)

### Phase 2: Ordner – alle erledigten Listen wieder öffnen

Abhängigkeiten: Phase 1 (`reopenTasks`, `ReopenAllIcon`)

**Aufgaben**:
- [x] `organizer.test.ts` und `organizer.ts`: `completedListsOfFolder` (Listen des Ordners
  mit `isListCompleted`) und `reopenableTasksOfFolder` (alle Aufgaben dieser Listen)
- [x] `listsShownIn('completed', …)` in `foldersAreaPage.ts` auf `completedListsOfFolder`
  zurückführen, wo das ohne Verhaltensänderung geht
- [x] `announcements.test.ts` und `announcements.ts`: `reopenListsHeading`
  („1 Liste in X wieder öffnen?“, „3 Listen in X wieder öffnen?“),
  `REOPEN_LISTS_EXPLANATION` („Ihre Aufgaben stehen auf allen Geräten wieder unter
  „offen“.“) und `listsReopenedAnnouncement` („1 Liste wieder geöffnet.“,
  „3 Listen wieder geöffnet.“)
- [x] `FolderPage.tsx`: Props `canReopenAll` und `onReopenAll`. Button mit
  `aria-label="Alle Listen wieder öffnen"` links von ✎, sichtbar bei
  `filter === 'completed' && canReopenAll`.
- [x] `foldersAreaPage.ts`: `{ kind: 'confirmReopenFolder'; id: FolderId }` samt
  Auflösung über `shownWithFolder`, Test in `foldersAreaPage.test.ts`
- [x] `FoldersArea.tsx`: Navigation wie in Phase 1. Bestätigen ermittelt die Listen und
  Aufgaben, ruft `organizer.reopenTasks` und `showFolder(id, 'open')` und sagt die Zahl
  der Listen an.
- [x] `FoldersAreaListFilter.test.tsx`: Button nur unter „erledigt“ bei erledigten Listen.
  Abbrechen führt zurück. Bestätigen bringt alle Listen nach „offen“, Fokus auf der
  Überschrift, Ansage.
- [x] `e2e/folders.spec.ts`: zwei Listen erledigen, gesammelt wieder öffnen, beide
  stehen unter „offen“

**Automatisierte Verifikation**:
- [x] `npm run test && npm run test:rules` grün
- [x] `npm run lint` grün
- [x] `npm run build` erfolgreich
- [x] `npm run test:e2e` — neuer Test in `e2e/folders.spec.ts` grün

**Manuelle Verifikation**:
- [ ] Auf dem iPhone ist das Icon im Hell- und Dunkelmodus gut erkennbar und
  unterscheidet sich von ✎ und ⇅
- [ ] VoiceOver liest die Button-Beschriftung, die Bestätigungsseite und die Ansage
  nach dem Öffnen korrekt vor

## Notizen zur Umsetzung

- Der Adaptertest liegt in `src/tasks/api/firestoreOrganizerClient.emulator.test.ts`.
  `*.emulator.test.ts` läuft nur in `npm run test:rules` (im Unit-Projekt
  ausgeschlossen). Die Regeltests laufen dort jetzt nacheinander
  (`fileParallelism: false`), weil beide Dateien denselben Emulator leeren.
- Die Ordner-Bestätigung wird mit eigenem Fall aufgelöst, damit die gezeigte Seite
  keine überzählige `id` trägt.

## Verweise

- `src/tasks/ui/TaskFlow.tsx:181` — Wieder-Öffnen einer einzelnen Aufgabe
- `src/tasks/api/firestoreOrganizerClient.ts:290` — Batch-Vorbild `removeFolder`
- `docs/agents/plans/2026-12-11-aufgaben-reihenfolge.md` — Kopf-Button Sortieren
- https://firebase.google.com/docs/firestore/manage-data/transactions#batched-writes
