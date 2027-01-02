"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { createStudentAction, resendInviteAction, setStudentStatusAction, type ActionResult } from "@/app/actions";

type Student = {
  id: string;
  email: string;
  name: string;
  status: string;
  extra_time_sec: number;
  has_password: boolean;
  created_at: string;
  last_login_at: string | null;
};

export default function StudentManager({ students }: { students: Student[] }) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    createStudentAction,
    null
  );
  const [copied, setCopied] = useState<string | null>(null);
  const [pendingId, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className="mt-4 space-y-6">
      <form action={formAction} className="rounded-lg border border-zinc-200 bg-white p-4">
        <h3 className="text-sm font-medium">Add a student</h3>
        <p className="mt-1 text-xs text-zinc-500">
          The student sets their own password from the link we send them.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <input name="name" placeholder="Name (optional)" className="rounded-md border border-zinc-300 px-3 py-2 text-sm" />
          <input name="email" type="email" required placeholder="student@email.com" className="rounded-md border border-zinc-300 px-3 py-2 text-sm" />
          <input name="extra_time_sec" type="number" min="0" step="60" placeholder="Extra time (sec)" className="rounded-md border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        {state?.error && <p className="mt-2 text-sm text-red-600">{state.error}</p>}
        {state?.ok && !state.link && (
          <p className="mt-2 text-sm text-emerald-700">Student created — setup link emailed.</p>
        )}
        {state?.link && (
          <div className="mt-2 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
            Email isn&apos;t configured, so share this setup link manually (expires in 24h):
            <div className="mt-1 flex items-center gap-2">
              <code className="flex-1 truncate rounded bg-white px-2 py-1 text-xs">{state.link}</code>
              <button type="button" onClick={() => copy(state.link!, "create")} className="rounded border border-amber-300 px-2 py-1 text-xs">
                {copied === "create" ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}
        <button disabled={pending} className="mt-3 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          {pending ? "Creating…" : "Create student"}
        </button>
      </form>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2">Student</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Password</th>
              <th className="px-4 py-2">Last login</th>
              <th className="px-4 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {students.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-zinc-400">No students yet.</td></tr>
            )}
            {students.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-2">
                  <Link href={`/admin/students/${s.id}`} className="font-medium text-zinc-900 hover:underline">
                    {s.name || "—"}
                  </Link>
                  <Link href={`/admin/students/${s.id}`} className="block text-xs text-zinc-500 hover:underline">{s.email}</Link>
                </td>
                <td className="px-4 py-2">{s.status}</td>
                <td className="px-4 py-2 text-xs">{s.has_password ? "Set" : "Not set"}</td>
                <td className="px-4 py-2 text-xs text-zinc-500">
                  {s.last_login_at ? new Date(s.last_login_at).toLocaleDateString() : "Never"}
                </td>
                <td className="px-4 py-2 text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      disabled={pendingId}
                      onClick={() => {
                        setPendingAction(`resend-${s.id}`);
                        startTransition(async () => {
                          const res = await resendInviteAction(s.id);
                          setPendingAction(null);
                          if (res.link) copy(res.link, s.id);
                        });
                      }}
                      className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-50"
                    >
                      {pendingAction === `resend-${s.id}` ? "…" : "Resend link"}
                    </button>
                    <button
                      disabled={pendingId}
                      onClick={() => {
                        setPendingAction(`status-${s.id}`);
                        startTransition(async () => {
                          await setStudentStatusAction(s.id, s.status === "active" ? "disabled" : "active");
                          setPendingAction(null);
                          location.reload();
                        });
                      }}
                      className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-50"
                    >
                      {s.status === "active" ? "Disable" : "Enable"}
                    </button>
                  </div>
                  {copied === s.id && <p className="mt-1 text-xs text-emerald-600">Link copied</p>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
