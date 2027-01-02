import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getAttempt } from "@/lib/attempts";
import { sql } from "@/lib/db";
import MathText from "@/components/MathText";

export const metadata = { title: "Results" };

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const attempt = await getAttempt(id);
  if (!attempt) notFound();
  const isOwner = attempt.student_id === user.id;
  if (!isOwner && user.role !== "admin") notFound();
  if (attempt.status !== "submitted") redirect(`/play/${id}`);

  const [asgRows, studentRows] = await Promise.all([
    attempt.assignment_id
      ? sql`select show_explanations from assignments where id = ${attempt.assignment_id}`
      : Promise.resolve([]),
    isOwner ? Promise.resolve([]) : sql`select email, name from users where id = ${attempt.student_id}`,
  ]);
  const showExplanations = asgRows[0]?.show_explanations !== false;

  const rows = await sql`
    select q.id, q.section, q.domain, q.skill, q.stem, q.stimulus, q.stimulus_type,
           q.answer_type, q.choices, q.correct_answer, q.explanation,
           tm.section as module_section, tm.module_number,
           r.answer, r.correct, r.flagged, r.time_ms
    from test_items ti
    join test_modules tm on tm.id = ti.module_id
    join questions q on q.id = ti.question_id
    left join responses r on r.question_id = ti.question_id and r.attempt_id = ${id}
    where tm.test_id = ${attempt.test_id}
    order by tm.position, ti.position
  `;

  const score = Number(attempt.score ?? 0);
  const max = Number(attempt.max_score ?? rows.length);
  const pct = max ? Math.round((score / max) * 100) : 0;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Test complete</h1>
      {!isOwner && (
        <p className="mt-1 text-sm text-zinc-500">
          Reviewing {studentRows[0]?.name || studentRows[0]?.email || "a student"}&apos;s attempt.
        </p>
      )}
      <p className="mt-1 text-sm text-zinc-500">
        Unofficial practice score — not a College Board scale score.
      </p>
      <div className="mt-4 rounded-lg border border-zinc-200 bg-white p-6 text-center">
        <div className="text-4xl font-semibold">{score}<span className="text-lg text-zinc-400"> / {max}</span></div>
        <div className="mt-1 text-sm text-zinc-500">{pct}% correct</div>
      </div>

      <div className="mt-8 space-y-4">
        {rows.map((q, i) => (
          <details key={q.id} className="rounded-lg border border-zinc-200 bg-white">
            <summary className="flex cursor-pointer items-center gap-3 px-4 py-3 text-sm">
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${q.correct ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                {q.correct ? "✓" : "✗"}
              </span>
              <span className="flex-1 truncate">{i + 1}. {q.stem}</span>
              <span className="text-xs text-zinc-400">{q.module_section === "rw" ? "RW" : "Math"} M{q.module_number}</span>
              {q.flagged && <span className="text-xs text-amber-600">⚑</span>}
            </summary>
            <div className="border-t border-zinc-100 px-4 py-4 text-sm">
              {q.stimulus_type === "text" && q.stimulus?.body && (
                <div className="mb-3 rounded bg-zinc-50 p-3 text-xs leading-5 text-zinc-700"><MathText text={q.stimulus.body} className="whitespace-pre-wrap" /></div>
              )}
              <p className="font-medium"><MathText text={q.stem} /></p>
              {q.answer_type === "mc" && q.choices && (
                <ul className="mt-2 space-y-1">
                  {q.choices.map((c: string, j: number) => {
                    const letter = "ABCD"[j];
                    const isCorrect = letter === q.correct_answer;
                    const isYours = letter === q.answer;
                    return (
                      <li key={j} className={`rounded px-2 py-1 ${isCorrect ? "bg-emerald-50 font-medium text-emerald-900" : isYours ? "bg-red-50 text-red-900" : "text-zinc-600"}`}>
                        {letter}) <MathText text={c} /> {isCorrect && "✓"} {isYours && !isCorrect && "(your answer)"}
                      </li>
                    );
                  })}
                </ul>
              )}
              {q.answer_type === "spr" && (
                <p className="mt-2">Your answer: <span className="font-mono">{q.answer ?? "—"}</span> · Correct: <span className="font-mono font-medium">{q.correct_answer}</span></p>
              )}
              {showExplanations && q.explanation?.solution && (
              <div className="mt-3 rounded-md bg-zinc-50 p-3 text-xs leading-5 text-zinc-700">
                <p className="font-medium text-zinc-900">Explanation</p>
                <MathText text={q.explanation?.solution} className="whitespace-pre-wrap" />
                {q.explanation?.wrong && Object.keys(q.explanation.wrong).length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {Object.entries(q.explanation.wrong).map(([l, r]) => (
                      <li key={l}><span className="font-medium">{l}:</span> <MathText text={String(r)} /></li>
                    ))}
                  </ul>
                )}
              </div>
              )}
            </div>
          </details>
        ))}
      </div>

      <div className="mt-8">
        <Link href="/student" className="text-sm text-zinc-600 hover:underline">← Back to my practice</Link>
      </div>
    </main>
  );
}
