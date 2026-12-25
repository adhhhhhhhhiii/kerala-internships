"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signUp } from "@/actions/auth";
import { FormMessage } from "@/components/ui/FormMessage";
import { GoogleButton, OrDivider } from "@/components/auth/GoogleButton";
import { RolePicker, type AccountRole } from "@/components/auth/RolePicker";
import type { ActionState } from "@/lib/types";

export function SignupForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    signUp,
    {},
  );
  const [role, setRole] = useState<AccountRole>("student");

  return (
    <>
      <form action={action} className="space-y-4">
        <FormMessage state={state} />

        <RolePicker value={role} onChange={setRole} />

      <div>
        <label htmlFor="fullName" className="label">
          Full name
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          required
          maxLength={120}
          autoComplete="name"
          className="input"
          placeholder="Anjali Menon"
        />
      </div>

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
        <label htmlFor="password" className="label">
          Password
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

      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Creating accountâ€¦" : "Create account"}
      </button>
      </form>

      <OrDivider />
      <GoogleButton />

      <p className="mt-4 text-center text-sm text-slate-600">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-indigo-600 hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}

