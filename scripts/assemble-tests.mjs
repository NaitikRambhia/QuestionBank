// Assembles full-length practice tests from imported test-* questions.
// Creates tests + test_modules + test_items rows. Idempotent: skips tests
// whose title already exists unless --force is passed.
// Usage: node --env-file=.env.local scripts/assemble-tests.mjs [--force]
import postgres from "postgres";

const force = process.argv.includes("--force");
const sql = postgres(process.env.DATABASE_URL, { prepare: false });

const MODULES = [
  { ref: "rw-m1", section: "rw", module_number: 1, position: 1, time_limit_sec: 32 * 60 },
  { ref: "rw-m2", section: "rw", module_number: 2, position: 2, time_limit_sec: 32 * 60 },
  { ref: "math-m1", section: "math", module_number: 1, position: 3, time_limit_sec: 35 * 60 },
  { ref: "math-m2", section: "math", module_number: 2, position: 4, time_limit_sec: 35 * 60 },
];

const admin = await sql`select id from users where role = 'admin' order by created_at limit 1`;
const createdBy = admin[0]?.id ?? null;

for (let n = 1; n <= 10; n++) {
  const nn = String(n).padStart(2, "0");
  const title = `Practice Test ${nn}`;
  const existing = await sql`select id from tests where title = ${title} limit 1`;
  if (existing.length && !force) {
    console.log(`skip ${title} (exists)`);
    continue;
  }
  if (existing.length) {
    await sql`delete from tests where id = ${existing[0].id}`;
  }

  const [test] = await sql`
    insert into tests (title, description, is_full_length, status, created_by)
    values (${title}, ${"Full-length Digital SAT practice test (unofficial)."}, true, 'draft', ${createdBy})
    returning id`;

  for (const m of MODULES) {
    const ref = `test-${nn}-${m.ref}`;
    const questions = await sql`
      select id from questions where test_ref = ${ref} order by item_index`;
    if (questions.length === 0) {
      console.log(`  WARNING ${title} ${ref}: no questions found`);
      continue;
    }
    const [mod] = await sql`
      insert into test_modules (test_id, section, module_number, position, question_count, time_limit_sec)
      values (${test.id}, ${m.section}, ${m.module_number}, ${m.position}, ${questions.length}, ${m.time_limit_sec})
      returning id`;
    for (const [i, q] of questions.entries()) {
      await sql`insert into test_items (module_id, position, question_id) values (${mod.id}, ${i + 1}, ${q.id})`;
    }
    console.log(`  ${title} ${ref}: ${questions.length} questions`);
  }
}
await sql.end();
console.log("done");
