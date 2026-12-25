"use client";

import { useState, useTransition } from "react";
import { getResumeSignedUrl } from "@/actions/application";

/**
 * Opens the applicant's resume in a new tab via a 60-second signed
 * URL minted by the server (the bucket itself stays private).
 * The blank tab is opened synchronously on click: browsers with strict
 * user-activation rules (Safari) block a window.open after an await.
 */
export function ResumeLink({ applicationId }: { applicationId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          // noopener would return null; sever opener manually instead.
          const popup = window.open("", "_blank");
          if (popup) popup.opener = null;

          startTransition(async () => {
            const result = await getResumeSignedUrl(applicationId);
            if (!result.url) {
              popup?.close();
              setError(result.error ?? "Could not open resume");
              return;
            }
            setError(null);
            if (popup) {
              popup.location.replace(result.url);
            } else {
              setError("Allow pop-ups for this site to open the resume.");
            }
          });
        }}
        className="btn-secondary px-3! py-1.5! text-xs!"
      >
        {pending ? "Opening…" : "View resume"}
      </button>
      {error && <span className="text-xs text-danger-ink">{error}</span>}
    </div>
  );
}
