# Test question spec (Digital SAT practice tests)

Read `content/BATCH-SPEC.md` first — all of its rules apply (original
questions only, exact taxonomy strings, JSON format, difficulty 1-3,
verification, no duplicates vs ANY existing content/*.json file including
other test-* files).

Test questions go in files named `test-NN-SECTION-M?.json` (e.g.
`test-01-rw-m1.json`). Add `"source": "test"` to every question object.

## Reading and Writing module (27 questions)

Every RW module has exactly these 27 questions:

| Domain | Skill | Count |
|---|---|---|
| Information and Ideas | Central Ideas and Details | 3 |
| Information and Ideas | Command of Evidence (Textual) | 1 |
| Information and Ideas | Command of Evidence (Quantitative) — stimulus_type "table" | 1 |
| Information and Ideas | Inferences | 2 |
| Craft and Structure | Words in Context | 3 |
| Craft and Structure | Text Structure and Purpose | 3 |
| Craft and Structure | Cross-Text Connections (Text 1 / Text 2 stimuli) | 2 |
| Expression of Ideas | Rhetorical Synthesis (bullet-list stimulus) | 3 |
| Expression of Ideas | Transitions | 2 |
| Standard English Conventions | Boundaries | 4 |
| Standard English Conventions | Form, Structure, and Sense | 3 |

All RW questions are multiple choice.

Difficulty mix:
- Module 1: ~13 easy (1), ~11 medium (2), ~3 hard (3)
- Module 2: ~4 easy, ~12 medium, ~11 hard — module 2 is the harder module.

Passages: original, 25–150 words, varied subjects. Vary which skill gets
which difficulty across the two modules.

## Math module (22 questions)

Every math module has exactly these 22 questions:

| Domain | Skill | Count |
|---|---|---|
| Algebra | Linear equations in 1 variable | 2 |
| Algebra | Linear equations in 2 variables | 1 |
| Algebra | Linear functions | 2 |
| Algebra | Systems of 2 linear equations in 2 variables | 2 |
| Algebra | Linear inequalities in 1 or 2 variables | 1 |
| Advanced Math | Equivalent expressions | 2 |
| Advanced Math | Nonlinear equations in 1 variable and systems of equations in 2 variables | 3 |
| Advanced Math | Nonlinear functions | 3 |
| Problem-Solving and Data Analysis | 3 skills from the rotation below | 1 each |
| Geometry and Trigonometry | 3 skills from the rotation below | 1 each |

Exactly 5 or 6 of the 22 must be SPR (student-produced response).
Spread SPR across domains; do not put all SPRs in one domain.

Difficulty mix:
- Module 1: ~13 easy, ~6 medium, ~3 hard
- Module 2: ~4 easy, ~10 medium, ~8 hard

## PSDA skill rotation (7 skills)

Order: One-variable data; Percentages; Probability and conditional
probability; Ratios, rates, proportional relationships, and units;
Two-variable data: Models and scatterplots; Inference from sample
statistics and margin of error; Evaluating statistical claims:
Observational studies and experiments.

Each test omits ONE PSDA skill (cycle by test number):
- Tests 1, 8 omit Evaluating statistical claims
- Tests 2, 9 omit Inference from sample statistics and margin of error
- Tests 3, 10 omit Ratios, rates, proportional relationships, and units
- Tests 4 omit Two-variable data
- Tests 5 omit Probability and conditional probability
- Tests 6 omit Percentages
- Test 7 omits One-variable data

The remaining 6 skills are split: module 1 gets the first 3 in the list
above, module 2 gets the last 3.

## GeoTrig skill rotation (4 skills)

Area and volume; Lines, angles, and triangles; Right triangles and
trigonometry; Circles.

Each math module uses 3 of the 4 (omit one, cycle):
- Tests 1,4,7,10: M1 omits Circles; M2 omits Right triangles and trigonometry
- Tests 2,5,8: M1 omits Lines/angles/triangles; M2 omits Area and volume
- Tests 3,6,9: M1 omits Area and volume; M2 omits Circles

## Independence rules

- No scenario, numbers, or wording may repeat within a test or across
  tests. Check every existing content/*.json before writing.
- RW module 1 and module 2 of the same test must not share scenarios.
- Math module 1 and module 2 of the same test must not share scenarios.
- Keep math numbers clean: answers should be integers, simple fractions,
  or short decimals. SPR answers must be enterable as plain numbers.
