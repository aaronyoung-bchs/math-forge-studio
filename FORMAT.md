# The `.mathforge` file format

A `.mathforge` file is one worksheet saved by Math Forge Studio (⋯ → Save File). It is a plain UTF-8 JSON
file, so any text editor can open it. Everything the worksheet needs is inside the file, pictures included,
so it opens anywhere, offline, with nothing else to download.

This page describes **format version 1** (Build 2026-12-18k onward). The license in `LICENSE` covers the
app's code. Worksheets and files you make with the app are yours.

## The promise

- **Every file keeps opening.** A newer version of the app opens every older file and draws it the same way.
- **Nothing is renamed or removed.** New things are added as new optional fields, each with a default for
  files that don't have it.
- **Nothing you can't see is thrown away.** If a file has parts this version of the app doesn't know (it was
  saved by a newer version), they're kept and written back when you save.
- **No student data.** A worksheet file holds the worksheet and its answer key only. Results from grading
  (planned) go in their own export, never in this file.

## Top level

```json
{
  "format": "mathforge",
  "formatVersion": 1,
  "app": "Math Forge Studio Alpha",
  "version": 2,
  "build": "Alpha v2 · Build 2026-12-18k",
  "title": "5.1 Spiral Review",
  "columns": 1,
  "directions": "Show all work.",
  "textSize": "standard",
  "test": { "id": "U5-QUIZ", "version": "A" },
  "problems": [ ... ]
}
```

| Field | Meaning |
|---|---|
| `format` | Always `"mathforge"`. |
| `formatVersion` | The version of this format the file was written in. Missing means **0**: a file from before format versions existed. It is read the same way. |
| `app`, `version`, `build` | Which app and build saved the file. For information only; the app never relies on them. |
| `title` | The worksheet title. |
| `columns` | `1` or `2`: the printed layout. |
| `directions` | Worksheet directions, as HTML (see *Text* below). May be empty. |
| `textSize` | `"standard"` or `"compact"`. |
| `test` | *Optional.* Test details for grading: `id` (short text naming the test) and `version` (one letter, for a worksheet without `forms`). |
| `problems` | The questions and section headings, in order. With `forms`, this is **Form A**. |
| `forms` | *Optional.* Forms B–H of the same test (see *Forms* below). |
| `openForm` | *Optional.* The letter of the form that was on screen when the file was saved. |
| `targetList` | *Optional.* The worksheet's learning targets: `course` and `targets`, a list of `{ unit, code, name, standards }`. It says once which standards each target teaches. See TARGET-LISTS.md for the CSV template teachers import. |

## Forms

A worksheet can have up to 8 forms, A–H (the most a bubble sheet tells apart). Form A is `problems`. Each entry in `forms` is one more form:

| Field | Meaning |
|---|---|
| `letter` | `"B"` to `"H"`, each used once. |
| `linked` | `true`: a shuffled version that follows Form A. `false`: a form of its own, with its own `problems`. |
| `shuffleQuestions`, `shuffleSections`, `shuffleChoices` | `true` or `false`: which shuffles the form uses. |
| `order` | *Linked forms.* The ids of Form A's questions and sections in this form's order. |
| `choiceOrders` | *Linked forms.* For each shuffled question id, the new choice order: position `k` holds the Form A choice number (from 0) shown there. For matching, this is the right-hand column. |
| `problems` | *Forms of their own.* The form's questions, written like `problems` above. |

**Question mapping.** A question on any form keeps the `id` of the Form A question it came from, through shuffles and edits. A question with an id that isn't in Form A was added on that form alone.

**Linked forms** store only their shuffle. To read one, take Form A's questions in `order` (a Form A question missing from `order` was added later; it belongs in its section, at any spot), drop ids Form A no longer has, and reorder each question's choices by `choiceOrders`, moving the answer key with them. Questions stay in their own section; the sections move only when `shuffleSections` is true, and questions before the first section stay first. A multiple-choice last choice like "All of the above" stays last. A choice order whose length no longer matches the question is made again.

