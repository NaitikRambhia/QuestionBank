import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { logoutAction } from "@/app/actions";
import StartButton from "./StartButton";

export const metadata = { title: "My practice" };

type Assignment = {
  id: string;
  title: string;
  type: string;
  status: string;
  due_at: string | null;
  timed: boolean;
  test_title: string | null;
};

type Attempt = {
  id: string;
  assignment_id: string | null;
  status: string;
  score: number | null;
  max_score: number | null;
  submitted_at: string | null;
  started_at: string;
  label: string;
};

export default async function StudentPage() {
  const user = await requireUser();
  if (user.role !== "student") redirect("/admin");

  const assignments = (await sql`
    select a.id, a.title, a.type, a.status, a.due_at, a.timed,
           t.title as test_title
    from assignments a
    join assignment_students ast on ast.assignment_id = a.id
    left join tests t on t.id = a.test_id
    where ast.student_id = ${user.id}
    order by a.created_at desc
  `) as unknown as Assignment[];

  const attempts = (await sql`
    select a.id, a.assignment_id, a.status, a.score, a.max_score,
           a.submitted_at, a.started_at,
           coalesce(asg.title, t.title, 'Practice test') as label
    from attempts a
    left join assignments asg on asg.id = a.assignment_id
    left join tests t on t.id = a.test_id
    where a.student_id = ${user.id}
    order by a.created_at desc
    limit 50
  `) as unknown as Attempt[];

  // Latest attempt per assignment (attempts are ordered newest first).
  const attemptByAssignment = new Map<string, Attempt>();
  for (const at of attempts) {
    if (at.assignment_id && !attemptByAssignment.has(at.assignment_id)) {
      attemptByAssignment.set(at.assignment_id, at);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My practice</h1>
          <p className="text-sm text-zinc-500">{user.email}</p>
        </div>
        <form action={logoutAction}>
          <button className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100">
            Sign out
          </button>
        </form>
      </header>

      <section className="mt-8 space-y-3">
        {assignments.length === 0 && (
          <div className="rounded-lg border border-zinc-200 bg-white p-6 text-sm text-zinc-600">
            No assignments yet — your tutor will add practice tests here.
          </div>
        )}
        {assignments.map((a) => {
          const at = attemptByAssignment.get(a.id);
          return (
            <div key={a.id} className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 bg-white p-4">
              <div>
                <div className="font-medium">{a.test_title ?? a.title}</div>
                <div className="mt-0.5 text-xs text-zinc-500">
                  {a.type === "test" ? "Full practice test" : a.type}
                  {" · "}{a.timed ? "Timed" : "Untimed"}
                  {a.due_at && ` · Due ${new Date(a.due_at).toLocaleString()}`}
                  {a.status !== "active" && " · Closed"}
                </div>
                {at?.status === "submitted" && at.score !== null && (
                  <div className="mt-1 text-xs text-zinc-600">
                    Last score: {at.score}/{at.max_score}
                  </div>
                )}
              </div>
              <div className="shrink-0">
                {a.status !== "active" ? (
                  <span className="text-sm text-zinc-400">Closed</span>
                ) : at?.status === "in_progress" ? (
                  <Link href={`/play/${at.id}`} className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white">
                    Resume
                  </Link>
                ) : at?.status === "submitted" ? (
                  <Link href={`/play/${at.id}/review`} className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50">
                    Review
                  </Link>
                ) : at?.status === "expired" ? (
                  <span className="text-sm text-zinc-400">Expired</span>
                ) : (
                  <StartButton assignmentId={a.id} label="Start test" />
                )}
              </div>
            </div>
          );
        })}
      </section>

      {attempts.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-medium">History</h2>
          <div className="mt-3 overflow-hidden rounded-lg border border-zinc-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-2">Test</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">Score</th>
                  <th className="px-4 py-2">Date</th>
                  <th className="px-4 py-2 text-right">Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {attempts.map((at) => (
                  <tr key={at.id}>
                    <td className="px-4 py-2 font-medium">{at.label}</td>
                    <td className="px-4 py-2 text-xs text-zinc-600">{at.status}</td>
                    <td className="px-4 py-2 text-xs text-zinc-600">
                      {at.score !== null ? `${at.score}/${at.max_score}` : "—"}
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-500">
                      {new Date(at.submitted_at ?? at.started_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {at.status === "submitted" ? (
                        <Link href={`/play/${at.id}/review`} className="text-xs text-zinc-700 underline">Review</Link>
                      ) : at.status === "in_progress" ? (
                        <Link href={`/play/${at.id}`} className="text-xs text-zinc-700 underline">Resume</Link>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
