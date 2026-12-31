import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { TAXONOMY, SECTIONS, DIFFICULTIES, type Section } from "@/lib/taxonomy";
import PreviewRunner, { type PreviewQuestion } from "./PreviewRunner";

export const metadata = { title: "Preview — Admin" };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const Q_COLS = `q.id, q.section, q.domain, q.skill, q.difficulty, q.stimulus_type,
  q.stimulus, q.stem, q.answer_type, q.choices, q.correct_answer,
  q.accepted_answers, q.explanation`;

export default async function PreviewPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sp = await searchParams;
  const testId = one(sp.test);
  const modulePos = parseInt(one(sp.module), 10);

  let title = "Question bank preview";
  let backHref = "/admin/questions";
  let backLabel = "← Question bank";
  let questions: PreviewQuestion[] = [];
  let moduleTabs: { position: number; label: string; count: number }[] = [];
  let activeModulePos: number | null = null;

  const filters = {
    section: one(sp.section),
    domain: one(sp.domain),
    skill: one(sp.skill),
    difficulty: one(sp.difficulty),
  };

  if (testId) {
    const [test] = await sql`select id, title from tests where id = ${testId}`;
    if (test) {
      backHref = "/admin/tests";
      backLabel = "← Tests";
      const modules = await sql`
        select id, section, module_number, position, question_count
        from test_modules where test_id = ${test.id} order by position
      `;
      moduleTabs = modules.map((m) => ({
        position: m.position,
        label: `${m.section === "rw" ? "RW" : "Math"} M${m.module_number}`,
        count: m.question_count,
      }));
      const mod = modules.find((m) => m.position === (modulePos || modules[0]?.position)) ?? modules[0];
      if (mod) {
        activeModulePos = mod.position;
        const rows = await sql`
          select ${sql.unsafe(Q_COLS)}
          from test_items ti join questions q on q.id = ti.question_id
          where ti.module_id = ${mod.id}
          order by ti.position
        `;
        questions = rows as unknown as PreviewQuestion[];
        title = `${test.title} — ${mod.section === "rw" ? "Reading & Writing" : "Math"} Module ${mod.module_number}`;
      }
    }
  } else {
    const rows = await sql`
      select ${sql.unsafe(Q_COLS)}
      from questions q
      where q.test_ref is null
        and (${filters.section === ""} or section = ${filters.section || ""})
        and (${filters.domain === ""} or domain = ${filters.domain || ""})
        and (${filters.skill === ""} or skill = ${filters.skill || ""})
        and (${filters.difficulty === ""} or difficulty = ${parseInt(filters.difficulty) || 0})
      order by section, domain, skill, difficulty, created_at
      limit 200
    `;
    questions = rows as unknown as PreviewQuestion[];
  }

  const domains = filters.section && filters.section in TAXONOMY
    ? Object.keys(TAXONOMY[filters.section as Section])
    : [];
  const skills = filters.domain && filters.section in TAXONOMY
    ? ((TAXONOMY[filters.section as Section] as Record<string, readonly string[]>)[filters.domain] ?? [])
    : [];

  const input = "rounded-md border border-zinc-300 px-2 py-1.5 text-sm";

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Preview questions</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Student view — answer each question and hit <span className="font-medium">Check answer</span> to reveal the key and explanation.
      </p>

      {moduleTabs.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {moduleTabs.map((m) => (
            <Link
              key={m.position}
              href={`/admin/preview?test=${testId}&module=${m.position}`}
              className={`rounded-md border px-3 py-1.5 text-sm ${
                m.position === activeModulePos
                  ? "border-zinc-900 bg-zinc-900 font-medium text-white"
                  : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              {m.label} <span className="text-xs opacity-70">({m.count})</span>
            </Link>
          ))}
        </div>
      )}

      {!testId && (
        <form className="mt-4 flex flex-wrap items-end gap-3 rounded-lg border border-zinc-200 bg-white p-4">
          <label className="text-xs text-zinc-500">Section
            <select name="section" defaultValue={filters.section} className={`mt-1 block ${input}`}>
              <option value="">All</option>
              {SECTIONS.map((s) => <option key={s} value={s}>{s === "rw" ? "Reading & Writing" : "Math"}</option>)}
            </select>
          </label>
          <label className="text-xs text-zinc-500">Domain
            <select name="domain" defaultValue={filters.domain} className={`mt-1 block ${input}`}>
              <option value="">All</option>
              {domains.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className="text-xs text-zinc-500">Skill
            <select name="skill" defaultValue={filters.skill} className={`mt-1 block ${input}`}>
              <option value="">All</option>
              {skills.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="text-xs text-zinc-500">Difficulty
            <select name="difficulty" defaultValue={filters.difficulty} className={`mt-1 block ${input}`}>
              <option value="">All</option>
              {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <button className="rounded-md bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white">Filter</button>
          <Link href="/admin/tests" className="ml-auto text-xs text-zinc-500 hover:underline">Preview a full test instead →</Link>
        </form>
      )}

      <div className="mt-4">
        {questions.length === 0 ? (
          <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
            No questions found.
          </div>
        ) : (
          <>
            <PreviewRunner
              title={title}
              questions={questions}
              backHref={backHref}
              backLabel={backLabel}
            />
            {!testId && questions.length === 200 && (
              <p className="mt-2 text-xs text-zinc-500">Showing first 200 — narrow filters to see more.</p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
