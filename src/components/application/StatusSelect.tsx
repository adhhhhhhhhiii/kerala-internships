"use client";

import { useState, useTransition } from "react";
import { updateApplicationStatus } from "@/actions/application";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
  type ApplicationStatus,
} from "@/lib/constants/enums";

/** Company-side status dropdown for one applicant row. */
export function StatusSelect({
  applicationId,
  initialStatus,
}: {
  applicationId: string;
  initialStatus: ApplicationStatus;
}) {
  const [status, setStatus] = useState<ApplicationStatus>(initialStatus);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-1">
      <select
        value={status}
        disabled={pending}
        aria-label="Application status"
        className="input w-full min-w-9 py-1.5! text-sm"
        onChange={(e) => {
          const previous = status;
          const next = e.target.value as ApplicationStatus;
          setStatus(next);
          startTransition(async () => {
            const result = await updateApplicationStatus(applicationId, next);
            if (result.error) {
              setError(result.error);
              setStatus(previous);
            } else {
              setError(null);
            }
          });
        }}
      >
        {APPLICATION_STATUSES.map((s) => (
          <option key={s} value={s}>
            {APPLICATION_STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      {error && <span className="text-xs text-danger-ink">{error}</span>}
    </div>
  );
}
