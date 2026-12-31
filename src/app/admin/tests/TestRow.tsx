"use client";

import Link from "next/link";
import { useTransition } from "react";
import { setTestStatusAction } from "./actions";

type Test = {
  id: string;
  title: string;
  status: string;
  is_full_length: boolean;
  modules: number;
  questions: number;
};

const statusStyle: Record<string, string> = {
  draft: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  archived: "bg-zinc-200 text-zinc-600",
};

export default function TestRow({ test }: { test: Test }) {
  const [pending, startTransition] = useTransition();

  function act(status: "approved" | "archived" | "draft") {
    startTransition(async () => {
      await setTestStatusAction(test.id, status);
    });
  }

  return (
    <tr className="align-top hover:bg-zinc-50">
      <td className="px-4 py-2 font-medium">{test.title}</td>
      <td className="px-4 py-2">
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyle[test.status] ?? ""}`}>
          {test.status}
        </span>
      </td>
      <td className="px-4 py-2 text-xs text-zinc-600">
        {test.modules} modules · {test.questions} questions
        {test.is_full_length ? " · full-length" : ""}
      </td>
      <td className="px-4 py-2 text-right">
        <div className="flex justify-end gap-1.5">
          {test.status !== "approved" && (
            <button disabled={pending} onClick={() => act("approved")} className="rounded border border-emerald-300 px-2 py-1 text-xs text-emerald-700 hover:bg-emerald-50">Approve</button>
          )}
          {test.status !== "archived" && (
            <button disabled={pending} onClick={() => act("archived")} className="rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-50">Archive</button>
          )}
          {test.status !== "draft" && (
            <button disabled={pending} onClick={() => act("draft")} className="rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-50">→draft</button>
          )}
          <Link href={`/admin/preview?test=${test.id}`} className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-50">Preview</Link>
        </div>
      </td>
    </tr>
  );
}
