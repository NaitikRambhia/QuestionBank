"use client";

import { useActionState, useRef } from "react";
import type { QResult } from "../actions";

export default function ImportForm({ action }: { action: (prev: QResult | null, fd: FormData) => Promise<QResult> }) {
  const [state, formAction, pending] = useActionState<QResult | null, FormData>(action, null);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-4">
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        className="text-sm"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const text = await f.text();
          const ta = document.getElementById("import-json") as HTMLTextAreaElement | null;
          if (ta) ta.value = text;
        }}
      />
      <form
        action={formAction}
        className="space-y-3"
      >
        <textarea
          id="import-json"
          name="json"
          rows={16}
          required
          className="w-full rounded-md border border-zinc-300 px-3 py-2 font-mono text-xs outline-none focus:border-zinc-500"
          placeholder='[{"section":"rw","domain":"Craft and Structure","skill":"Words in Context", ...}]'
        />
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state?.ok && <p className="text-sm text-emerald-700">Import complete — all items are drafts.</p>}
        <button disabled={pending} className="rounded-md bg-zinc-900 px-5 py-2 text-sm font-medium text-white disabled:opacity-50">
          {pending ? "Importing…" : "Import as drafts"}
        </button>
      </form>
    </div>
  );
}
