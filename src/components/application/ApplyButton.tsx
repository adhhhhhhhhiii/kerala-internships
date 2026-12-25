"use client";

import { useActionState } from "react";
import { applyToInternship } from "@/actions/application";
import type { ActionState } from "@/lib/types";

/** Apply button + inline result on the internship detail page. */
export function ApplyButton({ internshipId }: { internshipId: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    applyToInternship,
    {},
  );

  if (state?.success) {
    return (
      <p className="rounded-md border border-accent-tint bg-accent-tint px-4 py-3 text-sm font-medium text-accent-hover">
        {state.success}{" "}
        <a href="/applications" className="underline">
          Track it here
        </a>
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="internshipId" value={internshipId} />
      <button type="submit" disabled={pending} className="btn-primary w-full py-3!">
        {pending ? "Applying…" : "Apply now"}
      </button>
      {state?.error && <p className="field-error">{state.error}</p>}
    </form>
  );
}
