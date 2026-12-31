# Question Batch Spec (READ FULLY BEFORE WRITING)

You are writing original Digital-SAT-style practice questions for a tutoring
business. Output ONE JSON file containing an array of 20 question objects.

## Hard rules

- ALL questions must be ORIGINAL. Never copy, paraphrase, or adapt questions
  from College Board, Khan Academy, textbooks, or any other source. Invent
  your own contexts, numbers, and wording.
- Every question must have a correct, verified answer. Solve each one yourself
  before writing the explanation. If a question is ambiguous or has two
  defensible answers, replace it.
- No two questions in your batch may test the same specific scenario or be
  near-duplicates of each other (same setup with different numbers).
- Match the real Digital SAT style: concise stems, plausible distractors that
  reflect common student errors, passages 25–150 words for RW.

## JSON format (one object per question, all fields required)

```json
{
  "section": "rw" | "math",
  "domain": "<exact domain name below>",
  "skill": "<exact skill name below>",
  "difficulty": 1 | 2 | 3,
  "stimulus_type": "none" | "text" | "table",
  "stimulus": null,
  "stem": "The question text",
  "answer_type": "mc" | "spr",
  "choices": ["A","B","C","D"],
  "correct_answer": "B",
  "accepted_answers": null,
  "explanation": {
    "solution": "Step-by-step worked solution.",
    "wrong": {"A": "why A fails", "C": "...", "D": "..."}
  }
}
```

Field rules:
- `stimulus`: for `text` → `{"body": "full passage"}`. For `table` →
  `{"body": "lead-in sentence", "columns": ["col1","col2"], "rows": [["r1c1","r1c2"], ...]}`.
  For `none` → omit or null.
- `choices`: array of 4 plain-text choice strings (no "A)" prefix). MC only.
- `correct_answer`: "A"|"B"|"C"|"D" for MC; the canonical numeric value for SPR
  (e.g. "17", "3/4", "-2"). Vary the correct letter positions — don't put the
  answer in the same slot every time.
- `accepted_answers`: SPR only — array of equivalent acceptable forms
  (e.g. ["0.5", "1/2", ".5"]). null for MC.
- `explanation.wrong`: MC only — one entry per WRONG choice letter explaining
  the specific misconception/error it represents. Omit for SPR.
- `explanation.solution`: required always; show the reasoning a tutor would
  show. For SPR, end with a check when feasible.

## Taxonomy (use EXACT strings)

section "rw", domain → skills:
- "Information and Ideas": "Central Ideas and Details",
  "Command of Evidence (Textual)", "Command of Evidence (Quantitative)", "Inferences"
- "Craft and Structure": "Words in Context", "Text Structure and Purpose",
  "Cross-Text Connections"
- "Expression of Ideas": "Rhetorical Synthesis", "Transitions"
- "Standard English Conventions": "Boundaries", "Form, Structure, and Sense"

section "math", domain → skills:
- "Algebra": "Linear equations in 1 variable", "Linear equations in 2 variables",
  "Linear functions", "Systems of 2 linear equations in 2 variables",
  "Linear inequalities in 1 or 2 variables"
- "Advanced Math": "Equivalent expressions",
  "Nonlinear equations in 1 variable and systems of equations in 2 variables",
  "Nonlinear functions"
- "Problem-Solving and Data Analysis": "Ratios, rates, proportional relationships, and units",
  "Percentages", "One-variable data: Distributions and measures of center and spread",
  "Two-variable data: Models and scatterplots",
  "Probability and conditional probability",
  "Inference from sample statistics and margin of error",
  "Evaluating statistical claims: Observational studies and experiments"
- "Geometry and Trigonometry": "Area and volume", "Lines, angles, and triangles",
  "Right triangles and trigonometry", "Circles"

## Difficulty guide
- 1 = easy (one-step recall/foundational)
- 2 = medium (multi-step, common SAT level)
- 3 = hard (subtle reasoning, traps, cross-text, quantitative evidence)
Aim for roughly 30% easy / 50% medium / 20% hard per batch.

## Pre-delivery checklist
1. Validate the file parses as JSON (e.g. `python3 -m json.tool`).
2. Re-solve every math question; re-check every RW key.
3. Check correct_answer letters are distributed across A–D.
