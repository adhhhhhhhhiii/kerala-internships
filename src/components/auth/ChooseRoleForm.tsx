"use client";

import { useActionState, useState } from "react";
import { chooseRole } from "@/actions/auth";
import { FormMessage } from "@/components/ui/FormMessage";
import { RolePicker, type AccountRole } from "@/components/auth/RolePicker";
import type { ActionState } from "@/lib/types";

/**
 * The one-time role claim shown to a user whose profile was created by
 * an OAuth signup (no role in the metadata). Submitting it is the only
 * way the DB will let the role change, and only while it is still the
 * default 'student'.
 */
export function ChooseRoleForm({ fullName }: { fullName: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    chooseRole,
    {},
  );
  const [role, setRole] = useState<AccountRole>("student");

  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />

      <p className="rounded-md border border-slate-200/80 bg-slate-50 px-3 py-2 text-sm text-slate-600">
        Signed in as{" "}
        <span className="font-medium text-slate-900">{fullName}</span>
      </p>

      <RolePicker value={role} onChange={setRole} />

      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Saving…" : "Continue"}
      </button>
    </form>
  );
}
