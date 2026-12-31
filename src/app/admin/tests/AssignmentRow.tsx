"use client";

import { useState, useTransition } from "react";
import { setAssignmentStatusAction, deleteAssignmentAction } from "./actions";

type Assignment = {
  id: string;
  title: string;
  test_title: string | null;
  student_count: number;
  due_at: string | null;
  timed: boolean;
  status: string;
  created_at: string;
};

const statusStyle: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-800",
  closed: "bg-zinc-200 text-zinc-600",
};

export default function AssignmentRow({ a }: { a: Assignment }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function act(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (res && !res.ok) setError(res.error ?? "Action failed.");
    });
  }

  return (
    <tr className="align-top hover:bg-zinc-50">
      <td className="px-4 py-2">
        <div className="font-medium">{a.test_title ?? a.title}</div>
        <div className="text-xs text-zinc-500">{a.title}</div>
        {error && <div className="mt-1 text-xs text-red-600">{error}</div>}
      </td>
      <td className="px-4 py-2 text-center">{a.student_count}</td>
      <td className="px-4 py-2 text-xs text-zinc-600">
        {a.due_at ? new Date(a.due_at).toLocaleString() : "—"}
      </td>
      <td className="px-4 py-2 text-xs text-zinc-600">{a.timed ? "Timed" : "Untimed"}</td>
      <td className="px-4 py-2">
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyle[a.status] ?? ""}`}>{a.status}</span>
      </td>
      <td className="px-4 py-2 text-right">
        <div className="flex justify-end gap-1.5">
          {a.status === "active" ? (
            <button disabled={pending} onClick={() => act(() => setAssignmentStatusAction(a.id, "closed"))} className="rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-50">Close</button>
          ) : (
            <button disabled={pending} onClick={() => act(() => setAssignmentStatusAction(a.id, "active"))} className="rounded border border-emerald-300 px-2 py-1 text-xs text-emerald-700 hover:bg-emerald-50">Reopen</button>
          )}
          <button
            disabled={pending}
            onClick={() => {
              if (window.confirm("Delete this assignment?")) act(() => deleteAssignmentAction(a.id));
            }}
            className="rounded border border-red-300 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}
