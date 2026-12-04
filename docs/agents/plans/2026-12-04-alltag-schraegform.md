---
date: 2026-12-04T15:01:48.338984+00:00
git_commit: 103534e1e757418d7bd5db14772876850d5ac388
branch: main
story: MUL-018
topic: "Eigene Schrägform für Alltagsaufgaben"
tags: [plan, chores-ui, css]
status: ready
---

# PLAN: MUL-018 — Eigene Schrägform für Alltagsaufgaben

Die Knöpfe der Alltagsaufgaben sehen heute aus wie Listenknöpfe (Pfeilspitze rechts).
Sie bekommen eine eigene Form, die sich von allem anderen unterscheidet. Links bleibt die
Rundung, rechts läuft eine einzige Schräge von der unteren bis zur oberen Kante.

## Akzeptanzkriterien

- Alltagsaufgaben haben links dieselbe Rundung wie Listen.
- Rechts verbindet eine durchgehende Schräge `/` die untere Kante mit der oberen. Die
  obere Kante reicht bis ganz nach rechts, die untere endet `4rem` früher. Es gibt keinen
  Knick in der Mitte.
- Die Schräge hat bei jeder Knopfhöhe denselben Winkel wie die Listenspitze.
- Rahmen (4px `--accentLine`) und Fläche laufen entlang der Schräge parallel, der
  Rahmen ist dort so dick wie überall sonst.
- Lange Namen laufen nicht in die Schräge.
- Listenknöpfe sehen unverändert aus.
- Der Fokusrahmen, das Beschreibungs-Icon und der versteckte Hinweis „, mit
  Beschreibung“ funktionieren wie bisher.

## Wesentliche Entscheidungen und Abwägungen

1. **Eigene CSS-Klassen `choreButton`, `choreButtonFrame`, `choreButtonFace`,
   `choreButtonTitle`:**
   - Warum: Die Alltagsform soll sich von allem anderen unterscheiden. Der Listenknopf
     bleibt dabei unangetastet.
   - Auswirkung: `ChoreButton.tsx` bekommt die neuen Klassen. `index.css` bekommt einen
     eigenen Block mit den Knopf- und Fokusregeln. Damit ist die Entscheidung aus MUL-017
     überholt, nach der `ChoreButton` die `listButton*`-Klassen mitbenutzt.
2. **Schräge über einen festen waagerechten Versatz von `4rem`:**
   - Warum: Die Listenspitze läuft `2rem` waagerecht über die halbe Höhe. `4rem` über die
     volle Höhe ergibt bei jeder Höhe exakt denselben Winkel, auch bei mehrzeiligen
     Namen. Bei der Mindesthöhe von `4rem` sind das 45°.
   - Auswirkung: Das Rahmen-Polygon ist `0 0, 100% 0, calc(100% - 4rem) 100%, 0 100%`.
     Die Fläche wird um `4px · √2` nach innen versetzt und läuft über `4rem − 8px`
     waagerecht. Bei 45° ist der Rahmen dann überall 4px breit. Bei höheren Knöpfen
     wird er entlang der Schräge leicht dünner, genau wie heute an der Listenspitze.
3. **Rechter Textabstand `4.5rem`:**
   - Warum: Unten reicht die Schräge bis `4rem` (abzüglich Rahmen) nach innen. Der Text
     darf dort nicht abgeschnitten werden.
4. **Der Alltag-Plan bleibt unverändert:**
   - Warum: Er ist abgeschlossen. Die neue Entscheidung steht in diesem Plan.

## Ausgangslage

`src/chores/ui/ChoreButton.tsx:14-35` rendert `button.listButton` mit
`span.listButtonFrame`, darin `span.listButtonFace` und darin `span.listButtonTitle`.
Die Form entsteht allein aus `clip-path` in `src/index.css`:

- `.listButton` / `.listButton:focus-visible` (`src/index.css:305-317`): Knopf-Reset und
  Fokusrahmen.
- `.listButtonFrame` (`src/index.css:319-333`): 4px Rahmen über `padding` und
  `background-color: var(--accentLine)`, links `border-radius: 2rem`, rechts eine
  Spitze.
- `.listButtonFace` (`src/index.css:335-355`): dieselbe Spitze, um `--tipInset` versetzt,
  `padding-right: 2.5rem`.
- `.listButtonTitle .buttonIcon` (`src/index.css:368-378`, `440-443`) und
  `.listButtonTitle` (`src/index.css:489-493`): Icon-Größe, Icon-Abstand, Überlauf.

```
Heute (Liste und Alltag gleich):

 ╭──────────────────────────╲
(  Staubsaugen              >
 ╰──────────────────────────╱
```

## Zielbild

```
Liste (unverändert):

 ╭──────────────────────────╲
(  Wocheneinkauf            >
 ╰──────────────────────────╱

Alltag (neu):

 ╭─────────────────────────────┐   ← obere Kante bis ganz rechts
(  Staubsaugen               ╱
 ╰─────────────────────────╱       ← untere Kante endet 4rem früher
```

