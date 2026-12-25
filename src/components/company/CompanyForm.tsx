"use client";

import { useActionState, useState } from "react";
import { createCompany, updateCompany } from "@/actions/company";
import { FormMessage } from "@/components/ui/FormMessage";
import { DISTRICTS, TECH_PARKS } from "@/lib/constants/kerala";
import type { ActionState, Company } from "@/lib/types";

/**
 * Used for both "create company profile" (create) and "edit" — same
 * fields, different server action. Status is never editable here.
 */
export function CompanyForm({
  mode,
  initial,
}: {
  mode: "create" | "edit";
  initial?: Company;
}) {
  const action = mode === "create" ? createCompany : updateCompany;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    action,
    {},
  );

  const [district, setDistrict] = useState(initial?.district ?? "");
  const parks = district
    ? (TECH_PARKS[district as keyof typeof TECH_PARKS] ?? [])
    : [];

  return (
    <form action={formAction} className="space-y-4">
      <FormMessage state={state} />
      {mode === "edit" && (
        <input type="hidden" name="companyId" value={initial?.id} />
      )}

      <div>
        <label htmlFor="name" className="label">
          Company name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={120}
          defaultValue={initial?.name ?? ""}
          className="input"
          placeholder="Infolabs Technologies"
        />
      </div>

      <div>
        <label htmlFor="description" className="label">
          About the company
        </label>
        <textarea
          id="description"
          name="description"
          rows={5}
          required
          minLength={10}
          maxLength={5000}
          defaultValue={initial?.description ?? ""}
          className="input"
          placeholder="What does the company do, and what will interns work on?"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-3">
          <label htmlFor="website" className="label">
            Website <span className="font-normal text-ink-subtle">(optional)</span>
          </label>
          <input
            id="website"
            name="website"
            type="url"
            defaultValue={initial?.website ?? ""}
            className="input"
            placeholder="https://example.com"
          />
        </div>
        <div>
          <label htmlFor="district" className="label">
            District
          </label>
          <select
            id="district"
            name="district"
            required
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="input"
          >
            <option value="">Choose…</option>
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="techPark" className="label">
            Tech park <span className="font-normal text-ink-subtle">(optional)</span>
          </label>
          <select
            id="techPark"
            name="techPark"
            defaultValue={initial?.tech_park ?? ""}
            disabled={parks.length === 0}
            className="input"
          >
            <option value="">
              {parks.length === 0 ? "None in this district" : "Choose…"}
            </option>
            {parks.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button type="submit" disabled={pending} className="btn-primary">
        {pending
          ? mode === "create"
            ? "Submitting…"
            : "Saving…"
          : mode === "create"
            ? "Submit for approval"
            : "Save changes"}
      </button>
    </form>
  );
}
