"use client";

import { useActionState } from "react";
import { approveCompany, rejectCompany } from "@/actions/admin";
import type { ActionState } from "@/lib/types";

/**
 * Approve / Reject controls for one pending company. Wraps both
 * actions in useActionState so a failed decision shows an inline
 * message instead of silently doing nothing.
 */
export function CompanyDecision({ companyId }: { companyId: string }) {
  const [approveState, approveAction, approvePending] = useActionState<
    ActionState,
    FormData
  >(approveCompany, {});
  const [rejectState, rejectAction, rejectPending] = useActionState<
    ActionState,
    FormData
  >(rejectCompany, {});

  const error = approveState?.error ?? rejectState?.error;

  return (
    <div className="flex flex-col gap-2">
      <form action={approveAction}>
        <input type="hidden" name="companyId" value={companyId} />
        <button
          type="submit"
          disabled={approvePending}
          className="btn-primary"
        >
          {approvePending ? "Approving…" : "Approve"}
        </button>
      </form>
      <form action={rejectAction}>
        <input type="hidden" name="companyId" value={companyId} />
        <input
          type="text"
          name="reason"
          maxLength={500}
          placeholder="Rejection reason (optional)"
          aria-label="Reason for rejection"
          className="input py-1.5! text-xs"
        />
        <button
          type="submit"
          disabled={rejectPending}
          className="btn-danger mt-1.5 w-full py-1.5! text-xs!"
        >
          {rejectPending ? "Rejecting…" : "Reject"}
        </button>
      </form>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