Geometrie (Rahmen in Rahmen-Koordinaten, Fläche in Flächen-Koordinaten):

```
Rahmen:  (0,0) ─────────────────────────── (100%, 0)
           │                              ╱
         (0,100%) ──────── (100% − 4rem, 100%)

Fläche:  (0,0) ────────── (100% − 4px·√2, 0)
           │                            ╱
         (0,100%) ── (100% − 4px·√2 − (4rem − 8px), 100%)
```

## Abstraktionen und Wiederverwendung

Wiederverwendet werden `DescriptionIcon`, `.buttonIcon`, `.visuallyHidden` und die
Farbvariablen `--accentLine`, `--surface`, `--ink`. Es entsteht keine neue Komponente.

- `src/chores/ui/ChoreButton.tsx` - Klassennamen `listButton*` → `choreButton*`
  - `ChoreButton` - nur `className`-Werte ändern sich
- `src/index.css` - neuer Block `choreButton*` direkt nach dem `listButton`-Block, und
  `.choreButtonTitle` in den bestehenden Icon- und Überlauf-Selektoren ergänzen

## Umsetzung

Abhängigkeiten: keine

Die Alltagsaufgaben bekommen ihre eigene Schrägform, die Listen bleiben, wie sie sind.

**Aufgaben**:

- [x] `src/chores/ui/ChoreButton.tsx`: `listButton` → `choreButton`, `listButtonFrame` →
  `choreButtonFrame`, `listButtonFace` → `choreButtonFace`, `listButtonTitle` →
  `choreButtonTitle`.
- [x] `src/index.css`: neuer Block nach `.listButtonFace`:

  ```css
  .choreButton {
    display: block;
    width: 100%;
    padding: 0;
    border: none;
    background: none;
    text-align: left;
  }

  .choreButton:focus-visible {
    outline: 4px solid var(--ink);
    outline-offset: 2px;
  }

  .choreButtonFrame {
    display: flex;
    box-sizing: border-box;
    min-height: 4rem;
    padding: 4px;
    background-color: var(--accentLine);
    border-radius: 2rem 0 0 2rem;
    clip-path: polygon(0 0, 100% 0, calc(100% - 4rem) 100%, 0 100%);
  }

  .choreButtonFace {
    --slantInset: calc(4px * 1.414);
    --slantRun: calc(4rem - 8px);
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    padding: 0.5rem 4.5rem 0.5rem 1.5rem;
    background-color: var(--surface);
    color: var(--ink);
    border-radius: calc(2rem - 4px) 0 0 calc(2rem - 4px);
    clip-path: polygon(
      0 0,
      calc(100% - var(--slantInset)) 0,
      calc(100% - var(--slantInset) - var(--slantRun)) 100%,
      0 100%
    );
    overflow-wrap: anywhere;
  }
  ```

- [x] `src/index.css`: `.choreButtonTitle .buttonIcon` in die Selektorliste für die
  Icon-Größe (`src/index.css:368-372`) und in die Liste für den Icon-Abstand
  (`src/index.css:440-441`) aufnehmen. `.choreButtonTitle` in die Liste für den Überlauf
  (`src/index.css:489-490`) aufnehmen.
- [x] Prüfen, dass `grep -rn "listButton" src/chores` nichts mehr findet.

**Automatisierte Verifikation**:

- [x] Die bestehenden Chores-Tests (`ChoresArea.test.tsx`, `ChoresAreaChore.test.tsx`,
  `ChoresAreaMove.test.tsx`) laufen grün. Sie suchen Knöpfe über Rolle und Namen,
  deshalb bleiben Name und „, mit Beschreibung“ abgesichert.
- [x] `npm run test && npm run test:rules` läuft grün.
- [x] `npm run lint` läuft durch.
- [x] `npm run build` läuft durch.

**Manuelle Verifikation**:

- [ ] Im Bereich Alltag zeigen die Aufgabenknöpfe links die Rundung und rechts eine
  einzige Schräge `/`, oben bis ganz rechts, ohne Knick. Hell- und Dunkelmodus prüfen.
- [ ] Der Rahmen ist entlang der Schräge gleichmäßig dick und hat keine Lücke und keine
  Treppe.
- [ ] Ein langer, zweizeiliger Name und ein Name mit Beschreibungs-Icon werden nicht von
  der Schräge abgeschnitten.
- [ ] Die Listenknöpfe in den Ordnern haben weiter ihre Pfeilspitze.
- [ ] Der Fokusrahmen erscheint bei Tastaturfokus auf einem Alltagsknopf.

## Notizen zur Umsetzung

## Verweise

- `docs/agents/plans/2026-12-04-alltag.md` (MUL-017), Entscheidung zur Mitbenutzung der
  `listButton*`-Klassen
- `src/index.css:305-355` - Vorbild `listButton*`
- `src/chores/ui/ChoreButton.tsx`
