"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { loginAction, requestPasswordResetAction, type ActionResult } from "@/app/actions";

export default function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const justReset = params.get("reset") === "1";
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [loginState, loginFormAction, loginPending] = useActionState<ActionResult | null, FormData>(
    loginAction,
    null
  );
  const [forgotState, forgotFormAction, forgotPending] = useActionState<ActionResult | null, FormData>(
    requestPasswordResetAction,
    null
  );

  if (mode === "forgot") {
    return (
      <form action={forgotFormAction} className="space-y-4">
        <p className="text-sm text-zinc-600">
          Enter your account email and we&apos;ll send a password reset link.
        </p>
        {forgotState?.ok && (
          <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            If an account exists for that email, a reset link is on its way.
          </p>
        )}
        <input
          name="email"
          type="email"
          required
          placeholder="you@example.com"
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500"
        />
        {forgotState?.error && <p className="text-sm text-red-600">{forgotState.error}</p>}
        <button
          disabled={forgotPending}
          className="w-full rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {forgotPending ? "Sending…" : "Send reset link"}
        </button>
        <button
          type="button"
          onClick={() => setMode("login")}
          className="w-full text-center text-sm text-zinc-500 hover:text-zinc-800"
        >
          Back to sign in
        </button>
      </form>
    );
  }

  return (
    <form action={loginFormAction} className="space-y-4">
      {justReset && (
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Password updated — sign in below.
        </p>
      )}
      {next && <input type="hidden" name="next" value={next} />}
      <input
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="Email"
        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500"
      />
      <input
        name="password"
        type="password"
        required
        autoComplete="current-password"
        placeholder="Password"
        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500"
      />
      {loginState?.error && <p className="text-sm text-red-600">{loginState.error}</p>}
      <button
        disabled={loginPending}
        className="w-full rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {loginPending ? "Signing in…" : "Sign in"}
      </button>
      <div className="flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={() => setMode("forgot")}
          className="text-zinc-500 hover:text-zinc-800"
        >
          Forgot password?
        </button>
        <span className="text-zinc-400">Accounts are created by your tutor.</span>
      </div>
    </form>
  );
}
