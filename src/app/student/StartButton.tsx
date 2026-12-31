"use client";

import { useState, useTransition } from "react";
import { startAssignmentAction } from "./actions";

export default function StartButton({ assignmentId, label }: { assignmentId: string; label: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await startAssignmentAction(assignmentId);
            if (res && !res.ok) setError(res.error ?? "Could not start.");
          })
        }
        className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Starting…" : label}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}
