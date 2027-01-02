"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { saveResponseAction, submitModuleAction, attemptStatusAction } from "./actions";
import MathText from "@/components/MathText";

type Saved = { answer: string | null; flagged: boolean; eliminated: string[]; time_ms: number } | null;
type Q = {
  n: number; id: string; stimulus_type: string; stimulus: any;
  stem: string; answer_type: string; choices: string[] | null; section: string; saved: Saved;
};

const LETTERS = ["A", "B", "C", "D"];

function Stimulus({ q }: { q: Q }) {
  const s = q.stimulus;
  if (!s || q.stimulus_type === "none") return null;
  if (q.stimulus_type === "text") {
    return <div className="mb-4 rounded-md border border-zinc-200 bg-white p-4 text-sm leading-6 text-zinc-800"><MathText text={s.body} className="whitespace-pre-wrap" /></div>;
  }
  if (q.stimulus_type === "table" && Array.isArray(s.columns) && Array.isArray(s.rows)) {
    return (
      <div className="mb-4 overflow-x-auto rounded-md border border-zinc-200 bg-white p-3">
        <table className="w-full text-sm">
          <thead><tr>{s.columns.map((c: string, i: number) => <th key={i} className="border-b border-zinc-200 px-3 py-1.5 text-left font-medium"><MathText text={c} /></th>)}</tr></thead>
          <tbody>{s.rows.map((r: string[], i: number) => <tr key={i}>{r.map((c, j) => <td key={j} className="border-b border-zinc-100 px-3 py-1.5"><MathText text={c} /></td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  }
  if (q.stimulus_type === "svg") {
    return <div className="mb-4 rounded-md border border-zinc-200 bg-white p-4" dangerouslySetInnerHTML={{ __html: String(s.svg ?? s.body ?? "") }} />;
  }
  return <div className="mb-4 rounded-md border border-zinc-200 bg-white p-4 text-sm text-zinc-500">[Graph stimulus]</div>;
}

function fmt(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// ---------- calculator ----------
function Calc({ onClose }: { onClose: () => void }) {
  const [expr, setExpr] = useState("");
  const press = (k: string) => setExpr((e) => {
    if (k === "C") return "";
    if (k === "⌫") return e.slice(0, -1);
    if (k === "=") { try { const v = Function(`"use strict"; return (${e.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-")})`)(); return String(Math.round(v * 1e10) / 1e10); } catch { return e; } }
    return e + k;
  });
  const keys = ["7","8","9","÷","4","5","6","×","1","2","3","−","0",".","±","+","√","x²","π","1/x","(",")","%","C","⌫","="];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-72 rounded-xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <input readOnly value={expr} className="mb-3 w-full rounded-md border border-zinc-300 px-3 py-2 text-right font-mono text-lg" />
        <div className="grid grid-cols-6 gap-1.5">
          {keys.map((k) => (
            <button key={k} onClick={() => press(k)} className="rounded-md bg-zinc-100 py-2 text-sm font-medium hover:bg-zinc-200">{k}</button>
          ))}
        </div>
        <button onClick={onClose} className="mt-3 w-full rounded-md bg-zinc-900 py-2 text-sm text-white">Done</button>
      </div>
    </div>
  );
}

export default function Player({ attemptId, moduleLabel, section, questions, deadline, breakUntil, moduleIndex, totalModules }: {
  attemptId: string; moduleLabel: string; section: string; questions: Q[];
  deadline: string | null; breakUntil: string | null; moduleIndex: number; totalModules: number;
}) {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    Object.fromEntries(questions.filter((q) => q.saved?.answer != null && q.saved.answer !== "").map((q) => [q.id, q.saved!.answer!])),
  );
  const [flags, setFlags] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(questions.filter((q) => q.saved?.flagged).map((q) => [q.id, true])),
  );
  const [elim, setElim] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(questions.filter((q) => q.saved?.eliminated?.length).map((q) => [q.id, q.saved!.eliminated])),
  );
  const [timeMs, setTimeMs] = useState<Record<string, number>>(() =>
    Object.fromEntries(questions.map((q) => [q.id, q.saved?.time_ms ?? 0])),
  );
  const [showNav, setShowNav] = useState(false);
  const [showCalc, setShowCalc] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(deadline ? new Date(deadline).getTime() - Date.now() : null);
  const [breakLeft, setBreakLeft] = useState<number | null>(breakUntil && new Date(breakUntil).getTime() > Date.now() ? new Date(breakUntil).getTime() - Date.now() : null);
  const [submitting, setSubmitting] = useState(false);
  const qStart = useRef(Date.now());
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const q = questions[idx];

  // accumulate per-question time
  useEffect(() => {
    qStart.current = Date.now();
    return () => {
      const dt = Date.now() - qStart.current;
      setTimeMs((t) => ({ ...t, [q.id]: (t[q.id] ?? 0) + dt }));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  const persist = useCallback((qid: string, patch?: Partial<{ answer: string | null; flagged: boolean; eliminated: string[]; time_ms: number }>) => {
    const payload = {
      answer: answers[qid] ?? null,
      flagged: !!flags[qid],
      eliminated: elim[qid] ?? [],
      time_ms: timeMs[qid] ?? 0,
      ...patch,
    };
    void saveResponseAction(attemptId, qid, payload);
  }, [answers, flags, elim, timeMs, attemptId]);

  const scheduleSave = useCallback((qid: string) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => persist(qid), 800);
  }, [persist]);

  // flush pending save before leaving question / unmount
  useEffect(() => () => { if (saveTimer.current) { clearTimeout(saveTimer.current); persist(q.id); } }, [q.id, persist]);

  // countdown + auto submit
  useEffect(() => {
    if (breakLeft === null && remaining === null) return;
    const t = setInterval(async () => {
      if (breakLeft !== null) {
        const left = new Date(breakUntil!).getTime() - Date.now();
        setBreakLeft(Math.max(0, left));
        if (left <= 0) { clearInterval(t); router.refresh(); }
        return;
      }
      const left = new Date(deadline!).getTime() - Date.now();
      setRemaining(Math.max(0, left));
      if (left <= 0) {
        clearInterval(t);
        await submitModuleAction(attemptId);
        router.push(`/play/${attemptId}/review`);
        router.refresh();
      }
    }, 500);
    return () => clearInterval(t);
  }, [breakLeft, remaining, breakUntil, deadline, attemptId, router]);

  // safety poll: if server says submitted (e.g. deadline hit while idle), go to review
  useEffect(() => {
    const t = setInterval(async () => {
      const res = await attemptStatusAction(attemptId);
      if (res.ok && res.status === "submitted") router.push(`/play/${attemptId}/review`);
    }, 15000);
    return () => clearInterval(t);
  }, [attemptId, router]);

  const setAnswer = (val: string) => {
    setAnswers((a) => ({ ...a, [q.id]: val }));
    scheduleSave(q.id);
  };
  const toggleFlag = () => {
    setFlags((f) => ({ ...f, [q.id]: !f[q.id] }));
    scheduleSave(q.id);
  };
  const toggleElim = (letter: string) => {
    setElim((e) => {
      const cur = e[q.id] ?? [];
      const next = cur.includes(letter) ? cur.filter((x) => x !== letter) : [...cur, letter];
      setTimeout(() => persist(q.id, { eliminated: next }), 0);
      return { ...e, [q.id]: next };
    });
  };

  const go = (n: number) => {
    if (n >= 1 && n <= questions.length) { setIdx(n - 1); setShowNav(false); }
  };

  const submitModule = async () => {
    setSubmitting(true);
    // flush current question
    persist(q.id);
    await submitModuleAction(attemptId);
    router.push(`/play/${attemptId}/review`);
    router.refresh();
  };

  const answeredCount = useMemo(() => questions.filter((x) => answers[x.id]).length, [questions, answers]);
  const flaggedCount = useMemo(() => questions.filter((x) => flags[x.id]).length, [questions, flags]);

  if (breakLeft !== null) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4">
        <h1 className="text-xl font-semibold">Break</h1>
        <p className="mt-2 text-zinc-600">The Math section starts after your break. The timer for Module {moduleIndex + 1} is already running.</p>
        <p className="mt-6 font-mono text-4xl">{fmt(breakLeft)}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2">
          <div className="text-sm font-medium">{moduleLabel} <span className="text-zinc-400">({moduleIndex + 1}/{totalModules})</span></div>
          <div className={`font-mono text-lg font-semibold ${remaining !== null && remaining < 60000 ? "text-red-600" : ""}`}>
            {remaining !== null ? fmt(remaining) : "Untimed"}
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-5xl flex-1 gap-6 px-4 py-6">
        <main className="min-w-0 flex-1">
          <Stimulus q={q} />
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">Question {q.n} of {questions.length}{q.section === "math" ? " · Math" : ""}</p>
          <h2 className="mt-2 text-base font-medium leading-7"><MathText text={q.stem} /></h2>

          {q.answer_type === "mc" ? (
            <div className="mt-4 space-y-2">
              {LETTERS.map((l, i) => {
                const eliminated = (elim[q.id] ?? []).includes(l);
                const selected = answers[q.id] === l;
                return (
                  <div key={l} className={`flex items-center gap-3 rounded-lg border px-4 py-3 ${selected ? "border-zinc-900 bg-zinc-900 text-white" : eliminated ? "border-zinc-200 bg-zinc-50 text-zinc-400 line-through" : "border-zinc-200 bg-white"}`}>
                    <button
                      onClick={() => !eliminated && setAnswer(l)}
                      className="flex-1 text-left text-sm font-medium"
                    >{l}) <MathText text={q.choices?.[i]} /></button>
                    <button
                      onClick={() => toggleElim(l)}
                      title={eliminated ? "Restore choice" : "Eliminate choice"}
                      className={`rounded px-2 py-1 text-xs ${eliminated ? "bg-zinc-300" : "bg-zinc-100 hover:bg-zinc-200"}`}
                    >{eliminated ? "↩" : "⊘"}</button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-4">
              <label className="mb-1 block text-xs font-medium text-zinc-500">Your answer (fraction, decimal, or integer)</label>
              <input
                value={answers[q.id] ?? ""}
                onChange={(e) => setAnswer(e.target.value)}
                inputMode="decimal"
                placeholder="e.g. 17, 3/4, .5"
                className="w-48 rounded-md border border-zinc-300 px-3 py-2 font-mono text-sm outline-none focus:border-zinc-500"
              />
            </div>
          )}

          <div className="mt-6 flex items-center gap-3">
            <button onClick={() => go(idx - 1)} disabled={idx === 0} className="rounded-md border border-zinc-300 px-4 py-2 text-sm disabled:opacity-40">← Back</button>
            <button onClick={() => go(idx + 1)} disabled={idx === questions.length - 1} className="rounded-md border border-zinc-300 px-4 py-2 text-sm disabled:opacity-40">Next →</button>
            <button onClick={toggleFlag} className={`rounded-md border px-4 py-2 text-sm ${flags[q.id] ? "border-amber-400 bg-amber-50 text-amber-800" : "border-zinc-300"}`}>
              {flags[q.id] ? "⚑ Flagged" : "⚑ Flag"}
            </button>
            {section === "math" && (
              <button onClick={() => setShowCalc(true)} className="rounded-md border border-zinc-300 px-4 py-2 text-sm">Calculator</button>
            )}
            <div className="flex-1" />
            <button onClick={() => setShowNav(true)} className="rounded-md border border-zinc-300 px-4 py-2 text-sm lg:hidden">Navigator</button>
          </div>
        </main>

        <aside className="hidden w-48 shrink-0 lg:block">
          <div className="rounded-lg border border-zinc-200 bg-white p-3">
            <div className="mb-2 flex justify-between text-xs text-zinc-500">
              <span>{answeredCount} answered</span><span>{flaggedCount} flagged</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {questions.map((x, i) => {
                const answered = !!answers[x.id];
                const fl = !!flags[x.id];
                return (
                  <button
                    key={x.id}
                    onClick={() => go(i + 1)}
                    className={`rounded border py-1.5 text-xs ${i === idx ? "border-zinc-900 bg-zinc-900 text-white" : answered ? "border-emerald-300 bg-emerald-50" : "border-zinc-200 bg-white"} ${fl ? "ring-2 ring-amber-400" : ""}`}
                  >{x.n}</button>
                );
              })}
            </div>
            <button onClick={submitModule} disabled={submitting} className="mt-4 w-full rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">
              {submitting ? "Submitting…" : "Submit module"}
            </button>
            <p className="mt-2 text-center text-xs text-zinc-400">{moduleIndex + 1} of {totalModules} modules</p>
          </div>
        </aside>
      </div>

      {showNav && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 lg:hidden" onClick={() => setShowNav(false)}>
          <div className="w-full max-w-md rounded-xl bg-white p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex justify-between text-sm"><span>{answeredCount} answered</span><span>{flaggedCount} flagged</span></div>
            <div className="grid grid-cols-8 gap-1.5">
              {questions.map((x, i) => (
                <button key={x.id} onClick={() => go(i + 1)} className={`rounded border py-2 text-xs ${i === idx ? "border-zinc-900 bg-zinc-900 text-white" : answers[x.id] ? "border-emerald-300 bg-emerald-50" : "border-zinc-200"} ${flags[x.id] ? "ring-2 ring-amber-400" : ""}`}>{x.n}</button>
              ))}
            </div>
            <button onClick={submitModule} disabled={submitting} className="mt-4 w-full rounded-md bg-zinc-900 py-2.5 text-sm font-medium text-white">Submit module</button>
          </div>
        </div>
      )}

      {showCalc && <Calc onClose={() => setShowCalc(false)} />}
    </div>
  );
}
