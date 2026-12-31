import { Suspense } from "react";
import { notFound } from "next/navigation";
import { peekPasswordToken } from "@/lib/auth";
import ResetForm from "./ResetForm";

export default async function ResetPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ purpose?: string }>;
}) {
  const { token } = await params;
  const { purpose } = await searchParams;
  const p = purpose === "set_password" ? "set_password" : "reset_password";
  const userId = await peekPasswordToken(token, p);
  if (!userId) notFound();

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold tracking-tight">
          {p === "set_password" ? "Set your password" : "Reset your password"}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">Choose a password of at least 8 characters.</p>
        <div className="mt-6">
          <Suspense>
            <ResetForm token={token} purpose={p} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
