import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { sql } from "./db";

export const SESSION_COOKIE = "qb_session";
const SESSION_DAYS = 30;
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24h for set/reset links

export type User = {
  id: string;
  email: string;
  name: string;
  role: "admin" | "student";
  status: "active" | "disabled";
  extra_time_sec: number;
  has_password: boolean;
};

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}

export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  await sql`
    insert into sessions (id, user_id, expires_at)
    values (${token}, ${userId}, now() + interval '${sql.unsafe(String(SESSION_DAYS))} days')
  `;
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  await sql`update users set last_login_at = now() where id = ${userId}`;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await sql`delete from sessions where id = ${token}`;
  jar.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<User | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await sql`
    select u.id, u.email, u.name, u.role, u.status, u.extra_time_sec,
           (u.password_hash is not null) as has_password
    from sessions s join users u on u.id = s.user_id
    where s.id = ${token} and s.expires_at > now() and u.status = 'active'
  `;
  return (rows[0] as User) ?? null;
}

export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/student");
  return user;
}

// ---- password set/reset tokens ----

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createPasswordToken(userId: string, purpose: "set_password" | "reset_password") {
  const token = randomBytes(32).toString("hex");
  await sql`
    insert into password_tokens (user_id, token_hash, purpose, expires_at)
    values (${userId}, ${hashToken(token)}, ${purpose}, now() + (${TOKEN_TTL_MS} || ' milliseconds')::interval)
  `;
  return token;
}

/** Returns the user id if the token is valid for the purpose, else null. Marks it used on consumePasswordToken. */
export async function peekPasswordToken(token: string, purpose: "set_password" | "reset_password") {
  const rows = await sql`
    select pt.user_id from password_tokens pt
    join users u on u.id = pt.user_id
    where pt.token_hash = ${hashToken(token)}
      and pt.purpose = ${purpose}
      and pt.used_at is null
      and pt.expires_at > now()
      and u.status = 'active'
  `;
  return (rows[0]?.user_id as string) ?? null;
}

export async function consumePasswordToken(token: string, purpose: "set_password" | "reset_password") {
  const userId = await peekPasswordToken(token, purpose);
  if (!userId) return null;
  await sql`update password_tokens set used_at = now() where token_hash = ${hashToken(token)}`;
  return userId;
}
