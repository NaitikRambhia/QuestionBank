import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";

export const metadata = { title: "Student — Admin" };

type Assignment = {
  id: string;
  title: string;
  type: string;
  status: string;
  due_at: string | null;
  timed: boolean;
  show_explanations: boolean;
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

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const [student] = await sql`
    select id, email, name, status, extra_time_sec, created_at, last_login_at,
           (password_hash is not null) as has_password
    from users where id = ${id} and role = 'student'
  `;
  if (!student) notFound();

  const assignments = (await sql`
    select a.id, a.title, a.type, a.status, a.due_at, a.timed, a.show_explanations,
           t.title as test_title
    from assignments a
    join assignment_students ast on ast.assignment_id = a.id
    left join tests t on t.id = a.test_id
    where ast.student_id = ${id}
    order by a.created_at desc
  `) as unknown as Assignment[];

  const attempts = (await sql`
    select a.id, a.assignment_id, a.status, a.score, a.max_score,
           a.submitted_at, a.started_at,
           coalesce(asg.title, t.title, 'Practice test') as label
    from attempts a
    left join assignments asg on asg.id = a.assignment_id
    left join tests t on t.id = a.test_id
    where a.student_id = ${id}
    order by a.created_at desc
    limit 100
  `) as unknown as Attempt[];

  const latestByAssignment = new Map<string, Attempt>();
  for (const at of attempts) {
    if (at.assignment_id && !latestByAssignment.has(at.assignment_id)) {
      latestByAssignment.set(at.assignment_id, at);
    }
  }

  const statusStyle: Record<string, string> = {
    active: "bg-emerald-100 text-emerald-800",
    closed: "bg-zinc-200 text-zinc-600",
    in_progress: "bg-amber-100 text-amber-800",
    submitted: "bg-blue-100 text-blue-800",
    expired: "bg-zinc-200 text-zinc-600",
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{student.name || student.email}</h1>
          <p className="text-sm text-zinc-500">
            {student.email} · {student.status}
            {student.extra_time_sec ? ` · +${student.extra_time_sec}s extra time` : ""}
            {" · "}password {student.has_password ? "set" : "not set"}
          </p>
        </div>
        <Link href="/admin" className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100">← Students</Link>
      </div>

      <h2 className="mt-8 text-lg font-medium">Assignments &amp; results</h2>
      <div className="mt-3 overflow-hidden rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2">Assignment</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Due</th>
              <th className="px-4 py-2">Review</th>
              <th className="px-4 py-2">Latest result</th>
              <th className="px-4 py-2 text-right">Link</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {assignments.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-zinc-400">No assignments yet.</td></tr>
            )}
            {assignments.map((a) => {
              const at = latestByAssignment.get(a.id);
              return (
                <tr key={a.id} className="align-top hover:bg-zinc-50">
                  <td className="px-4 py-2">
                    <div className="font-medium">{a.test_title ?? a.title}</div>
                    <div className="text-xs text-zinc-500">
                      {a.timed ? "Timed" : "Untimed"} · {a.show_explanations ? "explanations on" : "right/wrong only"}
                    </div>
                  </td>
                  <td className="px-4 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyle[a.status] ?? ""}`}>{a.status}</span>
                  </td>
                  <td className="px-4 py-2 text-xs text-zinc-600">{a.due_at ? new Date(a.due_at).toLocaleString() : "—"}</td>
                  <td className="px-4 py-2 text-xs text-zinc-600">{a.show_explanations ? "Full" : "Answers only"}</td>
                  <td className="px-4 py-2 text-xs text-zinc-600">
                    {at ? (
                      <>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyle[at.status] ?? ""}`}>{at.status}</span>
                        {at.score !== null && <span className="ml-1">{at.score}/{at.max_score}</span>}
                        {at.submitted_at && <span className="ml-1 text-zinc-400">{new Date(at.submitted_at).toLocaleDateString()}</span>}
                      </>
                    ) : "Not started"}
                  </td>
                  <td className="px-4 py-2 text-right">
                    {at?.status === "submitted" ? (
                      <Link href={`/play/${at.id}/review`} className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-50">Review</Link>
                    ) : at?.status === "in_progress" ? (
                      <span className="text-xs text-zinc-400">In progress</span>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {attempts.length > 0 && (
        <>
          <h2 className="mt-8 text-lg font-medium">Attempt history</h2>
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
                    <td className="px-4 py-2 text-xs text-zinc-600">{at.score !== null ? `${at.score}/${at.max_score}` : "—"}</td>
                    <td className="px-4 py-2 text-xs text-zinc-500">{new Date(at.submitted_at ?? at.started_at).toLocaleDateString()}</td>
                    <td className="px-4 py-2 text-right">
                      {at.status === "submitted" ? (
                        <Link href={`/play/${at.id}/review`} className="text-xs text-zinc-700 underline">Review</Link>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
