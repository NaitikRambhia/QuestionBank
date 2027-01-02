"use client";

import Link from "next/link";
import { useTransition } from "react";
import { setQuestionStatusAction } from "./actions";
import MathText from "@/components/MathText";

type Q = {
  id: string;
  section: string;
  domain: string;
  skill: string;
  difficulty: number;
  status: string;
  answer_type: string;
  stem: string;
  stimulus_type: string;
};

const statusStyle: Record<string, string> = {
  draft: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  archived: "bg-zinc-200 text-zinc-600",
};

export default function QuestionRow({ q }: { q: Q }) {
  const [pending, startTransition] = useTransition();

 function act(status: "approved" | "archived" | "draft") {
    startTransition(async () => {
      await setQuestionStatusAction(q.id, status);
    });
  }

  return (
    <tr className="align-top hover:bg-zinc-50">
      <td className="max-w-md px-4 py-2">
        <Link href={`/admin/questions/${q.id}`} className="font-medium text-zinc-900 hover:underline">
          <MathText text={q.stem.length > 140 ? q.stem.slice(0, 140) + "…" : q.stem} className="font-medium text-zinc-900" />
        </Link>
        {q.stimulus_type !== "none" && (
          <span className="ml-2 rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-500">{q.stimulus_type}</span>
        )}
      </td>
      <td className="px-4 py-2 text-xs uppercase text-zinc-600">{q.section}</td>
      <td className="px-4 py-2 text-xs text-zinc-600">
        {q.domain}<br /><span className="text-zinc-400">{q.skill}</span>
      </td>
      <td className="px-4 py-2 text-center">{q.difficulty}</td>
      <td className="px-4 py-2 text-xs uppercase text-zinc-600">{q.answer_type}</td>
      <td className="px-4 py-2">
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyle[q.status] ?? ""}`}>{q.status}</span>
      </td>
      <td className="px-4 py-2 text-right">
        <div className="flex justify-end gap-1.5">
          {q.status !== "approved" && (
            <button disabled={pending} onClick={() => act("approved")} className="rounded border border-emerald-300 px-2 py-1 text-xs text-emerald-700 hover:bg-emerald-50">Approve</button>
          )}
          {q.status === "draft" && (
            <button disabled={pending} onClick={() => act("archived")} className="rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-50">Archive</button>
          )}
          {q.status !== "draft" && (
            <button disabled={pending} onClick={() => act("draft")} className="rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-50">→draft</button>
          )}
          <Link href={`/admin/questions/${q.id}`} className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-50">Edit</Link>
        </div>
      </td>
    </tr>
  );
}
