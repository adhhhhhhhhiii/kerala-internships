"use client";

import { useActionState } from "react";
import { setInternshipStatus } from "@/actions/internship";
import type { ActionState } from "@/lib/types";

/**
 * Close/Reopen button on the company dashboard. Wraps the
 * setInternshipStatus action in useActionState so a failed update
 * shows an inline message instead of silently doing nothing.
 */
export function StatusToggle({
  internshipId,
  status,
}: {
  internshipId: string;
  status: string;
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    setInternshipStatus,
    {},
  );

  return (
    <div className="flex flex-col items-end gap-1">
      <form action={formAction}>
        <input type="hidden" name="internshipId" value={internshipId} />
        <input
          type="hidden"
          name="status"
          value={status === "open" ? "closed" : "open"}
        />
        <button
          type="submit"
          disabled={pending}
          className="btn-secondary px-3! py-1.5! text-xs!"
        >
          {pending ? "…" : status === "open" ? "Close" : "Reopen"}
        </button>
      </form>
      {state?.error && <p className="field-error text-right">{state.error}</p>}
    </div>
  );
}
