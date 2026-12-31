// Creates a small demo test from existing questions and an attempt for the admin.
// Usage: node --env-file=.env.local scripts/demo-test.mjs
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL, { prepare: false });

const [admin] = await sql`select id, email from users where role='admin' limit 1`;
if (!admin) throw new Error("No admin user — run seed:admin first");

const pick = async (section, n) =>
  sql`select id from questions where section=${section} order by created_at limit ${n}`;

const rw = await pick("rw", 4);
const math = await pick("math", 4);
if (rw.length < 4 || math.length < 4) throw new Error("Need at least 4 questions per section");

const [test] = await sql`
  insert into tests (title, description, is_full_length, status, created_by)
  values ('Demo Mini Test', 'Short demo for the test player', false, 'approved', ${admin.id})
  returning id
`;

const mkModule = async (section, num, position, qs, secs) => {
  const [m] = await sql`
    insert into test_modules (test_id, section, module_number, position, question_count, time_limit_sec)
    values (${test.id}, ${section}, ${num}, ${position}, ${qs.length}, ${secs})
    returning id
  `;
  for (let i = 0; i < qs.length; i++) {
    await sql`insert into test_items (module_id, position, question_id) values (${m.id}, ${i + 1}, ${qs[i].id})`;
  }
};

await mkModule("rw", 1, 1, rw, 600);
await mkModule("math", 1, 2, math, 600);

const [attempt] = await sql`
  insert into attempts (student_id, test_id, module_index, module_deadline)
  values (${admin.id}, ${test.id}, 0, now() + interval '10 minutes')
  returning id
`;

console.log("Demo test:", test.id);
console.log("Attempt URL: /play/" + attempt.id);
await sql.end();
