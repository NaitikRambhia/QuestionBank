"use server";

import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import {
  createSession,
  destroySession,
  requireAdmin,
  hashPassword,
  verifyPassword,
  createPasswordToken,
  consumePasswordToken,
} from "@/lib/auth";
import { sendPasswordEmail } from "@/lib/email";

export type ActionResult = { ok: boolean; error?: string; link?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PW = 8;

// ---------- auth ----------

export async function loginAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { ok: false, error: "Email and password are required." };

  const rows = await sql`select * from users where email = ${email}`;
  const user = rows[0];
  if (!user || !user.password_hash || user.status !== "active") {
    return { ok: false, error: "Invalid email or password." };
  }
  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) return { ok: false, error: "Invalid email or password." };

  await createSession(user.id);
  const next = String(formData.get("next") ?? "");
  if (next.startsWith("/") && !next.startsWith("//")) redirect(next);
  redirect(user.role === "admin" ? "/admin" : "/student");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function requestPasswordResetAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  // Always return ok to avoid leaking which emails exist.
  if (EMAIL_RE.test(email)) {
    const rows = await sql`select id from users where email = ${email} and status = 'active'`;
    const user = rows[0];
    if (user) {
      const token = await createPasswordToken(user.id, "reset_password");
      await sendPasswordEmail(email, "reset_password", token);
    }
  }
  return { ok: true };
}

export async function setPasswordAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < MIN_PW) return { ok: false, error: `Password must be at least ${MIN_PW} characters.` };
  if (password !== confirm) return { ok: false, error: "Passwords do not match." };

  const userId = await consumePasswordToken(token, "set_password");
  const resetId = userId ? null : await consumePasswordToken(token, "reset_password");
  const target = userId ?? resetId;
  if (!target) return { ok: false, error: "This link is invalid or has expired. Request a new one." };

  await sql`update users set password_hash = ${await hashPassword(password)} where id = ${target}`;
  redirect("/login?reset=1");
}

// ---------- admin: student management ----------

export async function createStudentAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").trim();
  const extraTime = Math.max(0, Math.min(3600, parseInt(String(formData.get("extra_time_sec") ?? "0"), 10) || 0));

  if (!EMAIL_RE.test(email)) return { ok: false, error: "Enter a valid email." };
  const existing = await sql`select id from users where email = ${email}`;
  if (existing.length) return { ok: false, error: "A user with that email already exists." };

  const rows = await sql`
    insert into users (email, name, role, extra_time_sec, created_by)
    values (${email}, ${name}, 'student', ${extraTime}, ${admin.id})
    returning id
  `;
  const token = await createPasswordToken(rows[0].id, "set_password");
  const { sent, link } = await sendPasswordEmail(email, "set_password", token);
  return { ok: true, link: sent ? undefined : link };
}

export async function resendInviteAction(studentId: string): Promise<ActionResult> {
  await requireAdmin();
  const rows = await sql`select id, email from users where id = ${studentId} and role = 'student'`;
  const student = rows[0];
  if (!student) return { ok: false, error: "Student not found." };
  const token = await createPasswordToken(student.id, "set_password");
  const { sent, link } = await sendPasswordEmail(student.email, "set_password", token);
  return { ok: true, link: sent ? undefined : link };
}

export async function setStudentStatusAction(studentId: string, status: "active" | "disabled"): Promise<ActionResult> {
  await requireAdmin();
  await sql`update users set status = ${status} where id = ${studentId} and role = 'student'`;
  return { ok: true };
}
