# Target lists: learning targets and standards

Math Forge Studio can tag each question with **learning targets** (your own codes, like `5.2` or `5.2a`) and **standards** (like Kentucky's `KY.HS.F.7a`). Later, Assay uses the tags to report results by target and by standard, not only by question.

You tag questions in **⋯ → Tag Questions**: one row per question. Type a target code, and the question's standards fill in from your **target list**. A target list says once which standards each target teaches.

The app ships no target lists. A target's wording belongs to whoever wrote it (you, your district or your curriculum), so each teacher imports their own list. It stays in your browser and in the worksheets that use it; nothing is uploaded.

## The template

A target list is a CSV file (a spreadsheet saved as CSV) with these columns:

| Column | What goes in it | Example |
|---|---|---|
| `Unit` | The unit the target is in (optional) | `Unit 1` |
| `Target` | The target's short code. Letters for skills inside a lesson are optional: `1.2a` and `1.2b` also count toward `1.2`. | `1.2a` |
| `Name` | The target's short name | `Explicit formulas for arithmetic sequences` |
| `Standards` | The standard codes the target teaches, separated by semicolons. May be blank. | `KY.HS.F.7a; KY.HS.F.2` |

An optional first line names the course: `# Course: Algebra 2`. Without it, the file's name is used.

```
# Course: Algebra 2
Unit,Target,Name,Standards
Unit 1,1.1,Writing terms of a sequence,KY.HS.F.7a; KY.HS.F.2
Unit 1,1.2a,Explicit formulas for arithmetic sequences,KY.HS.F.7a-b
```

Get a blank copy from **Tag Questions → Template**, fill it in (Google Sheets, Excel or any text editor), save it as CSV, and use **Import list**. A list copied straight out of a spreadsheet (tab-separated) works too. Importing a list with the same course name again replaces the old one.

## Making a list with an AI chat (optional)

Math Forge itself uses no AI. If you'd like help matching your targets to your standards, **Tag Questions → Copy AI prompt** copies the prompt below. Paste it into an AI chat, add your learning targets and your state's standards (with their codes) where it says to, and save the CSV it gives you as a `.csv` file.

- **Check every row before you import it.** AI chats can match a target to the wrong standard or invent a code that doesn't exist. The prompt asks it to use only codes you gave it and to list the rows it wasn't sure about.
- **Never paste student information** (names, IDs, scores) into an AI chat. A target list holds none.

```
I'm a teacher building a list of learning targets for my class. Below are my learning targets and my state's standards.

Make a CSV with exactly these columns, in this order: Unit, Target, Name, Standards
- First line, before the header: # Course: <the course name>
- Unit: the unit the target is in, like "Unit 3".
- Target: the target's short code, like 3.2 or 3.2a. Don't add "LT".
- Name: the target's short name.
- Standards: the state standard codes this target teaches, separated by semicolons. Use only codes that appear in the standards I give you, written exactly as they appear there. Never make up a code. If no standard fits, leave it blank.
- One row per target, in order. Put any cell that contains a comma in double quotes.
Reply with only the CSV in one code block. Then, after the code block, list any targets you weren't sure how to match, so I can check them.

MY LEARNING TARGETS:
(paste them here)

MY STATE STANDARDS:
(paste them here, with their codes)
```
