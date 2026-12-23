# Math Forge Studio Changelog

Every published build, newest first. Your build number is at the bottom of the ⋯ menu in the app, and it's attached to every Feedback report, so each report can be matched to an entry here.

Each entry says what changed for teachers first, then what was fixed or tested behind the scenes. The line under each heading lists internal references (the project's roadmap step, code-review item, and code change), which you can ignore.

**Try the app:** https://aaronyoung-bchs.github.io/math-forge-studio/ · **Report a problem or idea:** click 💬 Feedback in the app.

---

## Build 2026-12-22a
*Smithy: matching items labeled a, b, c · commit (pending)*

**Matching items are now labeled a, b, c instead of 1, 2, 3**, in both matching styles and on the answer key. The bubble sheet has always called them 7a, 7b, 7c, so the test and the bubble sheet now agree. The choices are still A, B, C.
- Saved worksheets pick up the new labels when you open them. If you typed your own (a), (b), (c) into the items, you can delete them.
- Bubble sheets didn't change, so ones you've already printed still work.

---

## Build 2026-12-21e
*Assay: hand grading on changed forms · commit 461ec5a*

**Hand grading now matches questions across forms by question only, never by position.**
- A hand-graded question that's only on a changed form (added or rewritten there, and not matched to Form A) gets its own column, such as **Form C Q1**. That includes its own rubric page and its own row in Analysis. Before, it borrowed the Form A column in the same position, which could put its points under the wrong question.
- A Form A question deleted from a changed form shows **—** for that form's students and doesn't count toward their total.
- Each rubric page lists only the students whose form has that question.
- A question that's only on one form is left out of **Compare** with another file.
- No change to the file formats. Files with no changed forms grade exactly as before.

---

## Build 2026-12-21d
*Smithy + Assay: parallel-form link (Step 11.6) · commit ec71ae0*

**On a form you change** ("Forms I'll change", or an unlinked form), each question now shows which Form A question it stands for.
- A copied question already knew this, even after you change its numbers. The card now shows it: **= A #4**.
- A question you added or rewrote on that form shows **Not on Form A**. Use its menu to point it at the Form A question it stands for. Assay then lines its results up with that question, and its learning targets come from Form A's question.
- If another question on the form already stands for that Form A question, you're asked first, and that one becomes "Not on Form A". Undo puts both back.

**⊞ Compare forms** (in the forms bar): every Form A question beside its number, key and points on each form.
- Shaded: a question missing from a form, a point total that differs from Form A's, or a different question type.
- Questions that aren't on Form A are listed below the table.

**Assay: forms you changed are lined up more carefully in Analysis.**
- Multiple-choice answers are matched to Form A's choices by their text. A shuffled copy now pools "chose C" correctly.
- When a form has its own choices or its own grid-in key (new numbers), its students count in **Correct**. They are left out of **Answers chosen** and the wrong-answer notes, and a note says how many. Before, those answers were pooled by letter, which mixed different choices.
- No change to either file format.

---

## Build 2026-12-21c
*Smithy: Step 11.6, rubric criteria (part 3) · commit 268c956*

**Points by learning target** at the bottom of **✅ Check Answer Key** (Print / PDF menu).
- Every point on the worksheet is counted toward its learning targets, split by C / P / M.
- A rubric criterion counts toward its own target if it has one, otherwise toward its question's targets. Bubble-sheet questions and untagged criteria count under **Not tagged**.
- A target with no points is highlighted. Other targets in the same unit of your target list show as 0, so a gap is easy to see.
- Points with no target are listed on their own row.

**📋 Print Rubric Sheet** (Print / PDF menu, or in the Rubrics dialog): the criteria for every question you grade by hand.
- For each question: its text and points, then each criterion with its tag, target, the key's look-for value, any earn / don't-earn examples, and a ✓ box.
- A line at the top states your grading principles. Change it at the bottom of the Rubrics dialog; this browser keeps it, and **Reset** brings back the default.
- It prints the form you're on, so a form with its own numbers shows its own look-for values. For teachers only.
- No change to the file format.

---

## Build 2026-12-21b
*Assay: Step 11.6, rubric criteria (part 2) · commit 7f595ed*

**Grade with the rubric in Assay.** A hand-graded question that has rubric criteria (made in the builder: ⋯ → 📋 Rubrics) is graded with checkboxes instead of a typed score.
- **Hand grading → Q*n* rubric** shows one question for the whole class, in scan order. The criteria sit above the list with their tag, the key's look-for value, and any earn / don't-earn examples.
- **Keyboard:** click a student's row, press **1–9** to check the criteria they earned, then **Enter** to mark them graded and go to the next student. **↑ ↓** move without grading, and **Delete** sets a row back to not graded. Enter with nothing checked records 0 points.
- Points for the question are the number of checked criteria. The points grid shows them, and a rubric question's cell opens its rubric page.
- The one-sheet view (Check sheets) shows the same checkboxes.
- **Analysis → Rubric criteria:** the percent of graded students who earned each criterion, and the class split by tag (conceptual, procedural, communication). Each student has only a few points of each kind, so read the split for the class, not one student.
- The results CSV stays points only.
- The `.assay` file now saves which criteria each student earned (results file format 2). An older version of Assay won't open a format 2 file; this one opens format 1 files as before.

---

## Build 2026-12-21a
*Smithy: Step 11.6, rubric criteria (part 1) · commit 7969088*

**⋯ → 📋 Rubrics:** criteria for the questions you grade by hand (open response without a grid-in, multi-part, proof, graphing).
- **Each criterion is worth one point, earned or not,** and each one is scored on its own. A question with a rubric is worth one point per criterion. If something seems to need half credit, make it two criteria.
- **Start from the key** makes one criterion per part of a multi-part question (or one for the whole question). Blank wording means "Correct answer", and **Look for** shows the key's value beside it, read from the key itself, so a form with its own numbers shows its own.
- Tag each criterion **C** (conceptual), **P** (procedural) or **M** (communication), and pick one of the question's learning targets.
- Optional **Examples**: answers that earn the point, and answers that don't (your settled calls).
- Cards show a **📋** points count; in Key view, a question with no rubric yet shows **📋 Rubric** to add one, and the rubric shows under the question (on screen only for now).
- On a worksheet with forms, the rubric is written for Form A and every linked form keeps it. Deleting a part deletes its criteria.
- Grading by criteria in Assay came in Build 2026-12-21b.
- File format 6: one optional field on questions (`rubric`). Older files open as before.

---

## Build 2026-12-19o
*Smithy: Step 11.2d, answer details · commit 66a72c4*

**⋯ → 📝 Answer Details** (optional): write why a student would choose each wrong answer.
- **Multiple choice:** a short note on each wrong choice. **Grid-in:** expected wrong answers, each with its reason (`3/2`: flipped the fraction). A wrong answer the key would mark right, or that can't be gridded, is flagged.
- Questions with notes show a small **📝** count on their card; click it to edit.
- On a worksheet with forms, notes are written for Form A. **Every linked form keeps each note with its choice**, however the choices are shuffled. Removing a choice removes its note.
- **Print / PDF → Wrong-answer notes on the key** (off at first): shows the notes under each question in Key view and on Print Answer Key. Never on a student copy.
- **Print / PDF → 📝 Print Wrong-Answer Key:** one sheet listing each question, its key, and every wrong answer with its reason, with a blank line where there's no note yet. For a PLC, beside an item report.
- **Assay** quotes your note: "many chose B: 'picked the x-intercept'". It also flags a wrong choice that a quarter of the class marked on select-all questions, and a grid-in wrong answer a quarter of the class wrote, matched to your expected wrong answers by value. Wrong grid-ins with a note get a * (hover to read it).
- File format 5: two optional fields on questions (`mcChoiceNotes`, `gridInWrong`). Older files open as before.

---

## Build 2026-12-19n
*Assay: Step 11.4c, share and compare · commit d476141*

**Share and compare**, at the top of the Analysis view:
- **⬇ Share summary** saves a `.assay-summary` file with **no student IDs or scores**. It holds percents and counts per question, per learning target and standard, and per period.
  - Any count of 1 to 4 is written "fewer than 5".
  - A period with fewer than 5 students shows no numbers.
  - A quiz needs at least 5 graded sheets before you can make a summary.
  - Type a name for the summary (for example, "Young, A2") so your colleague knows whose it is.
- **Compare with…** opens a colleague's summary, or another of your own .assay files, beside your results (all periods or the one you pick).
  - An .assay file is summarized and set aside. Your own results stay as they are.
  - **Same quiz:** question by question, with each side's percent correct, the difference, and each side's most common wrong answer, plus targets and standards.
  - **Different quiz** (a unit test, say): compared by learning target and standard.
  - Your own side shows your full numbers; only the colleague's side hides counts under 5.

---

## Build 2026-12-19m
*Assay: Step 11.4b, analysis · commit d07adba*

**New Analysis view** in Assay, for all periods or the one you pick:
- **Scores:** students, mean, median, standard deviation, low and high. A **histogram** of percent scores and a **boxplot** for each period (up to 3), drawn with the app's own figures.
- **Questions,** numbered as on Form A. Every form is lined up with Form A, even with shuffled questions and choices, so "B" means the same answer on every form. For each question:
  - **percent correct**
  - **how many chose each answer:** the key is green; a wrong answer chosen by a quarter of the class or more is red
  - **the most common wrong grid-in answers**
  - **blanks**
  - **discrimination:** did the top 27% get it right more often than the bottom 27%? Shown with 10 or more students.
  - **notes:** "reteach" under 50%, "many chose B", and "top scorers did no better: check the question and key"
  - hand-graded questions show the average points.
- **Learning targets and standards** (from the tags on Form A): percent of points earned on each, for everyone and for each period.
- **Periods:** students, mean, median, low and high for each.
- **Students by target:** each student's score and their percent on each target.

---

## Build 2026-12-19l
*Assay: Step 11.4a, results in a .assay file · commit fc3f3d3*

**Class periods.** Before adding a scan, you type its class period. To add absent students later, use the same period: their sheets join that period, and the page shows "Adds on to Period 3 (27 sheets so far)." The same student ID twice in one period is flagged. The same ID in two different periods isn't.

**Save your results.** 💾 **Save .assay file** keeps everything in one file per quiz:
- the quiz, so the file opens on its own
- every batch and each sheet's reading
- your fixes and your hand-graded points
- a small picture of each scan, for checking later

Use **Open a .assay file** to pick up where you left off, add another batch, or fix something. The file downloads to this computer and is never uploaded. The page warns you before you leave with unsaved changes.

**Fixed the key after grading?** Open the corrected .mathforge file. If the questions are the same, every sheet is graded again and nothing is lost.

**Three views under "Check and grade":**
- **Check sheets:** the same as before.
- **Hand grading:** one row per sheet, in scan order, so you can work down your stack of tests. Type the points and press Enter to move to the next student. A shuffled form shows that student's own question number.
- **Results:** student ID, period, form, score, percent and status, sortable, with **⬇ Export CSV** (Student ID, Period, Form, Score, Points possible, Percent) for entering grades by hand.

---

## Build 2026-12-19k
*Bug fix (Aaron's report) · commit d0a6422*

**Math pieces can be deleted.** Fractions (including z-score and dy/dx), roots, |x|, limits, sums, integrals, evaluation bars, piecewise, systems, and segment/ray/line/arc notation could only be removed with undo.
- **Backspace** right after a piece, or **Delete** right before it, now removes the whole piece. Ctrl+Z brings it back.
- **Backspace at the start of a box inside a piece** moves to the box before it. From the first box, it moves to just before the piece.
- **Backspace in a piece whose boxes are all empty** removes the piece.
- Selecting text that includes pieces and pressing Backspace removes all of it.

---

## Build 2026-12-19j
*Combinations and permutations (Aaron's request) · commit 222a88b*

- **New ₙCᵣ and ₙPᵣ notation**, with small n and r boxes you fill in (Tab moves between them).
- Buttons on Algebra (Structures) and Statistics (Probability).
- **Type it:** 5C2, 10P3, nCr or nPr, then a space. Or use /ncr or /npr.
- In a figure's label box it becomes plain text, such as ₅C₂.
- On Statistics, t curve and Regression output are now small stacked buttons, so the tab still fits on one row.

---

## Build 2026-12-19i
*Ribbon redesign (Aaron's feedback) · commit f468fb7*

**An Office-style ribbon.** The tools under the toolbar are now tabs with labeled groups, and every figure has a big picture button.
- **New Graphs and data tab** for every course: coordinate plane, number line, transformation, data table, and the data displays (dotplot, histogram, boxplot, stem and leaf, scatterplot).
- **Algebra:** Symbols, Fractions and powers, Structures (now with Matrix), and Trig (Unit circle).
- **Geometry:** Symbols, Notation, and Figures (Shapes, Lines and angles, Similar and congruent).
- **Calculus:** Symbols, Limits and derivatives, Integrals and series, Vectors, and Graphs (sign chart, slope field, polar, parametric).
- **Statistics:** Symbols, Inference (H₀, Hₐ, z-score, plus new buttons for the hypothesis test and confidence interval templates), Distributions (normal curve, t curve, regression output), Probability (Venn, tree), and a Data displays menu repeating the Graphs and data tab's displays.
- The most-used symbols show as buttons; **▾** opens the full list.
- **▴ hides the ribbon** (remembered). While it's hidden, clicking a tab shows the ribbon until you click elsewhere.
- The ribbon remembers your last tab and no longer jumps to Geometry after you insert a figure.
- Each figure button's tip shows its / shortcut (for example, /dotplot).

---

## Build 2026-12-19h
*Toolbar redesign (Aaron's feedback) · commit 2a25179*

**A simpler toolbar.** The bar now reads: **+ Problem · Forms · Student | Key**, then **Present · Print / PDF**, then **Page · ⋯**.
- **Build | Grade tabs** under the app name switch between the worksheet builder and Grade Scans (Assay). Grade Scans has left the Print / PDF menu.
- **Student | Key** replaces the Answer Key checkbox.
- **Page ▾** holds the column count (1 or 2) and text size (Standard or Compact), which used to be two toggles on the bar.
- **💬 Feedback** moved into the ⋯ menu.
- The "/ quick insert, Tab" tip moved from the header to ⋯ → Shortcuts Cheat Sheet.
- The bubble sheet dialog now points to the Grade tab for after the quiz.

---

## Build 2026-12-19g
*Roadmap Step 11.3 · commit e45d0af*

**Grade Scans: the first piece of Assay.** Print / PDF → **Grade Scans (Assay)** opens a new page, `assay.html`, that reads scanned bubble sheets and grades them. Everything happens in your browser: scans are never uploaded.
- **Pick the quiz:** the worksheet open in the builder, or its .mathforge file. With forms, each sheet's code says which form it is, so a mixed stack grades correctly.
- **Add scans:** a PDF from the copier (scan in grayscale or color) or photos, one file per class. Give each its class period.
- **Check:** each sheet shows its score and anything that needs a look: two bubbles in one row, a light or half-erased mark, a gap inside a grid-in answer, an unclear Student ID, or two sheets with the same ID. Click a sheet to see the scan with what was read circled, and type over any answer to fix it.
- A sheet printed before the quiz was changed, or from another quiz, is caught rather than graded.
- Results aren't saved yet: closing the tab clears them. Saving to a .assay file comes next.
- Tested with made-up scans so far; real copier scans come next.

---

## Build 2026-12-19f
*Roadmap Step 11.2c · commit 2f52708*

**Tag questions with learning targets and standards.** ⋯ → **Tag Questions** opens one table with a row per question. Type a target code (5.2, or 5.2a for one skill in a lesson), and the question's KAS standards fill in from your target list. Type over them for a question that doesn't fit its target.
- **Target lists** are CSV files: Unit, Target, Name, Standards. Import a course's list once; it stays in your browser and is saved with each worksheet that uses it. The app ships no lists.
- **Template** downloads a blank list, and **Copy AI prompt** copies a prompt that turns your own targets and standards into a list with any AI chat (check every row; never paste student information). See TARGET-LISTS.md.
- A tagged question shows its targets beside its number on screen. Tags don't print on the student copy.
- On a worksheet with forms, tags are set on Form A and every form finds them through the question mapping.
- File format 4: `targets` and `standards` on questions, `targetList` on the worksheet.

---

## Build 2026-12-19e
*Roadmap Step 11.2b · commit b896fb1*

**Multiple forms (A–H) in one worksheet.** A new **Forms** button opens a side panel. Pick how many forms in all (up to 8) and what kind:
- **Shuffled versions** 🔗 follow Form A. You edit only Form A, and every linked form updates while keeping its own shuffle. A question added on Form A lands at a random spot in its section on each linked form; a deleted one is removed. A linked form shows "This form follows Form A: edit there" and can't be edited itself.
- **Forms I'll change** are copies you edit on their own, for new numbers.
- Shuffle options: question order (within each section), section order, and answer choices (multiple choice and matching). The answer key moves with the choices, and choices like "All of the above" stay last.

**Form tabs** sit at the bottom of the toolbar. Each form other than A has **Shuffle questions**, **Shuffle choices**, **Section order too**, **Unlink** (linked forms: becomes a copy you can change; asks first) and **Delete form**.
- The form on screen is what prints, presents and goes on the bubble sheet, and its letter prints beside the title. The bubble sheet takes its version letter from the tab.
- **Print / PDF → Print All Forms** prints every form's student copy, answer key or bubble sheet in one go.
- Every copied question remembers which Form A question it came from, for item analysis later.
- Files: Form A stays in `problems`; the other forms are in a new `forms` part (format 3). Older builds open Form A and keep the forms.

---

## Build 2026-12-19d
*Feedback (bubble sheet) · commit 3ce5314*

**Bubble sheet: a minus-sign box for grid-ins, and a 4-digit Student ID.**
- **Grid-ins:** the minus sign now has its own box on the left. A positive answer gets 5 characters and a negative one 6, as on the digital SAT. So -2/3 as a decimal is **-.6666** or **-.6667**.
- **Student ID:** students bubble the **last 4 digits** of their school ID, the same 4 other school programs use.

---

## Build 2026-12-19c
*Feedback (grading rule) · commit 1233ec1*

**Grid-in decimals now follow the SAT rule.** When a decimal answer is too long for the 5 boxes, like 2/3, the student must fill every box, cut off or rounded: **.6666** or **.6667** (or **-.666** / **-.667** if it's negative). Shorter decimals such as .66 or .67 are marked wrong, as on the SAT. Gridding the fraction (2/3) is always right.
- The bubble sheet's instructions say so, and the grid-in setup on each question shows the decimals that would count.

---

## Build 2026-12-19b
*Roadmap Step 11.2 · commit ec8c653*

**New: grid-in number answers, and an Answer Key Check.**
- **Grid-in:** on an Open Response question, set **Bubble sheet** to **Grid-in number answer** and type the answer (like 12, -0.25 or 2/3).
  - You can add other values that are also right, and a ± tolerance.
  - On the bubble sheet, students write up to 5 characters and fill a bubble under each (minus sign, fraction bar, decimal point, 0–9).
- **How grid-ins are graded** (printed on the sheet for students):
  - Any equal form counts: 1/2, .5 and 2/4 are all right.
  - For an answer that doesn't end, like 2/3, a decimal with 2 or more places counts (.66 or .67).
  - Mixed numbers can't be gridded.
- **Answer Key Check** (in Print / PDF, and linked from the bubble sheet dialog) lists every answer the bubble sheet grades, with its key. It flags anything that looks wrong: a blank key choice, a missing matching letter, a grid-in that can't be read. It also warns if every multiple-choice key is A. Click a row to jump to that question.
- Worksheet files now save as format 2. Older builds still open them.

---

## Build 2026-12-19a
*Roadmap Step 11.1 · commit 0a9348c*

**New: Print / PDF → Print Bubble Sheet.** It prints one answer sheet for the worksheet, so multiple-choice and matching answers can later be read from scans (the reader comes in a later build).
- Name the test and pick its version (A–H). Both are saved with the worksheet.
- The dialog shows which questions go on the sheet and which you grade yourself, with a preview of the sheet.
- The sheet has a student ID grid (6 digits), one bubble row per multiple-choice question (square boxes for "select all that apply"), and one row per matching item (4a, 4b, ...).
- Teacher-graded questions are left off and listed on the sheet so students answer them on the test.
- Corner marks and a printed sheet code let the reader line up the scan and tell version A from version B. The sheet never shows answers.
- It prints as one Letter page at full size. Up to 96 rows fit.

---

## Build 2026-12-18m
*Feedback (present mode on a big TV) · commit d315ab1*

**Present mode: zoom for the back of the room, and faint lines between questions.**
- **Zoom:** press **+** or **−**, or click **A+** / **A−** on the bar (100% to 300%). **0** goes back to 100%. Your choice is remembered on this device.
  - Zooming in narrows the page so text rewraps bigger, the way a zoomed web page does.
  - If a slide no longer fits, it scrolls. **↓** and **↑** scroll first, then move to the next or previous slide. **→**, Space and PageDown still go straight to the next slide.
- **Faint lines** now separate the questions when a slide shows more than one.
- **Fix:** an exponent right after parentheses around a fraction, like (½)ᵗ, no longer drops to the next line.

---

## Build 2026-12-18l
*Roadmap Step 10.5 · commit 19453b2*

**Behind the scenes: the code is now split into a shared engine and apps.** Nothing changes on screen.
- `src/core/` holds what every future app will share: math typing, the question and figure model, the `.mathforge` format, every figure, the figure editor and dragging. `src/anvil/` is the worksheet app, and `src/present/` is present mode.
- Each app has its own parts list in `src/builds/`, and `tools/build.py` builds them all.
- The editing code for figures (settings, points, curves, table cells, plots) moved into the shared engine, so a later app can open the same figure editor.

---

## Build 2026-12-18k
*Roadmap Step 10.4 · commit 26133c3*

**The `.mathforge` file is now a documented format that won't break.** Nothing changes on screen.
- Files now say what they are: `format` and `formatVersion` (version 1). Older files count as version 0 and open exactly as before.
- **Nothing is lost.** Parts of a file this version doesn't know (from a newer version of the app) are kept and written back when you save, at every level: the worksheet, questions, sections, figures and figure settings.
- **Opening a newer file** shows a note that some parts may not show, but are kept.
- **Grading details (for the planned Assay):** optional test details (`test`: an id and an A/B version letter), plus `points` and `grading` (machine or hand) on each question. There's no way to set them in the app yet. Wrong values are dropped when a file opens.
- **FORMAT.md** describes the format for anyone who wants to read or write these files.

---

## Build 2026-12-18j
*Tester feedback 2026-12-18 (present mode layouts) · commit b93f9ba*

**Present mode slide layouts.** Press **L**, or click **Layout** in the bottom bar, to change how a slide's questions are arranged. Your choice is remembered on this device, separately for 2 and 3 per slide.
- **3 per slide:** 2 + 1 wide (the default: two on top, the third across the bottom), 1 wide + 2, 1 tall + 2 (the first down the left side, two stacked on the right), or in a row.
- **2 per slide:** side by side or stacked.
- **4 per slide:** stays a 2 × 2 grid.

---

## Build 2026-12-18i
*Tester feedback 2026-12-18 (5.1 spiral review) · commit 02cec17*

- **Tall parentheses around fractions.** In 44000(½)ᵗ, the ( ) now grow to the fraction's height and never split from it across a line. This changes only how it looks: saved files keep ordinary ( ). It updates when you leave the box.
- **(1/2) typed whole** and followed by a space now stacks inside its parentheses. (and/or) is left alone.
- **Point names in the figure settings.** Quadrilaterals, circles, segment addition, angle addition, parallel lines and side-by-side similar figures now have a "Point names" row. A name you cleared can be typed back; clear a box to hide that name.
- **Present mode: 1–4 questions per slide.** Press 1, 2, 3 or 4, or click "Per slide" in the bottom bar. 2 sit side by side, 3 in a row, 4 in a 2 × 2 grid. Groups never run past a section heading. A shows every answer on the slide. The choice is remembered on this device.

---

## Build 2026-12-18h
*Roadmap Step 9.1 · commit 5db9355*

**New: Present mode.** The **Present** button (next to Print / PDF) shows the worksheet full screen, one question at a time, drawn the way it prints and sized to fill the screen. Tall questions get a wider layout so their text stays as large as possible.
- **→**, Space, Enter or Page Down: next. **←**, Backspace or Page Up: back. Home / End: first / last. Presentation clickers work too.
- **A** shows or hides the answer. Every new slide starts with the answer hidden, even when the Answer Key switch is on.
- **Esc** always leaves, and so does leaving full screen.
- Worksheet directions get the first slide (with the title), and each section heading gets its own slide.
- A faint bar at the bottom has the same controls for clicking. Nothing typed while presenting reaches the worksheet.

---

## Build 2026-12-18g
*Aaron's report, 2026-12-18 (photo of yv/4 not stacking) · commit 0c736e4*

**Fixed: fractions with two or more letters now stack.** `yv/4`, `YZ/14`, `AB/BC` and `xy/2` followed by a space become stacked fractions. Before, any side with two letters in a row was treated as a word and left alone. Words and unit rates still stay as typed: `and/or`, `his/her`, `w/o`, `km/hr`, `mi/hr`.

---

## Build 2026-12-18f
*Aaron's request, 2026-12-18 · commit 2e130f2*

**Rotation for more figures.** Every figure in the Lines & Angles menu (segment addition, parallel lines and transversal, angle addition, intersecting lines and rays) and every Similarity & Congruence figure (bowtie, nested, shared side, side by side) can now be turned. Use the ↻ knob on the figure, or the Rotate box in its settings. Labels stay upright, the knob never prints, and drag handles still work at any angle.

**Simpler Rotate row.** The settings panel's Rotate slider is gone, since the knob on the figure does that job. The row keeps the degree box, +90° and Reset.

**Cleaner turned labels.** When turning a figure would put an upright label on a line, or on another label, it moves the shortest distance to a clear spot. This applies to the polygons too.

---

## Build 2026-12-18e
*Tester feedback, 2026-12-18 (6.1 homework, figure ideas) · commit d34caea*

**New: rotate a shape by dragging.** While a triangle, quadrilateral, regular or irregular polygon has its settings open, a round ↻ knob sits in the figure's top-right corner. Drag it around the figure to turn it, in 5° steps. Labels stay upright, and the Rotate box in the panel follows. The knob never prints. Undo puts the old angle back.

**New: click a label to rename it.** Click any vertex name, side length or angle label on a figure and a small box opens right on it. Type the new name, then press Enter or click away; Esc cancels. It changes the same setting as the matching box in the figure settings, and shortcuts such as `deg` → ° work in it. Undo puts the old name back. Labels the app works out itself (axis numbers, tree outcomes) show a note pointing to the settings instead.
- The bowtie, nested and shared-side similar-triangle figures now have **Vertex names** boxes in their settings. Their letters were fixed at A–E before.
- Quadrilateral, circle, segment-addition, angle-addition and parallel-line names, which had no settings box, can be renamed by clicking them.

---

## Build 2026-12-18d
*Tester feedback, 2026-12-18 (6.1 homework, triangle shortcut) · commit 9e00f56*

**Fixed: the named-triangle shortcut (`tri ABC`) now works the way you type.** Before, it only converted when a plain capital-letter name was followed by a space.
- Names with primes: `tri A'B'C'` → △A′B′C′ (also `angle B'` → ∠B′).
- A period, comma, colon or closing bracket after the name converts it too, so `(tri DEF).` → (△DEF).
- In a fraction or exponent box, pressing **Tab** after `tri XYZ` converts it on the way out, so `tri XYZ` Tab `tri PQR` gives △XYZ over △PQR. A space there no longer leaves a stray space inside the fraction.

**New.** `~` then a space → ∼ (similar to), so `tri PQR ~ tri XYZ` → △PQR ∼ △XYZ. `~=` still gives ≅.

---

## Build 2026-12-18c
*Aaron's suggestion, 2026-12-18 (figure editing) · commit 7b8884c*

**New.**
- **Figure settings open in a side panel.** Click **Edit Figure** (or double-click a figure) and its settings open in a panel on the right, instead of stretching the worksheet open. The figure stays in its place, outlined in blue, and changes as you edit. The worksheet slides left to make room, and the panel starts under the toolbars so Print and Feedback stay reachable. On a narrow screen the panel is a sheet across the bottom half, and the figure scrolls up above it.
- The panel's title says which figure it is ("Question 3, part (b)" or "Question 5, choice B"). Close it with **Done** or **Esc**. Opening another figure switches the panel to that one.
- **Tab** in the panel saves the box and moves to the next one. Before, saving a box redrew the settings and the cursor was lost.
- A figure placed beside the text now stays beside it while you edit.

---

## Build 2026-12-18b
*Aaron's suggestions, 2026-12-18 (fitting more on a page) · commit 7da6fbb*

**New.**
- **Compact text.** The new **Aa / Aa Compact** switch at the top shrinks the type to about 11 pt, uses normal line spacing instead of nearly double, and tightens the gaps between questions, on screen and on paper. Student writing space keeps its size. Saved with the worksheet; Undo works.
- **Choices print as plain lettered text,** without boxes, so each choice is only as tall as its text.
- **Auto choice layout** (the default for new questions): short answers share one row, medium ones use a 2×2 grid, and long sentences go one per line. Saved worksheets keep the layout they had; pick **Auto** in a question's Layout menu to switch it. **1 Row** is also a new layout choice.
- **Figure beside the text.** A question with one figure gets a **⇥ Figure beside** button that moves the figure to the right of the question text. While you edit the figure it moves back below, then returns when you click Done. In 2 columns it stays below.

**Fixed.**
- A question's number no longer prints alone at the bottom of a column with the rest of the question in the next column.
- Printing no longer adds a blank last page when the last question ends near the bottom.

Your 5.1 homework with Compact, Auto choices and the Q1 and Q6 tables beside the text prints 5 pages in 1 column (was 6) and 3 in 2 columns (was 4). Questions are still never split across pages.

---

## Build 2026-12-18a
*Tester feedback, 2026-12-17 (directions and sections) · commit 189b6a8*

**New.**
- **Directions box** under Name / Date / Period, for instructions that cover the whole worksheet. Shortcuts work in it. It prints only when you fill it in.
- **Section headers.** **+ Add Section** (at the bottom of the worksheet) adds a heading with its own directions, such as "Part B: Exponential Models. Round to the nearest hundredth." To put one above a question, type `/section` in that question. Sections aren't numbered, so questions keep counting across them (Part A has 1–5, Part B starts at 6). Move a section with its arrows. Deleting one leaves the questions in place.
- **In 2 columns,** a section runs across the full page width, and the questions under it fill the two columns again. A heading is never left alone at the bottom of a page.

Sections hold text and math only. A figure, picture or question format chosen while you're in a section goes into the question below it.

---

## Build 2026-12-17a
*Tester feedback, 2026-12-17 (5.1 homework) · commit ab9b24f*

**Fixed.**
- **2-column worksheets print in 2 columns.** Before, a 2-column worksheet printed as one column. Questions now run down the left column, then the right. A long question can continue into the next column, but a choice, a matching row, a part or a figure is never split. Multiple-choice choices stack inside a half-page column so they aren't squeezed.
- **Fractional exponents** like 3^(1/2) print small and raised, as ¹⁄₂ at exponent size. Before, the fraction sat full-size on the line and read like "3 and a half." An empty fraction in an exponent shows a faint box so you can click or Tab into it.
- **Pasted text keeps the worksheet's font.** Text pasted from Gemini, Google Docs or a website used to keep that app's font and line spacing, so some words printed in a different font. Bold, italics and color are kept. Worksheets saved before this are cleaned up when they open.

**New.**
- **Matching answer keys:** Tab or Enter jumps to the next answer box, and Shift+Tab goes back, in both matching styles.
- **Shortcuts:** `cdot` → ·, `approx` → ≈, `Delta` → Δ, `delta` → δ. ("times" stays a word, since word problems use it.)
- **Symbol keyboard:** ·, ×, ≈, Δ and δ buttons. Use × for scientific notation.

---

## Build 2026-12-16zf
*Roadmap Step 8.5 · commit cf26940*

**Break-it test.** Every feature from the first eight phases was tested with empty, huge and nonsense input, extreme numbers, damaged files, and long random runs of clicks and undo. These are the problems it found, all fixed:
- **One broken figure no longer blanks the whole worksheet.** If a figure can't be drawn, it shows a short note with a **Reset figure** button, and the rest of the worksheet works.
- **Data table and matrix:** typing 7 or more Rows or Columns used to blank the worksheet, even after a reload. It now stops at 6.
- **Data table:** a long header like "Hours Studied" used to spill into the next cell. Columns now widen to fit their text.
- **Stem-and-leaf:** a typo like 1000000000 in the data used to freeze the tab. It now shows a note asking you to check the data or use a bigger leaf unit.
- **Unit circle:** a huge angle in a saved file used to freeze the tab.
- **Shared files are safer.** A worksheet file can no longer run hidden code in your browser when you open it. Formatting is kept.
- **Typing shortcuts:** sqrt((x+1)/2) and other square roots, absolute values and logs with brackets inside now convert as a whole, not at the first ")".
- **Multi-part questions** past part (z) are labeled (aa), (ab)… instead of odd symbols.
- Files with odd or damaged values load and are repaired instead of showing a blank page.

---

## Build 2026-12-16ze
*Roadmap Step 8.4 · commit 7a4bb5c*

**Transformation images (A′B′C′).**
- The coordinate plane has a new **Transformation image** section. Pick a **translation** (how far x and y move), **reflection** (over the x-axis, y-axis, y = x, y = −x, or x = or y = a number), **rotation** (any angle, counterclockwise or clockwise, about any center) or **dilation** (any scale factor, fractions and negatives too, about any center).
- The lettered points get images labeled **A′, B′, C′**, drawn **dashed with open dots**, so they read apart from the solid, shaded original in black and white. Turn on Connect Points for a polygon.
- The mirror line, the center, or a slide arrow can be shown. A point that lands on itself (on the mirror line, at the center) moves its label so A and A′ don't overlap.
- **Image on the answer key only:** students see the original and the line or center and draw the image themselves.
- The settings list the image's coordinates, like A′(1, 1), B′(1, 4), C′(4, 2), ready to copy into the answer.
- New **Transformation (A′B′C′)** in Geometry → Graphing, and /transform. It starts as a triangle reflected over y = x.

**Fixed (Phase 8 stress test).** On a Rays from a Point figure, a label in a narrow angle could run into a ray's letter. It now stays inside the dots on the rays and gets slightly smaller if it needs to.

---

## Build 2026-12-16zd
*Roadmap Step 8.3 · commit ab8db5b*

**Exterior angles.**
- Triangles, quadrilaterals and irregular polygons have an **Exterior angles** list in their settings. For each vertex, pick which side to extend past it (for C: "extend AC" or "extend BC") and type a label like (3x + 5)°. The extension, its arc and the label are drawn for you.
- **All, going around** puts an exterior angle at every vertex, each side extended the same way, for the exterior-angle-sum picture. **None** clears them.
- Regular polygons have a simpler choice: no exterior angles, one, or one at every vertex, with one label.

**Rotation.**
- Every triangle, quadrilateral, regular polygon and irregular polygon has a **Rotate** slider (5° steps), a box for any whole degree, and a **+90°** button. Rotation is counterclockwise.
- **Labels stay upright** at any angle, and a label that would land on a side moves out until it clears.
- Drag handles still work on a rotated figure, and the figure's box grows so nothing is cut off. A figure turned on its corner is taller than the others in its row.

---

## Build 2026-12-16zc
*Roadmap Step 8.2 · commit 6327837*

**More circle figures.**
- Three new Circle modes: **Inscribed Quadrilateral**, **Chord & Perpendicular Bisector**, and **Two Tangents from a Point**. They're in Geometry → Shapes under Circle, in the Circle Mode list, and /inscribedquad, /chord, /tangents.
- **Inscribed quadrilateral:** drag the four corners around the circle. Each corner can carry an angle label, like (2x + 4)°, placed inside its angle. The center is hidden unless you turn it on.
- **Chord and bisector:** drag either end of the chord. The line through the center always meets the chord at its midpoint with a right-angle box. It has labels for half the chord, the distance from the center, and a dashed radius. It starts as a 3-4-5 setup.
- **Two tangents:** drag the outside point P closer, farther, up or down. Tangent lengths get labels and matching tick marks; radii with right-angle boxes and a dashed OP are optional.

**Intersecting lines and rays from a point.**
- New figure in Geometry → Lines & Angles: **Intersecting Lines (X)** for vertical angles and linear pairs, and **Rays from a Point** (2 to 8 rays) for angles around a point. Also /xlines and /rays.
- Drag the ends to turn the lines or rays; they snap to 5°. The settings list every angle by name with its size, like ∠AEB (55°), and each can carry a label. A 90° angle gets a right-angle box.
- Labels move out from the vertex until they fit between the rays.

**Known limits:** a label in a very narrow angle (under about 15°) still crowds the rays; a chord that is a diameter hides M and the center-to-chord label.

---

## Build 2026-12-16zb
*Roadmap Step 8.1 · commit b6b085c*

**Unit circle.**
- The Circle figure has a new **Unit Circle** mode. It has axes, the circle, a terminal ray, an angle arc, a dashed reference triangle with a right-angle box, and labels for the angle and the point (x, y).
- **Drag the point** around the circle. It snaps to 0°, 30°, 45°, 60°, 90° and the other special angles, so drags land exactly. Turn snapping off for whole degrees.
- Or **type the angle**: degrees (150, −45, 405) or radians with π (2π/3, 7π/4). Negative angles draw the arc clockwise; past 360° the arc spirals so the extra turn shows.
- The angle label reads in **degrees or radians** (150° or 5π/6). The point label shows **exact values** for special angles, like (−√3/2, 1/2), and 3 decimals otherwise. You can type over either one.
- Each label can be **shown, blanked for students** (a write-on line, or ( ___ , ___ ) for the point; red on the key), or hidden.
- Optional reference angle label (like 30°), and ±1 on the axes.
- New **Unit circle** button on the Calculus tab, and /unitcircle. It starts at 150°.

---

## Build 2026-12-16za
*Roadmap Step 7.5 · commit 6d9977d*

**Parametric curves.**
- Type a parametric curve in any equation box on the coordinate plane: **x = 2cos(t), y = 2sin(t)**, or x(t) = t²; y(t) = t − 1, or just **(2cos t, 2sin t)**.
- The Domain box becomes the **t range**, like 0 ≤ t ≤ 2π or [−2, 2]. Blank means 0 to 2π.
- **Direction arrows** show which way t moves: choose none, 1, 2 (the default) or 3. They're spaced evenly along the part of the curve you can see, and set slightly off even spacing so they don't land on the axes.
- Dashed and labels work as they do for other equations.
- New **Parametric** button on the Calculus tab, and /parametric. It starts with a circle of radius 2 drawn counterclockwise.

**Stress test fix (end of Phase 7):** on a polar graph, a point's letter could print on top of the r numbers. Letters now sit outward from the pole.

**Also:** a function with a one-term argument and no parentheses now reads everywhere: **sin x**, 2cos 2x, ln x, sqrt 2, 2 + 2sin θ. Before, these showed "Can't read this equation yet." Anything longer, like sin x^2, still asks for parentheses rather than guessing.

---

## Build 2026-12-16z
*Roadmap Step 7.4 · commit 579e448*

**Polar graphs.**
- The coordinate plane has a new **Grid** choice: Rectangular (x, y) or **Polar (r, θ)**.
- The polar grid has concentric circles (choose the outer r and the spacing) and spokes labeled in radians, **every π/6 or every π/4** (one or the other, so the grid stays clean).
- Curves: type **r = 3cos(2θ)**, r = 2 + 2sin θ, r = θ/4 and so on. Type θ or "theta". A θ range like 0 ≤ θ ≤ π draws part of a curve or more turns (a spiral to 4π); blank means 0 to 2π.
- **θ = π/3** draws the line through the pole at that angle.
- Points: type them as (r, θ), one per line, like A(2, π/3). A negative r plots on the opposite side, as it should.
- New **Polar graph** button on the Calculus tab, and /polar. It starts with r = 3cos(2θ).

---

## Build 2026-12-16y
*Roadmap Step 7.3 · commit 1ff70da*

**Slope fields.**
- The coordinate plane has a new **Slope field** section. Type dy/dx as any expression in x and y, like x − y, x/y, 2xy or y(1 − y). "dy/dx =" in front is fine.
- A short segment is drawn at each grid point, or at every half step if you choose that.
- **Undefined slopes** (dividing by zero, like x/y where y = 0) draw a vertical segment.
- Where the slope doesn't exist at all (like √y below the axis), nothing is drawn.
- **Solution curve:** type a starting point like (0, 1) and the app draws the solution through it, in both directions, to the edges of the window.
- Tick **curve on the answer key only** and students see just the starting dot to sketch from. The key shows the curve in red.
- New **Slope field** button on the Calculus tab, and /slopefield. It starts with dy/dx = x − y on a −3 to 3 grid.

**Fixed:** a graph's saved drawing is now redrawn when you switch between the student copy and the answer key. Before, a key-only curve could show up on the student copy.

---

## Build 2026-12-16x
*Roadmap Step 7.2 · commit 40df35f*

**Riemann sums and trapezoids.**
- When an equation is shaded **to the x-axis**, a new **as** menu can draw **left rectangles**, **right rectangles**, **midpoint rectangles** or **trapezoids** in place of the smooth gray area.
- **n =** sets the number of subintervals, from 1 to 50.
- The shapes cover the same from/to interval as the shading.
- Where the curve is below the x-axis, a rectangle hangs down from the axis.
- Each rectangle has a dot where it meets the curve: at the left end, the right end or the midpoint of its subinterval.
- Shapes are light gray with dark outlines, so they survive a black-and-white copier.
- The app doesn't print the sum. Students work it out.

---

## Build 2026-12-16w
*Roadmap Step 7.1 · commit f2d4da3*

**Sign charts.** This is the first step of Phase 7 (calculus and precalculus figures).
- The Number Line has a new **Sign Chart** mode. Its parts:
  - a left label like f′(x) or f″(x)
  - tick marks at the critical values you type (−2, √3, π/2 …), with 0, und or nothing above each one
  - a + or − over each interval
- **You type every sign.** Nothing is worked out from a function, so you can make a chart that's wrong on purpose for an error-analysis question.
- Any interval can be a **blank**: an empty box on the student copy, and the sign in red on the answer key.
- Optional **inc / dec** or **CU / CD** words go under the signs. A blank interval hides its word too.
- Critical values are evenly spaced, like a hand-drawn chart (not to scale). Up to 6 critical values; a crowded chart gets wider instead of overlapping.
- A long label, like (x + 2)(x − 1)(x − 4)² for a polynomial inequality, moves above the line.
- **+ Critical value** adds one at the end. **×** removes one, and the interval to its right merges into the one on its left. Both can be undone.
- New **Sign chart** button on the Calculus tab, and /sign.

---

## Build 2026-12-16v
*Roadmap Step 6.7 · commit b2565c7*

**Residuals and regression output.** This is the last step of Phase 6.
- The scatterplot data box has a **Residuals to line 1** checkbox. It draws a segment from each data dot straight up or down to Equation 1, the line you typed. The app doesn't fit a line; it uses yours.
- If line 1 isn't a y = ... equation, the editor says so and draws no segments.
- Data Tables have a new **Style: Regression output** look, like computer output on the AP exam: fixed-width text, a rule under the header, numbers lined up on the right, no cell borders, and an S / R-Sq / R-Sq(adj) line underneath.
- **Regression output preset** fills in Predictor, Coef, SE Coef, T, P with example numbers to type over. /regout adds a table already set up this way.
- **You type every number.** The app never runs the regression, so you can write output with a mistake in it for "what's wrong with this output?" questions.
- Any value cell can be a blank, and so can S, R-Sq and R-Sq(adj). Students get a write-on line, and the key shows the value in red.

**End of Phase 6 stress test:** all seven statistics features are now in the stress-test worksheet. One fix came out of it: regression output beside a scatterplot no longer shrinks extra, since its S / R-Sq line is spaced more tightly.

---

## Build 2026-12-16u
*Roadmap Step 6.6 · commit 5bbc60e*

**Scatterplots from pasted data.**
- The coordinate plane has a new **Scatterplot data** box. Paste two columns straight from Google Sheets or Excel, or type one x, y pair per line with commas or spaces.
- A header row like "Hours Studied, Test Score" is skipped. So are lines that aren't pairs, and the editor says how many it skipped.
- Numbers like 1,200 from a spreadsheet are read correctly.
- The points are drawn as small black dots (or large ones). They're separate from the lettered, draggable points, so 20 data points don't add 20 rows of settings.
- **Fit window to data** sets both axes to friendly steps around the points, and uses the header row as the axis titles if you haven't typed any. Undo puts your old window back.
- The editor warns when some points fall outside the window.
- New **Scatter** button on the Statistics tab, and /scatter, add a coordinate plane ready for data.

**Also:** a graph whose window doesn't include the origin (like y from 50 to 100) now labels 0 on the other axis. It used to skip it.

---

## Build 2026-12-16t
*Roadmap Step 6.5 · commit 1e05440*

**New figure: Venn Diagram (2 sets).**
- On the Statistics toolbar tab (**Venn**), in the figure list, and available as /venn.
- Name both sets and the sample space (for example Soccer, Band, Students), and type a count or probability in each of the four regions.
- Tick **Blank** on any region to leave it empty on the student copy. It shows in red on the answer key.
- **Shade** any of 12 regions: A, B, A ∩ B, A ∪ B, A only, B only, A′, B′, neither, exactly one, or not both.
- The editor adds up the four regions for you, and warns you when probabilities don't add to 1.

**New figure: Probability Tree.**
- On the Statistics toolbar tab (**Tree**), in the figure list, and available as /tree.
- 2 or 3 stages, each with 2 or 3 branches. Name every branch and give its probability as a decimal, a percent, or a fraction like 1/4.
- Tick **Blank** to leave a probability as a line to write on. It shows in red on the answer key.
- The outcomes are listed at the ends. Each outcome's probability can show on the answer key only, on both copies, or not at all. Products are exact when you use fractions (3/5 × 1/4 × 1/3 = 1/20).
- The editor warns when branches from the same point don't add to 1.
- The tree grows downward, and its text shrinks as it grows, so the biggest tree (18 outcomes) still fits on a page.

---

## Build 2026-12-16s
*Roadmap Step 6.4 · commit 51b1578*

**New figure: Normal / t Curve.**
- On the Statistics toolbar tab (**Normal / t**), in the figure list, and available as /normal and /tcurve.
- **Normal:** set the mean and SD. The axis is labeled at the mean and each SD, as values, z-scores, or both.
- **t:** set the degrees of freedom. There's an optional dashed standard normal to compare with.
- **Shading:** left of, right of, between, or two tails. Cutoff values are labeled in bold on the axis.
- **68-95-99.7 marks:** dashed lines at each SD, with the percent in each region.
- **The area stays off the worksheet** unless you tick **Show area on the worksheet**, so the figure doesn't give the answer away. The editor always shows it to you, to 4 decimal places, for your key.
- If a cutoff is more than 5 SD from the mean, the editor asks whether it's a z-score and tells you the value to type.

**Also:**
- Adding a statistics figure from the Statistics tab no longer jumps the toolbar back to Geometry.
- The confirmation message now names the figure ("Inserted a boxplot") instead of an internal name.

---

## Build 2026-12-16r
*Roadmap Step 6.3 · commit 695e786*

**New figure: Stem-and-Leaf Plot.**
- On the Statistics toolbar tab (**Stem & Leaf**), in the figure list, and available as /stemleaf. Paste data from a spreadsheet or type it.
- **Back to back:** tick the box to add a second data set on the left. Each side can have a name, such as two class periods.
- **Leaf unit:** choose 1s (74 → 7 | 4), 0.1s (7.4 → 7 | 4), 10s, 100s or 0.01s. Digits past the leaf are cut off, the usual textbook rule, and the editor tells you how many values that affected.
- **Key:** written for you from your data (for example "Key: 5 | 8 = 58"). Type your own to replace it.
- Leaves print in a fixed-width font, so every column lines up on paper. Empty stems in the middle stay in the plot, and negative data gets a −0 stem.

---

## Build 2026-12-16q
*Roadmap Step 6.2 · commit 89a50df*

**New figures: Dotplot and Histogram.**
- Both are on the Statistics toolbar tab, in the figure list, and available as /dotplot and /histogram. Paste data from a spreadsheet or type it.
- **Dotplot:** repeated values stack, and the dots shrink when a stack gets tall. The axis fits the data, or set it yourself. The editor warns when values fall outside a typed axis.
- **Histogram:** choose the bin width and bin start (blank means automatic) and a **Frequency** or **Relative frequency** y-axis. Bins are **left-inclusive**, like the TI-84: a value on an edge goes in the bin to its right, so with bins of 10 a 60 counts in 60–70. The editor lists every bin and its count.
- Bars are light gray with dark outlines, so they copy well in black and white.
- **Fixed:** when the smallest or largest value sat exactly on a tick, the automatic axis added one extra tick past it. Boxplots from Build 16p were affected; their default data ending at 40 had an axis running to 45.

---

## Build 2026-12-16p
*Roadmap Step 6.1 · commit 0814222*

**New figure: Boxplot.** This starts Phase 6, statistics figures.
- Add one from the **Statistics** toolbar tab (the new **Boxplot** button), from the figure list, or by typing /boxplot.
- Each boxplot comes from **raw data** (paste a column from a spreadsheet, or type numbers with commas or spaces) or a typed **5-number summary**. Words like a "Score" header are skipped, and the editor says how many.
- Put up to **3 boxplots on one axis**, each with an optional name, to compare groups.
- Quartiles use the **TI-84 method** (the median is left out of both halves), so they match students' calculators. The editor shows n, the five numbers, the outliers and the fences, so you can check them.
- **Outliers** past 1.5 × IQR show as dots, and the whisker stops at the last value that isn't an outlier. You can turn this off. A typed summary can't show outliers, and the editor says so.
- The axis fits the data, or set Min, Max and Step yourself. An optional axis title goes underneath.
- Switching a boxplot from raw data to a summary fills in the five numbers for you.
- The "Drag blue handles" hint no longer shows on tables, matrices and boxplots, which have no handles.

---

## Build 2026-12-16o
*Roadmap Step 5.5 · commit 5235957*

**Coordinate plane: shaded area under and between curves.** This finishes Phase 5.
- Each equation has a new **Shade** setting: *none*, *to the x-axis*, or *between this and* another equation. Set **from** and **to** with numbers or expressions like pi/2.
- When shading between two curves, leave from and to blank to shade between where the curves cross. For y = x and y = x², that's 0 to 1.
- Shading is always light gray, whatever the curve colors, so it survives a black-and-white copier. The grid shows through it.
- Gaps in a curve, like 1/x at 0, split the shading instead of drawing a wall. Removing the other equation turns its shading off.
- The stress test now covers all of Phase 5 (Q3 and Q8). It ran clean at 11 pages per copy.

---

## Build 2026-12-16n
*Roadmap Step 5.4 · commit 9a63f24*

**Coordinate plane: vectors as arrows.**
- Each point on a coordinate plane has a new **Draw as** setting: *a point*, *a vector from the origin*, or *a vector from* any other point. That makes head-to-tail sums like u + v: draw v from u's tip, then draw u + v from the origin with **Dashed** checked.
- Type vec(u) in a vector's label to get u⃗. Longer names like vec(AB) get an arrow over the whole name.
- Arrowheads stay the same size whatever the window, from −5..5 to −20..20 or a 0..100 y window.
- A vector's label goes beside its arrow, on whichever side is farther from the other arrows, the axes and the axis numbers.
- Drag the tip of a vector to move it. Removing a point that a vector started from makes that vector start at the origin.

---

## Build 2026-12-16m
*Roadmap Step 5.3 · commit c4880be*

**Coordinate plane: π labels on the x-axis, and a midline.**
- A coordinate plane's new **x labels** setting: *Numbers*, *π/2, π, 3π/2…* or *π/4, π/2, 3π/4…*. Labels are simplified (2π/4 shows as π/2) and use a real minus sign. Choosing π labels sets the window to −2π to 2π, and x Min and Max are then typed as multiples of π (−2 means −2π). The y window stays separate. When π/4 ticks are too close to label (like −2π to 2π), every other tick is labeled.
- **Midline y =** draws a dashed horizontal line, such as the midline of a sine graph. It takes numbers or simple expressions like 1/2.
- Dragged points snap to the π ticks in π mode. Switching back to Numbers rounds the window out to whole numbers.
- Side-by-side graphing questions have the x labels setting too.

---

## Build 2026-12-16l
*Roadmap Step 5.2 · commit ad0746f*

**Coordinate plane: open and closed points, dashed equations, domain limits.**
- **Domain:** each equation has a new Domain box. Type `1 <= x < 4`, `x >= 0`, `-2 < x <= 1`, or interval notation like `[1, 4)` or `(-∞, 3]` (bounds like `pi/2` work too), and the graph is drawn only there. Its ends get dots automatically: closed for `<=` or `[ ]`, open for `<` or `( )`. Leave the box blank for all x. Two equations with domains make a piecewise function.
- **Dashed:** a Dashed checkbox for any equation, for asymptotes like x = 2 or boundary lines.
- **Open points:** each plotted point has a ● / ○ button. An open point is a hole: white inside, so it covers the line under it.
- **Fix:** dashed lines that the app traces cell by cell (vertical lines like x = 2, and circles or ellipses from strict inequalities like x² + y² < 9) printed solid, because the dash pattern restarted on every tiny piece. The pieces are now joined, so they print dashed.

---

## Build 2026-12-16k
*Roadmap Step 5.1 · commit 1a7eb30*

**Coordinate plane: separate x and y windows, and axis titles.**
- A coordinate plane's settings have a new **Separate y window** checkbox. Turn it on to give y its own Min, Max and Step (for example x from 0 to 8 and y from 0 to 1000 by 100 for an exponential). It starts as a copy of the x window. Side-by-side graphing questions have the same boxes in their header.
- **Axis titles:** optional x-axis and y-axis titles, like "Time (years)" and "Population". The x title prints centered under the graph; the y title prints sideways along the left.
- Steps can be decimals (0.5, 0.1). Long y numbers like 1000 get room so they aren't cut off. A note warns when a step would draw more than 40 grid lines (the grid is hidden then, as before).
- Dragged points snap to whole numbers, or to a tenth of a big step (so tens when y counts by 100), and stay inside the window.
- Worksheets saved before this build draw exactly as they did. The one change: a graphing question's decimal step (like 0.5) used to be drawn as 1, and now draws as typed.
- **Print fix:** a one-column worksheet could leave page 1 almost empty when the second question didn't fit, because Chrome moved the first question to page 2 with it. One-column worksheets now print as a plain list, so page 1 keeps what fits.

---

## Build 2026-12-16j
*Roadmap Step 4.4 · commit 84052ea*

**AP Statistics inference presets for multi-part questions.**
- A multi-part question has a new **Preset** menu: *Hypothesis test* (state the hypotheses, name the test and check conditions, calculate the test statistic and p-value, conclude in context) and *Confidence interval* (define the parameter and confidence level, name the interval and check conditions, calculate the interval, interpret it in context). Each part's wording can be edited afterward.
- Shortcut: type `/hyptest` or `/confint` in a question to turn it into one of these.
- A preset replaces the question's parts but keeps its stem. If the old parts had anything in them, a message says so, and Undo brings them back.
- **Space per part:** multi-part questions now choose how much room students get under each part: 1 line (the old look, and still the default), Medium, or a Work box. The presets pick Work box.

---

## Build 2026-12-16i
*Roadmap Step 4.3 · commit 91e2ef8*

**Data tables and determinants.**
- **Total row and Total column:** two new checkboxes in a data table's settings. The last row or column turns bold and is set off by a heavier line, and its header cell is labeled "Total" if it was empty.
- **Σ Calculate totals** adds up the numbers into the Total row and column (and the corner). Rows or columns with no numbers are left alone, and a sum with a non-number in it is skipped and reported. Undo puts the old values back.
- **Blank cells:** click **▢ Choose blank cells**, then click any cells to hide them on the student copy. On the answer key they appear in red. Blank cells show amber in the settings, which also tell you how many there are.
- **Determinant bars:** a matrix's new **Style** setting switches between Matrix [ ] and Determinant | |.

---

## Build 2026-12-16h
*Roadmap Step 4.2 · commit 50fbba1*

**Systems of equations and select-all-that-apply.**
- **System of equations:** type `/system` (or `/system3`) and pick it from the quick-insert menu, type `system2` or `system3` followed by a space, or click **{ System** on the Algebra tab. You get a left brace over 2 or 3 equations, each one editable (Tab moves between them). The word "system" by itself stays a word.
- **Select all that apply:** a multiple-choice question has a new **Answers** setting: *One answer* or *Select all that apply*. Select-all questions print "Select all that apply." above the choices, with a square box beside each letter. Click letters to mark as many correct answers as you like; the answer key checks every one of them.
- **Fix:** removing a choice from a multiple-choice question no longer moves the answer key to a different choice. Before, if C was correct and you removed A, the key still said C, which was now a different answer. Now it follows the answer (it becomes B).

---

## Build 2026-12-16g
*Roadmap Step 4.1 · commit 8f18fe9*

**Statistics and vector notation.**
- **New Statistics tab** in the toolbar: x̄, ȳ, p̂, ŷ, μ, σ, ρ, χ², Σ, H₀, Hₐ and a z-score fraction.
- **Typed shortcuts** (type the word, then a space): `xbar` → x̄, `phat` → p̂, `yhat` → ŷ, `bhat` → b̂, `mu` → μ, `sigma` → σ, `Sigma` → Σ, `rho` → ρ, `lambda` → λ, `chisq` → χ², `ihat` `jhat` `khat` → î ĵ k̂. A number can come first (`2ihat` → 2î). Everyday words like "what" and "that" are left alone.
- **Vectors:** `vec(v)` → v⃗ and `vec(AB)` → AB⃗ with an arrow over the letters. The Calculus tab has buttons for v⃗, î, ĵ and k̂.
- **Calculus:** `f^(n)` or `f^(4)` → f⁽ⁿ⁾ (nth derivative), and one-sided limits `lim x->2+` and `lim x->2-` (type a space after). Both are also buttons on the Calculus tab.
- **Figure labels and table cells** now understand all of these shortcuts, plus the older ones (deg, pi, theta, <=, angle ABC and the rest). The bars, hats and arrows are drawn by the app, so they sit on their letters on screen, in print and in Copy PNG.
- **Spacing fix:** the space you type after a shortcut is now kept. Before, typing "pi r" gave "πr"; now it gives "π r", and "xbar = 12" keeps its space.

---

## Build 2026-12-16f
*Stress test fixes · commit 2e2a3c3*

**Printing fixes found by a new stress test worksheet.**
- **Number lines now print their circles.** The open and closed circles on inequality and point number lines were missing from printouts and from Copy PNG, so x < 3 and x ≤ 3 printed the same. They now print and copy.
- **Empty answer boxes print blank.** An empty multiple-choice answer (or any empty box) no longer prints its gray hint such as "Choice D...".
- **Matching text beside a figure stays readable.** In draw-lines matching, a choice with both a figure and text squeezed the text to one word per line. The text now keeps a sensible width and moves under the figure if there isn't room.

---

## Build 2026-12-16e
*Roadmap Step 3.4 · commit e2fa19b*

**Pictures in questions.**
- Each question has a **🖼 Image** button. Pick a photo or picture file (on a phone or Chromebook you can also take one with the camera). It appears under the question's prompt.
- **Paste a screenshot** into any box of a question and it's added the same way.
- Pictures are shrunk to at most 800 pixels on their longest side and compressed before saving. A 2.6 MB phone-size photo became 35 KB.
- Each picture has **Small**, **Medium** and **Large** print sizes and a **Remove** button (Undo brings it back). Duplicating a question copies its pictures.
- **Storage warnings:** the browser keeps only a few MB of saved work. The save badge now says **⚠ Storage nearly full** before you run out, and if a save ever fails, a message tells you to use ⋯ → Save File. Saved .mathforge files include the pictures.
- Bug reports list pictures by size only, so a report stays short enough to send.
- **Checked:** a 4032×3024 test photo uploaded through the button, still there after a refresh; sizes, remove and undo; a pasted 1920×1080 screenshot (9 KB, and nothing pasted into the text); duplicate; a saved file loaded back identically; unsafe picture data refused; the nearly-full warning and a simulated full storage; a printed sheet with a large photo and a small photo beside a triangle. The figure check page still drew all 61 figures.

## Build 2026-12-16d
*Follow-up to Step 3.3 · commit 145351b*

**Regular polygons sit flat side down.**
- Triangles, pentagons, heptagons and other odd-sided regular polygons now have a flat bottom and a point at the top, the way textbooks draw them (before, they pointed down). They sit slightly lower so they stay centered. Even-sided ones look the same as before. This also changes odd-sided polygons in worksheets you already saved.
- The apothem, radius and central angle still sit on the bottom side, and dragging the corner handle still resizes from the center.
- At the largest sizes, the side label no longer runs off the bottom of the figure. Large octagons and other many-sided polygons now stop growing a little sooner to make room for it.
- **Checked:** 3, 4, 5, 6, 7, 8, 9 and 11 sides at the smallest and largest sizes with every option on all stay inside the figure; a real mouse drag on a triangle resized it correctly; the polygon vocabulary sheet printed flat side down.

## Build 2026-12-16c
*Roadmap Step 3.3 · commit ac76085*

**Figures in matching questions.**
- Every matching item and every choice has a small **+ Fig** button. It puts a small figure beside the item's text, in place of the text or alongside it. Each item can have one figure, on either side.
- Matching figures are drawn at about half size, so a 6-row picture-to-word set fits on one page with the title.
- The first matching figure is a plain hexagon with no labels. Each new one copies the settings of the figure above it, so a vocabulary set stays alike; change only the number of sides.
- **🔀 Shuffle right column** moves a choice's figure along with its text, and the answer key still follows.
- With the cursor in an item or choice, inserting a figure from the Geometry palette or the / menu puts it there.
- **Printing:** an empty text box beside a figure doesn't print, and matching text boxes no longer print with a gray border.
- **Checked:** the polygon vocabulary set (6 polygons matched to 6 names) built, shuffled (answer key still correct, no item kept its own letter, a choice's figure moved with its name) and undone; palette insert into a choice; duplicate, delete a row and undo; reload; real mouse drags on a shrunk figure (dragging halfway to the center halved the size); student and answer-key PDFs, including draw-lines style with pictures on the right. The figure check page still drew all 61 figures.

## Build 2026-12-16b
*Roadmap Step 3.2 · commit e0dab2b*

**Figures in each part of a multi-part question.**
- Each part (a), (b), (c)… now has its own **+ Figure** button. A part can have no figure, one, or several side by side, like a question.
- The figure appears right under its part's prompt. Its editor opens only when you add it or click Edit Figure, so long questions stay short while you work.
- With the cursor in a part's prompt, inserting a figure from the Geometry palette or the / menu puts it in that part.
- **Printing:** each part's prompt, figure and answer space stay together on one page. Part prompts no longer print with a gray box around them.
- Duplicating a question copies its parts' figures as independent copies; deleting a part can be undone with its figure.
- **Checked:** a 3-part question with figures on parts (a) and (c) only; palette insert into part (b) and into the question itself; remove, duplicate, delete a part and undo; reload; a real mouse drag on a part's figure; an older save loaded; student and answer-key PDFs of a 7-part, 2-question sheet with 8 figures, where a part that didn't fit moved to the next page whole. The figure check page still drew all 61 figures.

## Build 2026-12-16a
*Roadmap Step 3.1 · commit 9bb53ed*

**More than one figure in a question.**
- **+ Figure** adds a figure to a question, and **+ Another figure** adds more. A new figure matches the type of the last one (three regular polygons takes three clicks), with starting settings.
- Several figures sit **side by side**, shrunk to fit the page, and wrap onto a new row when they don't fit (three across on a 1-column sheet; stacked on a 2-column sheet).
- Each figure has its own **Edit Figure N**, **Copy PNG** and **Remove** buttons. Remove can be undone. The editor opens below the row and says which figure it's editing.
- Inserting a figure from the Geometry palette or the / menu changes the figure you're editing in that question (or its first figure).
- **Printing:** a figure is never split across a page break, and a question keeps its figures together.
- **Checked:** three polygons in one question on screen and in 2-column mode; remove and undo; palette insert; a real mouse drag on a shrunk figure changed only that figure; a 6-question, 17-figure sheet printed to PDF over 3 pages with nothing split; the figure check page still drew all 61 figures.

## Build 2026-12-15k
*Roadmap Step 2.4 · commit 1021a3b*

**Figure layout fixes.**
- **Data table:** the last row is no longer cut off (this happened with the default table).
- **Segment addition:** switching to 4 points now spaces all four evenly. Before, C and D landed almost on top of each other.
- **Side-by-side similar triangles:** more space between the two triangles, so the C and D labels no longer run together.
- **Triangles:** side labels now sit just outside their own side whichever way it faces, and move inside when a dashed altitude runs alongside (the default triangle's "9 cm" overlapped the "h"). Long labels stay inside the figure instead of running off the edge.
- **Number line:** steps like 0.1 or 0.25 now get their own tick marks and labels (0 to 1 by 0.1 labels every tick).
- **Parallel lines with 3 transversals:** the transversals are spread out, so the angle numbers no longer overlap.
- **Irregular polygon:** labels near the edge of the figure stay inside it.
- **Checked:** the figure check page showed only these 13 figures changing, and all 61 drew without errors.

## Build 2026-12-15j
*Roadmap Step 2.2 · commit fbfccfb*

**Groundwork for more than one figure per question.**
- Each question now keeps a list of figures instead of exactly one. You still see one figure per question for now; "+ Add another figure", figures in multi-part parts and figures in matching items build on this next.
- **Smaller saves:** a worksheet now saves only the figure settings you changed, not every setting of every figure type. A 20-question test worksheet went from 155 KB to 15 KB, which leaves far more room in the browser's storage and makes undo lighter.
- **More undo:** adding or removing a choice, matching row, part or proof row can now be undone, like other changes.
- Clicking **✓ Figure** to remove a figure now really removes it; press Undo to get it back. (Before, the hidden figure was kept in the save.)
- **Older worksheets load unchanged.** Worksheets saved in the browser or as .mathforge files by earlier builds are upgraded when they open.
- **Checked:** a worksheet with all 13 figure types, custom settings, a graphing question and a hidden figure was saved by Build 15h, then opened in this build. Every figure drew exactly as before and every setting carried over. Also checked: reload, opening an old .mathforge file, a damaged file (refused, worksheet untouched), duplicate, undo, reset, editor boxes and a mouse drag.

## Build 2026-12-15i
*Roadmap Step 2.1 · commit c1ac4d4*

**Behind the scenes only. Nothing changes for teachers.**
- The app's code is now organized into 27 smaller source files (one per area, and one per figure type), which a build script joins back into the same single page. Future changes to one figure are much less likely to break another.
- **Checked:** the rebuilt page matched the previous build exactly, except that the embedded styles are about 800 bytes smaller (17 unused style rules dropped). All 6 question types and all 13 figure types drew with no errors.

## Build 2026-12-15h
*commit a1638d2*

**New**
- **📰 What's new** in the ⋯ menu opens this changelog, so you can see what changed since you last used the app.

## Build 2026-12-15g
*Roadmap Step 1.5 · Audit C4, C5 · commit 7c4d4b1*

**New**
- **Quick start card.** First-time visitors see four tips above the worksheet: `/` for figures and templates, Tab to move through math slots, dragging and double-clicking figures, and where Print and Feedback are. "Got it" hides it for good on that computer, and it never prints.
- **🔀 Shuffle right column** on matching questions. It mixes up the right column and moves each answer letter with its choice, so the key stays correct. It also avoids leaving any item on its own row letter (1 → A, 2 → B). Undo reverses it.

**Tested:** 20 shuffles of a 6-row polygon matching set. The key was correct every time, and no item ever landed on its own letter.

## Build 2026-12-15f
*Roadmap Step 1.4 · Audit B3 · commit 2be2f5e*

**Improved**
- **Only the problem you're working on redraws.** Choosing a correct answer, typing matching letters, adding or removing items, editing figures, editing coordinate points and curves, and finishing a drag now redraw only that problem. The cursor in other problems stays where it was, and the page doesn't flicker.
- **Graphs aren't re-solved when nothing changed.** Coordinate-plane figures reuse their last drawing until you edit them, so turning the answer key on or off is faster.

**Unchanged on purpose:** adding, moving, deleting, Undo, loading a file, and the answer key toggle still rebuild the whole page, because they change every problem or the numbering.

**Tested:** a single-problem redraw matched a full redraw for all six question types plus figures, with the answer key on and off.

## Build 2026-12-15e
*Roadmap Step 1.3 · Audit B1, B2 · commit 41d9b8a*

**Improved**
- **Smoother dragging.** A figure redraws at most once per screen refresh, and the worksheet saves once when you let go. Before, it redrew and saved the whole worksheet on every tiny movement.
- **Lighter typing.** Saving waits until you pause for half a second. The header badge shows "Saving…" in between, then "✓ Auto-Saved."
- **No lost edits.** If you refresh, close the tab, or switch tabs before the half second is up, the app saves right away.

**Measured** on a 15-problem worksheet with a figure in every problem:

| Action | Before | After |
|---|---|---|
| 60-step drag | 60 redraws, 60 full saves | 6 redraws, 1 save |
| Typing a 30-letter sentence | 30 full saves | 1 save |

## Build 2026-12-15d
*Roadmap Step 1.2 · commit 9818bdb*

**Improved**
- **Switching figure types keeps your work.** Drag a triangle, switch to a circle, switch back, and your triangle is still there. This applies to the Figure dropdown, inserting from the Shapes or Similarity menus, and the number line or coordinate plane choice on graphing questions. Worksheets saved before this build load normally.
- **Undo now covers switching figure types.**

**New**
- **Reset figure** button next to the Figure dropdown. It puts the figure back to its starting settings, and Undo brings yours back.

**Why:** a tester's Chromebook report showed that switching types quietly threw away dragged settings.

## Build 2026-12-15c
*Roadmap Step 1.1 · commit 2b5883f*

**Improved: Feedback reports survive an overwritten clipboard**
- The form's "Bug report data" box now opens with a **short summary** already filled in: time open, the list of problems and figures, any errors, and the last 10–15 steps. The form link is kept under 2,000 characters.
- The full report is still copied, to paste under the summary.
- A **Copy full report again** box appears in the app after you click Feedback. Chromebooks have no clipboard history like Windows' Win+V, so this replaces it.

**Why:** a screenshot taken before pasting overwrote the copied report.

## Build 2026-12-15b
*From the Chromebook tester reports · commit 55fe12f*

**Fixed**
- **Touchscreen dragging.** On touchscreens, a drag stopped after one movement. Redrawing the figure removed the handle under the finger, and the rest of the touch never reached the app. Drags now follow the finger to the end, and the page no longer scrolls when a drag starts on a handle. Confirmed on a Chromebook afterward: four drags of 59–170 moves each, all released properly.

**Improved: Regular polygon**
- **Central angle** now draws both radii, an arc, and a label instead of a number only. The label defaults to 360/n° and can be edited (for example θ or x°).
- New **Radius (r)** and **Central ∠ label** boxes.
- Radius and side-length labels sit outside the lines, so they don't cover them.

## Build 2026-12-15a
*From the first tester report · commit 98ff06a*

**Fixed: Angle addition figure**
- The outer ray's handle was drawn off the top of the figure, so the angle couldn't be opened past acute. Every ray now stays visible and draggable from 0° to 180°, and the figure centers itself.
- "90° Box" drew a square no matter what the angle was. **"Make it 90° (right-angle box)"** now sets the outer angle to exactly 90°, spaces the inner rays evenly, locks the outer rays, and draws the box in the corner.
- With 4 rays, the third small angle had no label box. Now there's one box per angle.
- The total-angle label moved off the rays, into open space.

## Build 2026-12-14b: first public release
*commit aebfed7*

Published on GitHub Pages for district testers.

**Included at launch**
- Build stamp in the ⋯ menu, plus **⋯ → Copy Bug Report State** (build, device, recent steps, errors, worksheet).
- **💬 Feedback** button that copies the report and opens the tester form with the build and device filled in.
- Tier 1 fixes from the Dec 14 code audit:
  - Every change auto-saves. The badge warns "⚠ Not saved" if the browser blocks storage. (A1)
  - Ctrl+Z inside a text box undoes typing instead of wiping it. (A2)
  - Auto-format no longer turns ordinary words into symbols ("the angle measure" stays as typed). Fractions skip dates and word pairs like and/or, and Backspace right after an auto-format restores what you typed. (A3)
  - The graph equation reader handles -x², π, |x|, ln, and log as base 10, and shows a note when it can't read an equation. (A4)
  - Matching answer-key boxes keep the cursor while you type. (A5)
  - Number line dragging works when the minimum is 0. (A6)
  - Leftover sample content is removed from the page. (A8)
  - Styles are built into the file, so the app looks right even if a school filter blocks outside style servers. (B4)
  - Print is a menu, Print Student Copy or Print Answer Key, and the screen goes back to how it was afterward. (C1)
  - "Clear Worksheet to Blank" asks before erasing. (C2)

*Build 2026-12-14a was a local test build before publishing.*
