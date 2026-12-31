import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import QuestionForm, { type QuestionData } from "../QuestionForm";
import { updateQuestionAction } from "../actions";

export const metadata = { title: "Edit question — Admin" };

export default async function EditQuestionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const rows = await sql`select * from questions where id = ${id}`;
  const q = rows[0];
  if (!q) notFound();

  const initial: QuestionData = {
    id: q.id,
    section: q.section,
    domain: q.domain,
    skill: q.skill,
    difficulty: q.difficulty,
    stimulus_type: q.stimulus_type,
    stimulus: q.stimulus,
    stem: q.stem,
    answer_type: q.answer_type,
    choices: q.choices,
    correct_answer: q.correct_answer,
    accepted_answers: q.accepted_answers,
    explanation: q.explanation,
    status: q.status,
  };

  const bound = updateQuestionAction.bind(null, id);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Edit question</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Status: <span className="font-medium">{q.status}</span> · v{q.version} · created {new Date(q.created_at).toLocaleDateString()}
      </p>
      <div className="mt-6">
        <QuestionForm initial={initial} action={bound} submitLabel="Save changes" />
      </div>
    </main>
  );
}
