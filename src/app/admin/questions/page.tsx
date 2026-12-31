import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { TAXONOMY, SECTIONS, DIFFICULTIES, STATUSES } from "@/lib/taxonomy";
import QuestionRow from "./QuestionRow";
import AdminNav from "../nav";

export const metadata = { title: "Question bank — Admin" };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function QuestionsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sp = await searchParams;
  const section = one(sp.section);
  const domain = one(sp.domain);
  const skill = one(sp.skill);
  const difficulty = one(sp.difficulty);
  const status = one(sp.status) || "all";

  const rows = await sql`
    select id, section, domain, skill, difficulty, status, answer_type, stem, stimulus_type
    from questions
    where (${section === ""} or section = ${section || ""})
      and (${domain === ""} or domain = ${domain || ""})
      and (${skill === ""} or skill = ${skill || ""})
      and (${difficulty === ""} or difficulty = ${parseInt(difficulty) || 0})
      and (${status === "all"} or status = ${status})
    order by section, domain, skill, difficulty, created_at
    limit 200
  `;

  const domains = section && section in TAXONOMY
    ? Object.keys(TAXONOMY[section as keyof typeof TAXONOMY])
    : [];
  const skills = domain && section in TAXONOMY
    ? ((TAXONOMY[section as keyof typeof TAXONOMY] as Record<string, readonly string[]>)[domain] ?? [])
    : [];

  const counts = await sql`select status, count(*)::int c from questions group by status`;
  const countMap = Object.fromEntries(counts.map((c) => [c.status, c.c]));

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Question bank</h1>
          <p className="text-sm text-zinc-500">
            {countMap.draft ?? 0} draft · {countMap.approved ?? 0} approved · {countMap.archived ?? 0} archived
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/preview" className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100">Preview</Link>
          <Link href="/admin/questions/import" className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100">Import JSON</Link>
          <Link href="/admin/questions/new" className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white">New question</Link>
        </div>
      </div>

      <div className="mt-4"><AdminNav /></div>

      <form className="mt-6 flex flex-wrap items-end gap-3 rounded-lg border border-zinc-200 bg-white p-4">
        <label className="text-xs text-zinc-500">Section
          <select name="section" defaultValue={section} className="mt-1 block rounded-md border border-zinc-300 px-2 py-1.5 text-sm">
            <option value="">All</option>
            {SECTIONS.map((s) => <option key={s} value={s}>{s === "rw" ? "Reading & Writing" : "Math"}</option>)}
          </select>
        </label>
        <label className="text-xs text-zinc-500">Domain
          <select name="domain" defaultValue={domain} className="mt-1 block rounded-md border border-zinc-300 px-2 py-1.5 text-sm">
            <option value="">All</option>
            {domains.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className="text-xs text-zinc-500">Skill
          <select name="skill" defaultValue={skill} className="mt-1 block rounded-md border border-zinc-300 px-2 py-1.5 text-sm">
            <option value="">All</option>
            {skills.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="text-xs text-zinc-500">Difficulty
          <select name="difficulty" defaultValue={difficulty} className="mt-1 block rounded-md border border-zinc-300 px-2 py-1.5 text-sm">
            <option value="">All</option>
            {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className="text-xs text-zinc-500">Status
          <select name="status" defaultValue={status} className="mt-1 block rounded-md border border-zinc-300 px-2 py-1.5 text-sm">
            <option value="all">All</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <button className="rounded-md bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white">Filter</button>
      </form>

      <div className="mt-4 overflow-hidden rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2">Question</th>
              <th className="px-4 py-2">Section</th>
              <th className="px-4 py-2">Domain › Skill</th>
              <th className="px-4 py-2">Diff</th>
              <th className="px-4 py-2">Type</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {rows.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-zinc-400">No questions match.</td></tr>
            )}
            {rows.map((q) => (
              <QuestionRow key={q.id} q={q as never} />
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 200 && <p className="mt-2 text-xs text-zinc-500">Showing first 200 — narrow filters to see more.</p>}
    </main>
  );
}
