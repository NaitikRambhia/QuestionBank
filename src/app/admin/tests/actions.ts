"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export type TResult = { ok: boolean; error?: string };

export async function setTestStatusAction(id: string, status: "draft" | "approved" | "archived"): Promise<TResult> {
  await requireAdmin();
  await sql`update tests set status = ${status}, updated_at = now() where id = ${id}`;
  revalidatePath("/admin/tests");
  return { ok: true };
}

export async function createAssignmentAction(_prev: TResult | null, fd: FormData): Promise<TResult> {
  const admin = await requireAdmin();

  const testId = String(fd.get("test_id") ?? "");
  const studentIds = fd.getAll("student_ids").map(String).filter(Boolean);
  const timed = fd.get("timed") === "on";
  const showExplanations = fd.get("show_explanations") === "on";
  const dueRaw = String(fd.get("due_at") ?? "").trim();
  const dueAt = dueRaw ? new Date(dueRaw) : null;
  if (dueRaw && (!dueAt || isNaN(dueAt.getTime()))) {
    return { ok: false, error: "Invalid due date." };
  }
  if (!testId) return { ok: false, error: "Pick a test." };
  if (!studentIds.length) return { ok: false, error: "Pick at least one student." };

  const [test] = await sql`select id, title, status from tests where id = ${testId}`;
  if (!test) return { ok: false, error: "Test not found." };
  if (test.status === "archived") return { ok: false, error: "Can't assign an archived test." };

  await sql.begin(async (tx) => {
    const [a] = await tx`
      insert into assignments (creator_id, title, type, test_id, due_at, timed, show_explanations)
      values (${admin.id}, ${test.title as string}, 'test', ${testId}, ${dueAt}, ${timed}, ${showExplanations})
      returning id
    `;
    for (const sid of studentIds) {
      await tx`
        insert into assignment_students (assignment_id, student_id)
        values (${a.id}, ${sid})
        on conflict do nothing
      `;
    }
  });

  revalidatePath("/admin/tests");
  return { ok: true };
}

export async function setAssignmentStatusAction(id: string, status: "active" | "closed"): Promise<TResult> {
  await requireAdmin();
  await sql`update assignments set status = ${status} where id = ${id}`;
  revalidatePath("/admin/tests");
  return { ok: true };
}

export async function deleteAssignmentAction(id: string): Promise<TResult> {
  await requireAdmin();
  const attempts = await sql`select count(*)::int as c from attempts where assignment_id = ${id}`;
  if ((attempts[0]?.c ?? 0) > 0) {
    return { ok: false, error: "Students have attempts on this assignment — close it instead." };
  }
  await sql`delete from assignments where id = ${id}`;
  revalidatePath("/admin/tests");
  return { ok: true };
}
