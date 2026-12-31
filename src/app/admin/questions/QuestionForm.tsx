"use client";

import { useActionState, useState } from "react";
import { TAXONOMY, SECTIONS, DIFFICULTIES, STIMULUS_TYPES, type Section } from "@/lib/taxonomy";
import type { QResult } from "./actions";

export type QuestionData = {
  id?: string;
  section: string;
  domain: string;
  skill: string;
  difficulty: number;
  stimulus_type: string;
  stimulus: { body?: string } & Record<string, unknown> | null;
  stem: string;
  answer_type: string;
  choices: string[] | null;
  correct_answer: string;
  accepted_answers: string[] | null;
  explanation: { solution?: string; wrong?: Record<string, string> };
  status: string;
};

type Action = (prev: QResult | null, fd: FormData) => Promise<QResult>;

const input = "w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500";
const label = "block text-xs font-medium text-zinc-600 mb-1";

export default function QuestionForm({
  initial,
  action,
  submitLabel,
}: {
  initial?: QuestionData;
  action: Action;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState<QResult | null, FormData>(action, null);
  const [section, setSection] = useState(initial?.section ?? "rw");
  const [domain, setDomain] = useState(initial?.domain ?? "");
  const [skill, setSkill] = useState(initial?.skill ?? "");
  const [answerType, setAnswerType] = useState(initial?.answer_type ?? "mc");
  const [stimType, setStimType] = useState(initial?.stimulus_type ?? "none");

  const domains = Object.keys(TAXONOMY[section as Section] ?? {});
  const skills = domain ? ((TAXONOMY[section as Section] as Record<string, readonly string[]>)[domain] ?? []) : [];

  const stimBody = initial?.stimulus?.body ?? "";
  const stimJson = initial?.stimulus && !initial.stimulus.body
    ? JSON.stringify(initial.stimulus, null, 2)
    : "";
  const choices = initial?.choices ?? ["", "", "", ""];
  const wrong = initial?.explanation?.wrong ?? {};
  const letters = ["A", "B", "C", "D"];

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Saved.</p>}

      <div className="grid gap-4 rounded-lg border border-zinc-200 bg-white p-4 sm:grid-cols-4">
        <div>
          <label className={label}>Section</label>
          <select name="section" value={section} onChange={(e) => { setSection(e.target.value); setDomain(""); }} className={input}>
            {SECTIONS.map((s) => <option key={s} value={s}>{s === "rw" ? "Reading & Writing" : "Math"}</option>)}
          </select>
        </div>
        <div>
          <label className={label}>Domain</label>
          <select name="domain" value={domain} onChange={(e) => { setDomain(e.target.value); setSkill(""); }} className={input} required>
            <option value="">Select…</option>
            {domains.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className={label}>Skill</label>
          <select name="skill" value={skill} onChange={(e) => setSkill(e.target.value)} className={input} required>
            <option value="">Select…</option>
            {skills.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className={label}>Difficulty</label>
          <select name="difficulty" defaultValue={initial?.difficulty ?? 2} className={input}>
            {DIFFICULTIES.map((d) => <option key={d} value={d}>{d} {d === 1 ? "(easy)" : d === 2 ? "(medium)" : "(hard)"}</option>)}
          </select>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label}>Stimulus type</label>
            <select name="stimulus_type" value={stimType} onChange={(e) => setStimType(e.target.value)} className={input}>
              {STIMULUS_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className={label}>Answer type</label>
            <select name="answer_type" value={answerType} onChange={(e) => setAnswerType(e.target.value)} className={input}>
              <option value="mc">Multiple choice</option>
              <option value="spr">Numeric (typed)</option>
            </select>
          </div>
        </div>

        {stimType === "text" && (
          <div className="mt-4">
            <label className={label}>Passage / stimulus text</label>
            <textarea name="stimulus_body" rows={8} defaultValue={stimBody} className={input} placeholder="The passage students read…" />
          </div>
        )}
        {stimType !== "none" && stimType !== "text" && (
          <div className="mt-4">
            <label className={label}>Stimulus ({stimType}) — JSON</label>
            <textarea name="stimulus_json" rows={6} defaultValue={stimJson} className={`${input} font-mono text-xs`} placeholder='{"columns": [...], "rows": [[...]]}' />
            <p className="mt-1 text-xs text-zinc-400">
              {stimType === "table" && 'Format: {"columns": ["A","B"], "rows": [["1","2"]]}'}
              {stimType === "svg" && "Paste raw SVG markup."}
              {stimType === "graph" && "Graph spec JSON (axes, series) — coming soon."}
            </p>
          </div>
        )}

        <div className="mt-4">
          <label className={label}>Question stem</label>
          <textarea name="stem" rows={3} required defaultValue={initial?.stem ?? ""} className={input} placeholder="What is asked…" />
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-4">
        <label className={label}>Correct answer</label>
        <div className="flex items-center gap-3">
          {answerType === "mc" ? (
            <select name="correct_answer" defaultValue={initial?.correct_answer ?? ""} className={`${input} max-w-40`} required>
              <option value="">—</option>
              {letters.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          ) : (
            <input name="correct_answer" defaultValue={initial?.correct_answer ?? ""} className={`${input} max-w-40`} placeholder="e.g. 17 or 3/4" required />
          )}
          {answerType === "spr" && (
            <div className="flex-1">
              <label className="mb-1 block text-xs text-zinc-500">All accepted forms (comma-separated)</label>
              <input name="accepted_answers" defaultValue={initial?.accepted_answers?.join(", ") ?? ""} className={input} placeholder="17, 17.0" />
            </div>
          )}
        </div>

        {answerType === "mc" && (
          <div className="mt-4 space-y-3">
            <label className={label}>Choices</label>
            {letters.map((l) => (
              <div key={l} className="grid gap-2 sm:grid-cols-[2rem_1fr]">
                <span className="pt-2 text-sm font-medium text-zinc-500">{l})</span>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input name={`choice_${l}`} defaultValue={choices[letters.indexOf(l)] ?? ""} className={input} placeholder={`Choice ${l}`} />
                  <input name={`wrong_${l}`} defaultValue={wrong[l] ?? ""} className={input} placeholder={l === initial?.correct_answer ? "(correct — no rationale needed)" : `Why ${l} is wrong`} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-4">
        <label className={label}>Explanation — worked solution</label>
        <textarea name="explanation_solution" rows={4} defaultValue={initial?.explanation?.solution ?? ""} className={input} placeholder="Step-by-step solution shown after submission…" />
      </div>

      <div className="flex items-center gap-3">
        <select name="status" defaultValue={initial?.status ?? "approved"} className={`${input} max-w-40`}>
          <option value="draft">Draft</option>
          <option value="approved">Approved</option>
          <option value="archived">Archived</option>
        </select>
        <button disabled={pending} className="rounded-md bg-zinc-900 px-5 py-2 text-sm font-medium text-white disabled:opacity-50">
          {pending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
