"use server";

import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { startTestAttempt } from "@/lib/attempts";

export async function startAssignmentAction(
  assignmentId: string
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();

  const rows = await sql`
    select a.id, a.test_id, a.status
    from assignments a
    join assignment_students ast on ast.assignment_id = a.id
    where a.id = ${assignmentId} and ast.student_id = ${user.id}
  `;
  const asg = rows[0];
  if (!asg || asg.status !== "active" || !asg.test_id) {
    return { ok: false, error: "This assignment isn't available." };
  }

  const [latest] = await sql`
    select id, status from attempts
    where student_id = ${user.id} and assignment_id = ${asg.id}
    order by created_at desc
    limit 1
  `;
  if (latest?.status === "in_progress") redirect(`/play/${latest.id}`);
  if (latest?.status === "submitted") redirect(`/play/${latest.id}/review`);

  const attemptId = await startTestAttempt(user.id, asg.test_id as string, asg.id as string);
  redirect(`/play/${attemptId}`);
}
