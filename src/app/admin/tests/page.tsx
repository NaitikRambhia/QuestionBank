import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import AdminNav from "../nav";
import AssignForm from "./AssignForm";
import TestRow from "./TestRow";
import AssignmentRow from "./AssignmentRow";

export const metadata = { title: "Tests — Admin" };

export default async function TestsPage() {
  await requireAdmin();

  const tests = await sql`
    select t.id, t.title, t.status, t.is_full_length,
           (select count(*)::int from test_modules tm where tm.test_id = t.id) as modules,
           (select coalesce(sum(tm.question_count), 0)::int from test_modules tm where tm.test_id = t.id) as questions
    from tests t
    order by t.created_at
  `;

  const students = await sql`
    select id, name, email from users
    where role = 'student' and status = 'active'
    order by coalesce(name, ''), email
  `;

  const assignments = await sql`
    select a.id, a.title, a.type, a.status, a.due_at, a.timed, a.created_at,
           t.title as test_title,
           (select count(*)::int from assignment_students ast where ast.assignment_id = a.id) as student_count
    from assignments a
    left join tests t on t.id = a.test_id
    order by a.created_at desc
    limit 100
  `;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tests &amp; assignments</h1>
          <p className="text-sm text-zinc-500">Approve tests, then assign them to students.</p>
        </div>
        <Link href="/admin" className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100">← Admin</Link>
      </div>

      <div className="mt-4"><AdminNav /></div>

      <div className="mt-6"><AssignForm tests={tests as never} students={students as never} /></div>

      <h2 className="mt-8 text-lg font-medium">Tests</h2>
      <div className="mt-3 overflow-hidden rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2">Test</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Size</th>
              <th className="px-4 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {tests.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-zinc-400">No tests yet — run scripts/assemble-tests.mjs.</td></tr>
            )}
            {tests.map((t) => <TestRow key={t.id} test={t as never} />)}
          </tbody>
        </table>
      </div>

      <h2 className="mt-8 text-lg font-medium">Assignments</h2>
      <div className="mt-3 overflow-hidden rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2">Assignment</th>
              <th className="px-4 py-2">Students</th>
              <th className="px-4 py-2">Due</th>
              <th className="px-4 py-2">Mode</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {assignments.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-zinc-400">No assignments yet.</td></tr>
            )}
            {assignments.map((a) => <AssignmentRow key={a.id} a={a as never} />)}
          </tbody>
        </table>
      </div>
    </main>
  );
}
