import { sql } from "./db";
import { numericAnswerMatches } from "./answers";

export type Attempt = {
  id: string;
  student_id: string;
  assignment_id: string | null;
  test_id: string | null;
  status: "in_progress" | "submitted" | "expired";
  module_index: number;
  module_deadline: string | null;
  break_until: string | null;
  score: number | null;
  max_score: number | null;
  started_at: string;
  submitted_at: string | null;
  timed: boolean;
  extra_time_sec: number;
};

export async function getAttempt(id: string): Promise<Attempt | null> {
  const rows = await sql`
    select a.*, coalesce(asg.timed, true) as timed, u.extra_time_sec
    from attempts a
    join users u on u.id = a.student_id
    left join assignments asg on asg.id = a.assignment_id
    where a.id = ${id}
  `;
  return (rows[0] as Attempt) ?? null;
}

export async function getModules(testId: string) {
  return sql`
    select * from test_modules where test_id = ${testId} order by position
  `;
}

export async function getModuleQuestions(moduleId: string) {
  return sql`
    select q.id, q.section, q.domain, q.skill, q.difficulty, q.stimulus_type,
           q.stimulus, q.stem, q.answer_type, q.choices
    from test_items ti join questions q on q.id = ti.question_id
    where ti.module_id = ${moduleId} order by ti.position
  `;
}

function gradeResponse(q: { answer_type: string; correct_answer: string; accepted_answers: string[] | null }, answer: string | null): boolean {
  if (answer === null || answer === "") return false;
  if (q.answer_type === "mc") return answer.trim().toUpperCase() === q.correct_answer.trim().toUpperCase();
  return numericAnswerMatches(answer, q.accepted_answers ?? [q.correct_answer]);
}

/**
 * If the attempt's module deadline has passed, finalize the current module and
 * advance (or submit). Returns the refreshed attempt. Safe to call on every load/save.
 */
export async function ensureAttemptState(attemptId: string): Promise<Attempt | null> {
  let attempt = await getAttempt(attemptId);
  if (!attempt || attempt.status !== "in_progress") return attempt;

  // Break period: clock for next module already set at finalize time; nothing to do.
  if (attempt.module_deadline && new Date(attempt.module_deadline).getTime() <= Date.now()) {
    await finalizeModule(attemptId);
    attempt = await getAttempt(attemptId);
  }
  return attempt;
}

export async function finalizeModule(attemptId: string) {
  await sql.begin(async (tx) => {
    const [attempt] = await tx`select * from attempts where id = ${attemptId} for update`;
    if (!attempt || attempt.status !== "in_progress") return;
    const [u] = await tx`select extra_time_sec from users where id = ${attempt.student_id}`;
    const [asg] = attempt.assignment_id
      ? await tx`select timed from assignments where id = ${attempt.assignment_id}`
      : [null];
    const timed = asg ? asg.timed !== false : true;
    const extraTimeSec = Number(u?.extra_time_sec ?? 0);

    const [module] = await tx`
      select tm.* from test_modules tm
      join tests t on t.id = tm.test_id
      where t.id = ${attempt.test_id}
      order by tm.position
      offset ${attempt.module_index} limit 1
    `;
    if (!module) {
      await tx`update attempts set status='submitted', submitted_at=now() where id=${attemptId}`;
      return;
    }

    // Grade all responses for this module's questions.
    const questions = await tx`
      select q.id, q.answer_type, q.correct_answer, q.accepted_answers
      from test_items ti join questions q on q.id = ti.question_id
      where ti.module_id = ${module.id}
    `;
    const qmap = new Map(questions.map((q) => [q.id, q]));
    const responses = await tx`select question_id, answer from responses where attempt_id = ${attemptId}`;
    for (const r of responses) {
      const q = qmap.get(r.question_id);
      if (!q) continue;
      const correct = gradeResponse(q as never, r.answer);
      await tx`update responses set correct = ${correct} where attempt_id = ${attemptId} and question_id = ${r.question_id}`;
    }

    const modules = await tx`
      select tm.*, t.is_full_length from test_modules tm
      join tests t on t.id = tm.test_id
      where tm.test_id = ${attempt.test_id} order by tm.position
    `;
    const nextIndex = attempt.module_index + 1;
    const next = modules[nextIndex];

    if (!next) {
      const totals = await tx`
        select count(*)::int as total,
               count(*) filter (where r.correct)::int as score
        from test_items ti
        join test_modules tm on tm.id = ti.module_id
        left join responses r on r.question_id = ti.question_id and r.attempt_id = ${attemptId}
        where tm.test_id = ${attempt.test_id}
      `;
      await tx`
        update attempts set status='submitted', submitted_at=now(),
          module_index=${nextIndex}, score=${totals[0]?.score ?? 0}, max_score=${totals[0]?.total ?? 0}
        where id=${attemptId}
      `;
      return;
    }

    let deadline: string | null = null;
    let breakUntil: string | null = null;
    if (timed) {
      const extra = extraTimeSec;
      // 10-minute break when crossing from RW to Math in a full-length test.
      const prevModule = modules[attempt.module_index];
      const needsBreak = modules[0]?.is_full_length &&
        prevModule?.section === "rw" && next.section === "math";
      const breakSec = needsBreak ? 600 : 0;
      if (needsBreak) breakUntil = new Date(Date.now() + breakSec * 1000).toISOString();
      deadline = new Date(Date.now() + (breakSec + Number(next.time_limit_sec) + extra) * 1000).toISOString();
    }

    await tx`
      update attempts set module_index=${nextIndex}, module_deadline=${deadline},
        break_until=${breakUntil}
      where id=${attemptId}
    `;
  });
}

/** Create an attempt for a test (used by assignments later and admin preview now). */
export async function startTestAttempt(studentId: string, testId: string, assignmentId: string | null = null) {
  const [module] = await sql`
    select * from test_modules where test_id = ${testId} order by position limit 1
  `;
  if (!module) throw new Error("Test has no modules");

  const [user] = await sql`select extra_time_sec from users where id = ${studentId}`;
  const timed = assignmentId
    ? ((await sql`select timed from assignments where id = ${assignmentId}`)[0]?.timed ?? true)
    : true;

  let deadline: string | null = null;
  if (timed) {
    deadline = new Date(Date.now() + (Number(module.time_limit_sec) + Number(user?.extra_time_sec ?? 0)) * 1000).toISOString();
  }

  const [attempt] = await sql`
    insert into attempts (student_id, assignment_id, test_id, module_index, module_deadline)
    values (${studentId}, ${assignmentId}, ${testId}, 0, ${deadline})
    returning id
  `;
  return attempt.id as string;
}
