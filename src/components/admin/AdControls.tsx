"use client";

import { useActionState } from "react";
import { deleteAd, toggleAd } from "@/actions/ads";
import type { ActionState } from "@/lib/types";

/**
 * Pause / resume and delete for one ad. Both are server actions wrapped
 * in useActionState, so a failure shows an inline message instead of
 * silently doing nothing — the same shape as <CompanyDecision />.
 */
export function AdControls({
  adId,
  active,
}: {
  adId: string;
  active: boolean;
}) {
  const [toggleState, toggleAction, togglePending] = useActionState<
    ActionState,
    FormData
  >(toggleAd, {});
  const [deleteState, deleteAction, deletePending] = useActionState<
    ActionState,
    FormData
  >(deleteAd, {});

  const error = toggleState?.error ?? deleteState?.error;
  const success = toggleState?.success ?? deleteState?.success;

  return (
    <div className="flex flex-col gap-2">
      <form action={toggleAction}>
        <input type="hidden" name="adId" value={adId} />
        <button
          type="submit"
          disabled={togglePending}
          className="btn-secondary w-full"
        >
          {togglePending ? "Saving…" : active ? "Pause" : "Resume"}
        </button>
      </form>

      {/* A second submit is only armed after the first is ticked, so a
          stray click cannot delete an ad outright. */}
      <form
        action={deleteAction}
        onSubmit={(event) => {
          const form = event.currentTarget;
          if (form.dataset.confirmed !== "yes") {
            event.preventDefault();
            form.dataset.confirmed = "yes";
            const btn = form.querySelector("button");
            if (btn) btn.textContent = "Click again to delete";
          }
        }}
      >
        <input type="hidden" name="adId" value={adId} />
        <button
          type="submit"
          disabled={deletePending}
          className="btn-danger w-full"
        >
          {deletePending ? "Deleting…" : "Delete"}
        </button>
      </form>

      {/* Feedback either way: the button label only flips once the page
          re-renders, so an explicit line makes a pause unmistakable. */}
      {error && <p className="field-error">{error}</p>}
      {!error && success && (
        <p className="text-xs font-medium text-accent">{success}</p>
      )}
    </div>
  );
}
