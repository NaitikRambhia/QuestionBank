import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions";

export default async function StudentPage() {
  const user = await requireUser();
  if (user.role !== "student") redirect("/admin");

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My practice</h1>
          <p className="text-sm text-zinc-500">{user.email}</p>
        </div>
        <form action={logoutAction}>
          <button className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100">
            Sign out
          </button>
        </form>
      </header>
      <section className="mt-8 rounded-lg border border-zinc-200 bg-white p-6 text-sm text-zinc-600">
        No assignments yet — your tutor will add practice tests and question sets here.
      </section>
    </main>
  );
}
