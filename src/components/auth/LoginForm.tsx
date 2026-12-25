"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn } from "@/actions/auth";
import { FormMessage } from "@/components/ui/FormMessage";
import { GoogleButton, OrDivider } from "@/components/auth/GoogleButton";
import type { ActionState } from "@/lib/types";

export function LoginForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    signIn,
    {},
  );

  return (
    <>
      <form action={action} className="space-y-4">
        <FormMessage state={state} />

      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="input"
          placeholder="you@example.com"
        />
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="password" className="label">
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="input"
          placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
        />
      </div>

      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Signing inâ€¦" : "Log in"}
      </button>
      </form>

      <OrDivider />
      <GoogleButton />

      <p className="mt-4 text-center text-sm text-slate-600">
        No account yet?{" "}
        <Link href="/signup" className="font-medium text-indigo-600 hover:underline">
          Sign up
        </Link>
      </p>
    </>
  );
}

