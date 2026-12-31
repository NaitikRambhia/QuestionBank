// Validates a batch JSON file before import: schema, taxonomy, answer sanity, dedup vs DB.
// Usage: node --env-file=.env.local scripts/validate-batch.mjs content/batch-04.json
import { readFile } from "node:fs/promises";
import postgres from "postgres";
import { TAXONOMY } from "../src/lib/taxonomy.ts";

const file = process.argv[2];
if (!file) { console.error("usage: validate-batch.mjs <file>"); process.exit(1); }

const list = JSON.parse(await readFile(file, "utf8"));
const arr = Array.isArray(list) ? list : list.questions;
const errors = [];
const LETTERS = ["A", "B", "C", "D"];

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const stems = new Set();

for (const [i, q] of arr.entries()) {
  const at = `#${i + 1}`;
  const doms = TAXONOMY[q.section];
  if (!doms) errors.push(`${at}: bad section ${q.section}`);
  else if (!doms[q.domain]) errors.push(`${at}: bad domain "${q.domain}" for ${q.section}`);
  else if (!doms[q.domain].includes(q.skill)) errors.push(`${at}: bad skill "${q.skill}" for ${q.domain}`);
  if (![1, 2, 3].includes(q.difficulty)) errors.push(`${at}: bad difficulty`);
  if (!["mc", "spr"].includes(q.answer_type)) errors.push(`${at}: bad answer_type`);
  if (!q.stem) errors.push(`${at}: missing stem`);
  if (!q.explanation?.solution) errors.push(`${at}: missing explanation.solution`);

  if (q.answer_type === "mc") {
    if (!Array.isArray(q.choices) || q.choices.length !== 4) errors.push(`${at}: MC needs 4 choices`);
    else if (!LETTERS.includes(q.correct_answer)) errors.push(`${at}: bad correct_answer`);
    else {
      const wrong = q.explanation?.wrong ?? {};
      for (const l of LETTERS) if (l !== q.correct_answer && !wrong[l]) errors.push(`${at}: missing wrong rationale for ${l}`);
    }
  } else {
    if (!q.correct_answer) errors.push(`${at}: SPR missing correct_answer`);
    if (!Array.isArray(q.accepted_answers) || !q.accepted_answers.length) errors.push(`${at}: SPR missing accepted_answers`);
  }
  if (q.stimulus_type === "text" && !q.stimulus?.body) errors.push(`${at}: text stimulus missing body`);
  if (q.stimulus_type === "table" && (!q.stimulus?.columns || !q.stimulus?.rows)) errors.push(`${at}: table stimulus missing columns/rows`);

  const key = norm(q.stem) + "|" + norm(q.stimulus?.body ?? "");
  if (stems.has(key)) errors.push(`${at}: duplicate question within batch`);
  stems.add(key);
}

// near-dup vs DB
const sql = postgres(process.env.DATABASE_URL, { prepare: false });
const existing = await sql`select lower(regexp_replace(coalesce(stem,'') || '|' || coalesce(stimulus->>'body',''), '[^a-zA-Z0-9]+', ' ', 'g')) as s from questions`;
const existingSet = new Set(existing.map((r) => r.s.trim()));
for (const [i, q] of arr.entries()) {
  if (existingSet.has(norm(q.stem) + "|" + norm(q.stimulus?.body ?? ""))) errors.push(`#${i + 1}: question already exists in DB`);
}
await sql.end();

if (errors.length) {
  console.log(`INVALID — ${errors.length} problem(s):`);
  errors.forEach((e) => console.log(" -", e));
  process.exit(1);
}
console.log(`OK — ${arr.length} questions valid.`);
