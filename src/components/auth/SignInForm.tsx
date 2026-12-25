"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, signInWithGoogle } from "@/actions/auth";
import { FormMessage } from "@/components/ui/FormMessage";
import type { ActionState } from "@/lib/types";

/** The four-colour Google "G". Decorative — the label carries meaning. */
function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

/** Its own <form> so it carries its own server action — React has no
 * way to give one button inside someone else's form a different
 * action without sharing that form's state.
 */
function GoogleSignIn() {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    signInWithGoogle,
    {},
  );

  return (
    <form action={action} className="space-y-3">
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className="btn-secondary w-full">
        <GoogleGlyph />
        <span>{pending ? "Redirecting to Google…" : "Continue with Google"}</span>
      </button>
    </form>
  );
}

/** Divider with a centred "or". */
function OrDivider() {
  return (
    <div className="my-4 flex items-center gap-3" aria-hidden="true">
      <span className="h-px flex-1 bg-line" />
      <span className="text-xs font-medium uppercase tracking-wide text-ink-subtle">
        or
      </span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/**
 * Email/password sign-in, styled like the other auth forms: light card,
 * `.label` / `.input` / `.btn-primary` from the design system.
 */
export function SignInForm({ error }: { error?: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    signIn,
    {},
  );

  return (
    <>
      {error ? (
        <p className="mb-4 rounded-md border border-danger-tint bg-danger-tint px-3 py-2 text-sm text-danger-ink">
          {error}
        </p>
      ) : null}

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
              className="text-xs font-medium text-accent underline-offset-4 hover:underline"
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
            placeholder="••••••••"
          />
        </div>

        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending ? "Signing in…" : "Log in"}
        </button>
      </form>

      <OrDivider />
      <GoogleSignIn />

      <p className="mt-4 text-center text-sm text-ink-muted">
        No account yet?{" "}
        <Link
          href="/signup"
          className="font-medium text-accent underline-offset-4 hover:underline"
        >
          Sign up
        </Link>
      </p>
    </>
  );
}
