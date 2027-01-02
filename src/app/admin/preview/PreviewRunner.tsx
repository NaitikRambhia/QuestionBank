"use client";

import { useState } from "react";
import Link from "next/link";
import { numericAnswerMatches } from "@/lib/answers";
import MathText from "@/components/MathText";

type Stimulus = { body?: string; columns?: string[]; rows?: string[][] } | null;
type Explanation = { solution?: string; wrong?: Record<string, string> } | null;

export type PreviewQuestion = {
  id: string;
  section: string;
  domain: string;
  skill: string;
  difficulty: number;
  stimulus_type: string;
  stimulus: Stimulus;
  stem: string;
  answer_type: string;
  choices: string[] | null;
  correct_answer: string;
  accepted_answers: string[] | null;
  explanation: Explanation;
};

const LETTERS = ["A", "B", "C", "D"];

function StimulusView({ q }: { q: PreviewQuestion }) {
  if (!q.stimulus) return null;
  if (q.stimulus_type === "table" && q.stimulus.columns) {
    return (
      <div className="mb-4">
        {q.stimulus.body && <p className="mb-2 text-sm text-zinc-700"><MathText text={q.stimulus.body} /></p>}
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              {q.stimulus.columns.map((c, i) => (
                <th key={i} className="border border-zinc-300 bg-zinc-50 px-3 py-1.5 text-left font-medium text-zinc-700"><MathText text={c} /></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(q.stimulus.rows ?? []).map((r, i) => (
              <tr key={i}>
                {r.map((cell, j) => (
                  <td key={j} className="border border-zinc-300 px-3 py-1.5 text-zinc-700"><MathText text={cell} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (q.stimulus.body) {
    return <div className="mb-4 rounded-md bg-zinc-50 p-4 text-sm leading-6 text-zinc-800"><MathText text={q.stimulus.body} className="whitespace-pre-wrap" /></div>;
  }
  return null;
}

export default function PreviewRunner({
  title,
  questions,
  backHref,
  backLabel,
}: {
  title: string;
  questions: PreviewQuestion[];
  backHref: string;
  backLabel: string;
}) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [spr, setSpr] = useState("");
  const [checked, setChecked] = useState(false);

  if (idx >= questions.length) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center">
        <p className="text-lg font-medium">Finished all {questions.length} questions.</p>
        <Link href={backHref} className="mt-4 inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white">
          {backLabel}
        </Link>
      </div>
    );
  }

  const q = questions[idx];
  const isMc = q.answer_type === "mc";
  const canCheck = isMc ? picked !== null : spr.trim() !== "";
  const isCorrect =
    checked &&
    (isMc
      ? picked === q.correct_answer
      : numericAnswerMatches(spr, q.accepted_answers ?? [q.correct_answer]));

  function next() {
    setIdx(idx + 1);
    setPicked(null);
    setSpr("");
    setChecked(false);
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-white">
      <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3">
        <div>
          <div className="text-sm font-medium">{title}</div>
          <div className="text-xs text-zinc-500">
            Question {idx + 1} of {questions.length} · {q.section === "rw" ? "Reading & Writing" : "Math"} · {q.domain} · {q.skill} · Difficulty {q.difficulty}
          </div>
        </div>
        <Link href={backHref} className="text-xs text-zinc-500 hover:underline">{backLabel}</Link>
      </div>

      <div className="px-5 py-4">
        <StimulusView q={q} />
        <p className="text-[15px] leading-7 text-zinc-900"><MathText text={q.stem} /></p>

        {isMc && q.choices && (
          <div className="mt-4 space-y-2">
            {LETTERS.map((letter, i) => {
              const isPicked = picked === letter;
              const isAnswer = letter === q.correct_answer;
              let cls = "border-zinc-200 bg-white hover:border-zinc-400";
              if (checked && isAnswer) cls = "border-emerald-400 bg-emerald-50";
              else if (checked && isPicked && !isAnswer) cls = "border-red-400 bg-red-50";
              else if (isPicked) cls = "border-zinc-900 bg-zinc-50";
              return (
                <button
                  key={letter}
                  type="button"
                  disabled={checked}
                  onClick={() => setPicked(letter)}
                  className={`flex w-full items-start gap-3 rounded-md border px-4 py-2.5 text-left text-sm transition-colors disabled:cursor-default ${cls}`}
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-zinc-300 text-xs font-medium">
                    {letter}
                  </span>
                  <span className="flex-1"><MathText text={q.choices![i]} /></span>
                  {checked && isAnswer && <span className="text-emerald-600">✓</span>}
                  {checked && isPicked && !isAnswer && <span className="text-red-500">✗</span>}
                </button>
              );
            })}
          </div>
        )}

        {!isMc && (
          <div className="mt-4">
            <input
              value={spr}
              onChange={(e) => setSpr(e.target.value)}
              disabled={checked}
              placeholder="Your answer"
              className="w-48 rounded-md border border-zinc-300 px-3 py-2 font-mono text-sm disabled:bg-zinc-50"
            />
          </div>
        )}

        {checked && (
          <div className="mt-4 space-y-3">
            <div className={`rounded-md px-4 py-2.5 text-sm font-medium ${isCorrect ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
              {isCorrect ? "Correct!" : "Incorrect."}
              {isMc && <> Correct answer: {q.correct_answer}) <MathText text={q.choices?.[LETTERS.indexOf(q.correct_answer)]} /></>}
              {!isMc && <> Correct answer: <span className="font-mono">{q.correct_answer}</span></>}
            </div>
            {q.explanation?.solution && (
              <div className="rounded-md bg-zinc-50 p-4 text-sm leading-6 text-zinc-700">
                <p className="mb-1 font-medium text-zinc-900">Explanation</p>
                <MathText text={q.explanation.solution} className="whitespace-pre-wrap" />
                {q.explanation.wrong && Object.keys(q.explanation.wrong).length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs">
                    {Object.entries(q.explanation.wrong).map(([l, r]) => (
                      <li key={l}><span className="font-medium">{l}:</span> <MathText text={String(r)} /></li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}

        <div className="mt-5 flex items-center gap-3">
          {!checked ? (
            <>
              <button
                type="button"
                disabled={!canCheck}
                onClick={() => setChecked(true)}
                className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
              >
                Check answer
              </button>
              <button type="button" onClick={next} className="text-sm text-zinc-500 hover:underline">
                Skip →
              </button>
            </>
          ) : (
            <button type="button" onClick={next} className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white">
              {idx + 1 === questions.length ? "Finish" : "Next question →"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
