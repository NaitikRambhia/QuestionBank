"use client";

import { useActionState, useEffect, useRef } from "react";
import { createAssignmentAction, type TResult } from "./actions";

type TestOpt = { id: string; title: string; status: string };
type StudentOpt = { id: string; name: string; email: string };

const input = "rounded-md border border-zinc-300 px-3 py-2 text-sm";

export default function AssignForm({ tests, students }: { tests: TestOpt[]; students: StudentOpt[] }) {
  const [state, formAction, pending] = useActionState<TResult | null, FormData>(createAssignmentAction, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  const assignable = tests.filter((t) => t.status !== "archived");

  return (
    <form ref={formRef} action={formAction} className="rounded-lg border border-zinc-200 bg-white p-4">
      <h3 className="text-sm font-medium">Assign a practice test</h3>
      <p className="mt-1 text-xs text-zinc-500">
        Students see this on their dashboard and can start it once. Untimed assignments have no clock.
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-zinc-500">Test
          <select name="test_id" required className={`mt-1 block w-full ${input}`}>
            <option value="">Choose a test…</option>
            {assignable.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}{t.status === "draft" ? " (draft)" : ""}
              </option>
            ))}
          </select>
        </label>
        <div className="text-xs text-zinc-500">
          Due date (optional)
          <input name="due_at" type="datetime-local" className={`mt-1 block w-full ${input}`} />
        </div>
      </div>

      <fieldset className="mt-3">
        <legend className="text-xs text-zinc-500">Students</legend>
        <div className="mt-1 grid max-h-40 gap-1 overflow-y-auto rounded-md border border-zinc-200 p-2 sm:grid-cols-2">
          {students.length === 0 && <p className="text-xs text-zinc-400">No active students.</p>}
          {students.map((s) => (
            <label key={s.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="student_ids" value={s.id} className="rounded border-zinc-300" />
              <span>{s.name || s.email}</span>
              {s.name && <span className="text-xs text-zinc-400">{s.email}</span>}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" name="timed" defaultChecked className="rounded border-zinc-300" />
        Timed (use the module time limits)
      </label>
      <label className="mt-2 flex items-center gap-2 text-sm">
        <input type="checkbox" name="show_explanations" defaultChecked className="rounded border-zinc-300" />
        Show answer explanations in the review (uncheck for right/wrong only)
      </label>

      {state?.error && <p className="mt-2 text-sm text-red-600">{state.error}</p>}
      {state?.ok && <p className="mt-2 text-sm text-emerald-700">Assignment created.</p>}

      <button disabled={pending} className="mt-3 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
        {pending ? "Assigning…" : "Assign test"}
      </button>
    </form>
  );
}
