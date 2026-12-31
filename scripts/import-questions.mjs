// Imports questions from a JSON file into the questions table (all as 'approved' unless the JSON sets status).
// Usage: node --env-file=.env.local scripts/import-questions.mjs content/samples-batch-01.json
import { readFile } from "node:fs/promises";
import postgres from "postgres";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node --env-file=.env.local scripts/import-questions.mjs <file.json>");
  process.exit(1);
}

const items = JSON.parse(await readFile(file, "utf8"));
const list = Array.isArray(items) ? items : items.questions;
if (!Array.isArray(list)) {
  console.error("JSON must be an array or { questions: [...] }");
  process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL, { prepare: false });
const testRef = process.env.TEST_REF ?? null;
let inserted = 0;
for (const [i, q] of list.entries()) {
  await sql`
    insert into questions
      (section, domain, skill, difficulty, stimulus_type, stimulus, stem,
       answer_type, choices, correct_answer, accepted_answers, explanation, status, source,
       test_ref, item_index)
    values
      (${q.section}, ${q.domain}, ${q.skill}, ${q.difficulty},
       ${q.stimulus_type ?? "none"}, ${q.stimulus ? sql.json(q.stimulus) : null}, ${q.stem},
       ${q.answer_type}, ${q.choices ? sql.json(q.choices) : null}, ${q.correct_answer},
       ${q.accepted_answers ? sql.json(q.accepted_answers) : null},
       ${sql.json(q.explanation)}, ${q.status ?? "approved"}, ${q.source ?? "bank"},
       ${testRef ?? q.test_ref ?? null}, ${i + 1})
  `;
  inserted++;
}
console.log(`Imported ${inserted} questions as approved.`);
await sql.end();
