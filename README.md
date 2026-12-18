Math Forge Studio Alpha (v2)
Math Forge Studio Alpha is a fast, deterministic, zero-AI, single-file web application built for teachers to create print-ready math and STEM worksheets, quizzes, and assessments on laptops and Chromebooks—without fighting clunky equation editors or fighting layout glitches.

🎯 Project Vision & Design Philosophy
Teachers spend too much time wrestling with formatting when building assessments. Math Forge Studio is designed around three core principles:
Keyboard-First Speed for Chromebooks & Laptops: Type math naturally (sqrt(x), 3/4, seg(AB), lim x->0) or type / anywhere to insert figures and question templates without reaching for the trackpad.
100% Deterministic & Local: Zero AI hallucinations, zero accounts, zero servers, and zero student data collected. Everything runs client-side in a single self-contained HTML file with automatic localStorage backup.
Print & LMS Ready: Toggle between a Student Worksheet and a Teacher Answer Key in one click, print in 1-Column or compact 2-Column layouts, or copy any figure as a high-resolution PNG to paste directly into Google Forms, Otus, or Wayground.

✨ Key Features in Alpha v2
1. Rich Academic Math Typography & Smart Auto-Format
Inline Structures with Tab Stepping: Press Tab (or Shift + Tab) to step smoothly from slot to slot inside stacked fractions, exponents, subscripts, square/nth roots, logarithms, absolute values, piecewise functions, limits, definite integrals, summations, and vectors.
Natural-Language Shortcuts:
Algebra: sqrt(x), cbrt(x), 3rd root(x), abs(x), log_2(x), piecewise , x^2 , a_n , 3/4 , (x+2)/x , +-, <=, >=, !=, inf
Geometry: seg(AB), ray(AB), line(AB), arc(AB), angle, tri, ~=, cong, sim, perp, para, deg, pi, theta
Calculus: lim x->0 , dy/dx , d2y/dx2 , int_0^4 , sum_n=1^inf 
2. Interactive, Constraint-Preserving Geometry & Graphing Figures
Attach custom vector figures to any problem and drag the blue handles directly on the canvas—geometric constraints (right angles, parallel bases, circle radii, collinearity) are preserved automatically:
Shapes: Triangles (Acute, Obtuse with external altitude, Right, Isosceles), Quadrilaterals (Parallelogram, Rectangle, Square, Rhombus, Trapezoid, Right/Isosceles Trapezoid, Kite), Circles (Central Angle, Shaded Sector, Inscribed Angle, Tangent), Regular n-gons (3–20 sides), and Irregular Polygons.
Lines & Angles: Collinear Segment Addition, Parallel Lines & Transversals (with auto-numbering or custom angle labels), and Adjacent Angle Addition.
Similarity & Congruence: Bowtie / Hourglass Triangles, Nested / Proportionality Triangles (DEBC), Shared-Side (Reflexive) Triangles, and Side-by-Side Similar/Congruent Shapes.
Graphing & Arrays:
Number Lines: Blank, plotted points, or compound inequalities.
Coordinate Planes: Plot points and layer up to 6 equations, non-functions, conics, or inequalities in a single universal input (f(x) = x + 2, y = sqrt(x - 3), x^2 + y^2 = 9, 2(x-2)^2 + (y-1)^2 = 4, y <= 2x - 1).
Data Tables & Matrices: Up to 66 editable grids.
3. Flexible Assessment Formats & Classroom Productivity
6 Question Formats: Open Response (with adjustable workspace box), Multiple Choice (2×2 or 1-Col), Two-Column Matching (Letter Blanks or Draw-Line), Side-by-Side Graphing Workspace, Multi-Part (a, b, c), and Two-Column Geometry Proofs (with toggleable student blanks).
Slash Commands (/): Type /tri, /quad, /bowtie, /nested, /coord, /mc, /proof, etc. in any prompt for instant insertion.
Teacher Utilities: Duplicate (⧉) and reorder (↑ / ↓) problems, Ctrl + Z undo history, 1-Col / 2-Col print toggle, auto-save, and .mathforge file export/import.

🧪 Alpha Testing Guide (For Fellow Teachers)
Thank you for helping test Math Forge Studio Alpha (v2)! Whether you teach math, science, special education, or another subject, your perspective on speed, clarity, and print layout is invaluable.
Quick-Start Checklist
Launch the Studio: Open the live GitHub Pages link in Chrome (works on Chromebooks, Windows, and Mac).
Try Building a Mini-Quiz (3–5 Questions):
Use the / menu to add a Multiple Choice question, an Open Response question with a Geometry or Coordinate Plane figure, and a Two-Column Proof or Matching section.
Try typing shortcuts like sqrt(x+1), seg(AB), or graphing an equation like y = x^2 - 4 or x^2 + y^2 = 16.
Test Classroom Outputs:
Toggle Answer Key on and off in the top bar.
Toggle 1-Col / 2-Col and press Print / PDF to inspect page breaks and spacing.
Click Copy PNG beneath any figure and paste it into a Google Form or Doc.
How to Report Bugs & Share Ideas
Click the 💬 Feedback button in the top bar of the app to open the 2-minute Alpha Tester Feedback Form.
Spotted a bug? Open the ⋯ menu in the top-right corner of the app, click 🩺 Copy Bug Report State, and paste it into the form so your exact worksheet setup can be reproduced immediately.

🗺️ Roadmap (Upcoming Versions)
Statistics & Data Displays: Dot plots, box-and-whisker plots, histograms, and normal distribution curves.
3D Geometry Solids: Prisms, cylinders, pyramids, cones, and spheres with hidden dashed edges and slant heights.
Printable Assessment Scaffolds: Built-in reference formula headers and custom grading rubrics.

📄 License
Copyright © 2026 Aaron Young. All rights reserved. See LICENSE.
This repository is public so the app can be used at its website and its code can be read, but it is not open source yet. You're welcome to use the app, and anything you make with it (worksheets, tests, slides, .mathforge files) is yours to use, share or sell. Copying, changing, republishing or hosting the code requires written permission.
The plan is to move the code to the GNU Affero General Public License v3 (AGPL-3.0) later. Code contributions (pull requests) aren't being accepted until then.
