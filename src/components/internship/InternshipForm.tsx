"use client";

import { useActionState, useState } from "react";
import { createInternship, updateInternship } from "@/actions/internship";
import { FormMessage } from "@/components/ui/FormMessage";
import { DISTRICTS, TECH_PARKS, SKILL_SUGGESTIONS } from "@/lib/constants/kerala";
import { MODES, MODE_LABELS, PAYMENT_TYPES, PAYMENT_LABELS } from "@/lib/constants/enums";
import type { ActionState, Internship } from "@/lib/types";
import type { PaymentType } from "@/lib/constants/enums";

/**
 * Create / edit an internship post. The amount field only appears for
 * 'stipend' and 'student_pays' — a 'free' post carries no amount
 * (mirrors the database CHECK constraint).
 */
export function InternshipForm({
  mode,
  initial,
}: {
  mode: "create" | "edit";
  initial?: Internship;
}) {
  const action = mode === "create" ? createInternship : updateInternship;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    action,
    {},
  );

  const [district, setDistrict] = useState(initial?.district ?? "");
  const [paymentType, setPaymentType] = useState<PaymentType>(
    initial?.payment_type ?? "stipend",
  );
  const parks = district
    ? (TECH_PARKS[district as keyof typeof TECH_PARKS] ?? [])
    : [];

  return (
    <form action={formAction} className="space-y-4">
      <FormMessage state={state} />
      {mode === "edit" && (
        <input type="hidden" name="internshipId" value={initial?.id} />
      )}

      <div>
        <label htmlFor="title" className="label">
          Title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          minLength={3}
          maxLength={140}
          defaultValue={initial?.title ?? ""}
          className="input"
          placeholder="Frontend Developer Intern"
        />
      </div>

      <div>
        <label htmlFor="description" className="label">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={7}
          required
          minLength={20}
          maxLength={10000}
          defaultValue={initial?.description ?? ""}
          className="input"
          placeholder="What will the intern do? Which tools and team?"
        />
      </div>

      <div>
        <label htmlFor="skills" className="label">
          Skills <span className="font-normal text-ink-subtle">(comma separated)</span>
        </label>
        <input
          id="skills"
          name="skills"
          type="text"
          list="internship-skills"
          maxLength={500}
          defaultValue={initial?.skills ?? ""}
          className="input"
          placeholder="React, TypeScript, Tailwind CSS"
        />
        <datalist id="internship-skills">
          {SKILL_SUGGESTIONS.map((skill) => (
            <option key={skill} value={skill} />
          ))}
        </datalist>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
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
        <div>
          <label htmlFor="techPark" className="label">
            Tech park
          </label>
          <select
            id="techPark"
            name="techPark"
            defaultValue={initial?.tech_park ?? ""}
            disabled={parks.length === 0}
            className="input"
          >
            <option value="">
              {parks.length === 0 ? "None in this district" : "Any"}
            </option>
            {parks.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="mode" className="label">
            Mode
          </label>
          <select
            id="mode"
            name="mode"
            required
            defaultValue={initial?.mode ?? "onsite"}
            className="input"
          >
            {MODES.map((m) => (
              <option key={m} value={m}>
                {MODE_LABELS[m]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="durationWeeks" className="label">
            Duration (weeks)
          </label>
          <input
            id="durationWeeks"
            name="durationWeeks"
            type="number"
            min={1}
            max={52}
            required
            defaultValue={initial?.duration_weeks ?? 8}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="applyBy" className="label">
            Apply by <span className="font-normal text-ink-subtle">(optional)</span>
          </label>
          <input
            id="applyBy"
            name="applyBy"
            type="date"
            defaultValue={initial?.apply_by ?? ""}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="paymentType" className="label">
            Payment type
          </label>
          <select
            id="paymentType"
            name="paymentType"
            required
            value={paymentType}
            onChange={(e) => setPaymentType(e.target.value as PaymentType)}
            className="input"
          >
            {PAYMENT_TYPES.map((p) => (
              <option key={p} value={p}>
                {PAYMENT_LABELS[p]}
              </option>
            ))}
          </select>
        </div>

        {paymentType !== "free" && (
          <div>
            <label htmlFor="amount" className="label">
              {paymentType === "stipend"
                ? "Stipend (₹ per month)"
                : "Fee paid by student (₹)"}
            </label>
            <input
              id="amount"
              name="amount"
              type="number"
              min={1}
              max={1000000}
              required
              defaultValue={initial?.amount ?? ""}
              className="input"
              placeholder="5000"
            />
          </div>
        )}
      </div>

      <button type="submit" disabled={pending} className="btn-primary">
        {pending
          ? "Saving…"
          : mode === "create"
            ? "Publish post"
            : "Save changes"}
      </button>
    </form>
  );
}
