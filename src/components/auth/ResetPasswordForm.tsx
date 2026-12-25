"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resetPassword } from "@/actions/auth";
import { FormMessage } from "@/components/ui/FormMessage";
import type { ActionState } from "@/lib/types";

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    resetPassword,
    {},
  );

  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />

      <div>
        <label htmlFor="password" className="label">
          New password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          className="input"
          placeholder="At least 8 characters"
        />
      </div>

      <div>
        <label htmlFor="confirmPassword" className="label">
          Confirm new password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          className="input"
          placeholder="Repeat it"
        />
      </div>

      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Savingâ€¦" : "Set new password"}
      </button>

      <p className="text-center text-sm text-slate-600">
        <Link href="/login" className="font-medium text-indigo-600 hover:underline">
          Back to log in
        </Link>
      </p>
    </form>
  );
}

