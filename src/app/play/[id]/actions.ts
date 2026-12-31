"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getAttempt, ensureAttemptState, finalizeModule } from "@/lib/attempts";

async function ownAttempt(attemptId: string) {
  const user = await getSessionUser();
  if (!user) return null;
  const attempt = await getAttempt(attemptId);
  if (!attempt || attempt.student_id !== user.id) return null;
  return attempt;
}

export async function saveResponseAction(
  attemptId: string,
  questionId: string,
  payload: { answer: string | null; flagged: boolean; eliminated: string[]; time_ms: number }
) {
  const attempt = await ownAttempt(attemptId);
  if (!attempt || attempt.status !== "in_progress") return { ok: false };
  await ensureAttemptState(attemptId);
  const fresh = await getAttempt(attemptId);
  if (!fresh || fresh.status !== "in_progress") return { ok: false };

  await sql`
    insert into responses (attempt_id, question_id, answer, flagged, eliminated, time_ms)
    values (${attemptId}, ${questionId}, ${payload.answer}, ${payload.flagged},
            ${sql.json(payload.eliminated)}, ${Math.max(0, Math.floor(payload.time_ms))})
    on conflict (attempt_id, question_id) do update set
      answer = excluded.answer, flagged = excluded.flagged,
      eliminated = excluded.eliminated, time_ms = excluded.time_ms, saved_at = now()
  `;
  return { ok: true };
}

export async function submitModuleAction(attemptId: string) {
  const attempt = await ownAttempt(attemptId);
  if (!attempt || attempt.status !== "in_progress") return { ok: false };
  await finalizeModule(attemptId);
  revalidatePath(`/play/${attemptId}`);
  return { ok: true };
}

export async function attemptStatusAction(attemptId: string) {
  const attempt = await ownAttempt(attemptId);
  if (!attempt) return { ok: false };
  const fresh = await ensureAttemptState(attemptId);
  return { ok: true, status: fresh?.status, moduleIndex: fresh?.module_index, deadline: fresh?.module_deadline, breakUntil: fresh?.break_until };
}
