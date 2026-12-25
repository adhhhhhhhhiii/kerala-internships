"use client";

import { cn } from "@/lib/utils";

export type AccountRole = "student" | "company";

const OPTIONS = [
  { value: "student", label: "Student", hint: "Find internships" },
  { value: "company", label: "Company", hint: "Post internships" },
] as const;

/**
 * The Student / Company cards, shared by /signup (the choice becomes
 * signup metadata, so the profile is born confirmed) and /choose-role
 * (the one-time claim after an OAuth signup).
 */
export function RolePicker({
  value,
  onChange,
  name = "role",
}: {
  value: AccountRole;
  onChange: (role: AccountRole) => void;
  name?: string;
}) {
  return (
    <fieldset>
      <legend className="label">I am aâ€¦</legend>
      <div className="grid grid-cols-2 gap-2">
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className={cn(
              "cursor-pointer rounded-md border p-3 text-center text-sm transition-colors",
              value === option.value
                ? "border-indigo-500 bg-indigo-50 font-semibold text-indigo-800"
                : "border-slate-300 bg-white text-slate-600 hover:border-zinc-400",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span className="block">{option.label}</span>
            <span className="block text-xs font-normal text-slate-500">
              {option.hint}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

