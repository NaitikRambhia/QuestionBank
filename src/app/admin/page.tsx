import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { logoutAction } from "@/app/actions";
import StudentManager from "./StudentManager";
import AdminNav from "./nav";

export default async function AdminPage() {
  const admin = await requireAdmin();
  const students = await sql`
    select id, email, name, status, extra_time_sec,
           (password_hash is not null) as has_password,
           created_at, last_login_at
    from users where role = 'student' order by created_at desc
  `;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
          <p className="text-sm text-zinc-500">{admin.email}</p>
        </div>
        <form action={logoutAction}>
          <button className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100">
            Sign out
          </button>
        </form>
      </header>

      <div className="mt-4"><AdminNav /></div>

      <section className="mt-8">
        <h2 className="text-lg font-medium">Students</h2>
        <StudentManager students={students as never} />
      </section>
    </main>
  );
}
