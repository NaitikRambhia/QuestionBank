import { redirect, notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getAttempt, getModules, getModuleQuestions, ensureAttemptState } from "@/lib/attempts";
import { sql } from "@/lib/db";
import Player from "./Player";

export const metadata = { title: "Practice test" };

export default async function PlayPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const { id } = await params;

  let attempt = await ensureAttemptState(id);
  if (!attempt) notFound();
  if (attempt.student_id !== user.id) notFound();
  if (attempt.status === "submitted") redirect(`/play/${id}/review`);

  attempt = await ensureAttemptState(id);
  if (attempt!.status === "submitted") redirect(`/play/${id}/review`);

  const modules = await getModules(attempt!.test_id!);
  const module = modules[attempt!.module_index];
  const questions = await getModuleQuestions(module.id);
  const responses = await sql`
    select question_id, answer, flagged, eliminated, time_ms
    from responses where attempt_id = ${id}
  `;
  const respMap = new Map(responses.map((r) => [r.question_id, r]));

  const payload = questions.map((q, i) => ({
    n: i + 1,
    id: q.id,
    stimulus_type: q.stimulus_type,
    stimulus: q.stimulus,
    stem: q.stem,
    answer_type: q.answer_type,
    choices: q.choices,
    section: module.section,
    saved: respMap.get(q.id)
      ? {
          answer: respMap.get(q.id)!.answer,
          flagged: respMap.get(q.id)!.flagged,
          eliminated: respMap.get(q.id)!.eliminated,
          time_ms: respMap.get(q.id)!.time_ms,
        }
      : null,
  }));

  return (
    <Player
      attemptId={id}
      moduleLabel={`${module.section === "rw" ? "Reading and Writing" : "Math"} — Module ${module.module_number}`}
      section={module.section}
      questions={payload}
      deadline={attempt!.module_deadline}
      breakUntil={attempt!.break_until}
      moduleIndex={attempt!.module_index}
      totalModules={modules.length}
    />
  );
}
