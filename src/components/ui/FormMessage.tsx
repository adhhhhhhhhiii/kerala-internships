import type { ActionState } from "@/lib/types";

/** Renders the error/success line returned by a server action. */
export function FormMessage({ state }: { state: ActionState }) {
  if (!state) return null;
  if (state.error) {
    return (
      <p className="rounded-md border border-danger-tint bg-danger-tint px-3 py-2 text-sm text-danger-ink">
        {state.error}
      </p>
    );
  }
  if (state.success) {
    return (
      <p className="rounded-md border border-accent-tint bg-accent-tint px-3 py-2 text-sm text-accent-hover">
        {state.success}
      </p>
    );
  }
  return null;
}