## Questions (`problems`)

Each entry is one question or one section heading. Settings left out take their starting value.

| Field | Meaning |
|---|---|
| `id` | Text id, unique within the file. |
| `qType` | `"open"`, `"mc"` (multiple choice), `"matching"`, `"graphing"`, `"multipart"`, `"proof"` or `"section"`. |
| `questionHTML` | The question's text. For a section, its heading. |
| `answerHTML` | The answer key text, shown only on the answer key. |
| `workspaceSize` | Blank space for student work: `"compact"`, `"medium"` or `"large"`. |
| `figures` | The question's figures (see *Figures*). |
| `figPlace` | `"below"` or `"beside"` (one figure to the right of the text). |
| `images` | Pictures: `{ "id", "src", "size" }`. `src` is always a `data:image/png`, `jpeg`, `gif` or `webp` base64 address, never a link. `size` is `"s"`, `"m"` or `"l"`. |
| `mcChoices`, `mcLayout`, `mcCorrect`, `mcSelectAll`, `mcCorrectList` | Multiple choice: the choices (HTML), their layout (`"auto"`, `"2x2"`, `"1col"`, `"4row"`), the correct choice (0 = A), whether it's "select all that apply", and the correct choices when it is. |
| `matchPairs`, `matchStyle` | Matching: rows of `{ "left", "right", "answerLetter", "leftFigures", "rightFigures" }`, and `"blank"` (letter blanks) or `"lines"` (draw lines). |
| `multiParts`, `mpSpace` | Multi-part: parts of `{ "prompt", "answer", "figures" }`, and the space under each part (`"compact"`, `"medium"`, `"large"`). |
| `proofGiven`, `proofProve`, `proofRows` | Two-column proof: the given, the statement to prove, and rows of `{ "statement", "reason", "hideStatement", "hideReason" }`. |
| `graphKind`, `graphDiagram` | Graphing workspace: which grid, and its settings (a figure's settings, below). |
| `directionsHTML` | Sections only: the section's directions. |
| `points` | *Optional.* Points the question is worth, 0–1000. Missing means 1. |
| `grading` | *Optional.* `"auto"` (read from the bubble sheet) or `"hand"` (graded by the teacher). Missing means `"auto"` for multiple choice, matching and open response with a `gridIn`, and `"hand"` for everything else. |
| `gridIn` | *Optional, open response only (format 2).* A grid-in answer read from the bubble sheet: `answer` (the correct value as text: `"12"`, `"-0.25"`, `"2/3"`), and optionally `also` (up to 8 more accepted values) and `tolerance` (a number above 0). Any equal form is right (1/2 = .5 = 2/4). When the exact decimal doesn't fit in the 5 boxes (2/3, 1/32), a decimal that fills every box, cut off or rounded, is also right (.6666 or .6667 for 2/3), as on the SAT; shorter decimals (.66) are not. Students grid up to 5 characters, plus a minus sign in its own first box (so 6 for a negative answer, as on the digital SAT). |
| `targets` | *Optional (format 4).* Learning target codes, as typed: `["5.2", "5.2a"]`. A code ending in a letter also counts toward the code without it (`5.2a` toward `5.2`). On a worksheet with forms, tags are kept on Form A's questions; other forms find them through the question mapping. |
| `standards` | *Optional (format 4).* Standard codes for this question, only when they differ from its targets'. Missing means the question's standards are its targets' standards from `targetList`. |
| `mcChoiceNotes` | *Optional, multiple choice (format 5).* Why a student would pick each choice, as plain text (up to 200 characters), lined up with `mcChoices`: `["", "picked the x-intercept", ""]`. `""` means no note. Only notes on wrong choices are used. When choices shuffle, each note moves with its choice. Teacher-only: never shown on a student copy. |
| `rubric` | *Optional, questions graded by hand (format 6).* `{ "criteria": [ ... ] }`, up to 20 criteria, each worth one point, earned or not: `id`; `part` (multi-part questions: the part's index, `0` = (a); `null` = the whole question); `text` (what earns the point, up to 200 characters; `""` means the correct answer); `tag` (`"C"` conceptual, `"P"` procedural, `"M"` communication, or `""`); `target` (one of the question's learning targets, or `""`); and optionally `earns` and `misses` (up to 8 example answers each that earn / don't earn the point). The value to look for is read from the key, never stored. While a question is graded by hand, a rubric makes it worth one point per criterion, in place of `points`. Teacher-only. |
| `gridInWrong` | *Optional, grid-in (format 5).* Expected wrong answers and why: up to 8 of `{ "answer": "-3", "note": "didn't flip the sign" }`. A student's answer matches by value, the same way the key is checked (`-3` = `-3.0` = `-6/2`). Teacher-only. |

A section heading saves only `id`, `qType`, `questionHTML` and `directionsHTML`.

## Figures

```json
{ "id": "fig-mxt54f3fq8ico", "open": false, "diagram": { "shapeType": "quadrilateral", "quadPreset": "rectangle", "qTop": "19 in." } }
```

`open` says whether the figure's settings were open when saved. `diagram.shapeType` is one of `triangle`,
`quadrilateral`, `circle`, `ngon`, `irregular`, `segaddition`, `transversal`, `angleaddition`, `linesrays`,
`simcong`, `numberline`, `coordplane`, `table`, `matrix`, `boxplot`, `dotplot`, `histogram`, `stemleaf`,
`distcurve`, `venn` and `tree`.

To keep files small, `diagram` holds **only the settings that differ from their starting values**. The
starting values are fixed for good (the app's format check fails if one changes), so a short `diagram`
always draws the same figure. The full list of settings and their starting values is
`getDefaultDiagramState` in `src/core/math-builders-and-defaults.js`.

## Text

Question text, answers, choices and directions are HTML, so the math formatting survives: stacked fractions
are `<span class="math-frac">` with `math-frac-num` and `math-frac-den` parts, exponents are `<sup>`, roots,
logarithms and absolute values are similar spans. When a file opens, anything that could run code is removed
(scripts, frames, event attributes, `javascript:` links), along with pasted fonts and spacing. Bold, italics,
color and math are kept.

## Versions

| formatVersion | First build | What changed |
|---|---|---|
| 0 | Alpha v2 | Files before format versions existed. The oldest ones keep one figure per question in `hasDiagram`, `diagram` and `diagramOpen`; the app turns that into a one-figure `figures` list when the file opens. |
| 1 | 2026-12-18k | Adds `format` and `formatVersion`, the optional `test`, `points` and `grading`, and keeping parts the app doesn't know. Nothing was removed or renamed, so format 0 files read as before. |
| 2 | 2026-12-19b | Adds the optional `gridIn` on open-response questions, which makes them read from the bubble sheet. Nothing was removed or renamed, so format 0 and 1 files read as before; a format 1 build keeps `gridIn` as a part it doesn't know. |
| 3 | 2026-12-19e | Adds the optional `forms` and `openForm`. Nothing was removed or renamed. An older build opens Form A and keeps `forms` as a part it doesn't know. |
| 4 | 2026-12-19f | Adds the optional `targets` and `standards` on questions and `targetList` on the worksheet. Nothing was removed or renamed; older builds keep them as parts they don't know. |
| 5 | 2026-12-19o | Adds the optional `mcChoiceNotes` and `gridInWrong` on questions (answer details). Nothing was removed or renamed; older builds keep them as parts they don't know. |
| 6 | 2026-12-21a | Adds the optional `rubric` on questions (rubric criteria). Nothing was removed or renamed; older builds keep it as a part they don't know (and use `points`). |
