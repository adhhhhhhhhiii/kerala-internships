"use client";

import Link from "next/link";
import { useState } from "react";
import {
  DISTRICTS,
  TECH_PARKS,
  ALL_TECH_PARKS,
  SKILL_SUGGESTIONS,
} from "@/lib/constants/kerala";
import {
  DURATION_OPTIONS,
  MODES,
  MODE_LABELS,
  PAYMENT_TYPES,
  PAYMENT_LABELS,
} from "@/lib/constants/enums";

export interface FilterValues {
  q?: string;
  skill?: string;
  district?: string;
  techPark?: string;
  mode?: string;
  duration?: string;
  payment?: string;
}

/**
 * The filter rail. A plain GET form: submitting navigates to
 * /internships?district=â€¦&mode=â€¦ so the URL is shareable and works
 * without JavaScript. Only the district -> tech park dependency needs
 * client state.
 */
export function FilterBar({ values }: { values: FilterValues }) {
  const [district, setDistrict] = useState(values.district ?? "");
  const [techPark, setTechPark] = useState(values.techPark ?? "");

  const parks = district
    ? (TECH_PARKS[district as keyof typeof TECH_PARKS] ?? [])
    : ALL_TECH_PARKS;

  const hasFilters = Object.values(values).some((v) => v && v.length > 0);

  // The parent keys this component on `values`, so client-side navigation
  // (Clear, Back/Forward) remounts it and resets both dependent select
  // state and the uncontrolled inputs to match the new URL.
  return (
    <form
      action="/internships"
      method="get"
      className="card flex flex-col gap-4 p-4"
    >
      <div>
        <label htmlFor="f-q" className="label">
          Keyword
        </label>
        <input
          id="f-q"
          type="search"
          name="q"
          defaultValue={values.q ?? ""}
          placeholder="React, marketing, APIâ€¦"
          className="input"
        />
      </div>

      <div>
        <label htmlFor="f-skill" className="label">
          Skill
        </label>
        <input
          id="f-skill"
          type="text"
          name="skill"
          list="skill-suggestions"
          defaultValue={values.skill ?? ""}
          placeholder="e.g. Python"
          className="input"
        />
        <datalist id="skill-suggestions">
          {SKILL_SUGGESTIONS.map((skill) => (
            <option key={skill} value={skill} />
          ))}
        </datalist>
      </div>

      <div>
        <label htmlFor="f-district" className="label">
          District
        </label>
        <select
          id="f-district"
          name="district"
          value={district}
          onChange={(e) => {
            setDistrict(e.target.value);
            setTechPark("");
          }}
          className="input"
        >
          <option value="">Any district</option>
          {DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="f-park" className="label">
          Tech park
        </label>
        <select
          id="f-park"
          name="techPark"
          value={techPark}
          onChange={(e) => setTechPark(e.target.value)}
          className="input"
          disabled={parks.length === 0}
        >
          <option value="">
            {parks.length === 0 ? "None in this district" : "Any tech park"}
          </option>
          {parks.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="f-mode" className="label">
          Mode
        </label>
        <select id="f-mode" name="mode" defaultValue={values.mode ?? ""} className="input">
          <option value="">Any mode</option>
          {MODES.map((m) => (
            <option key={m} value={m}>
              {MODE_LABELS[m]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="f-duration" className="label">
          Duration
        </label>
        <select
          id="f-duration"
          name="duration"
          defaultValue={values.duration ?? ""}
          className="input"
        >
          <option value="">Any duration</option>
          {DURATION_OPTIONS.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="f-payment" className="label">
          Payment
        </label>
        <select
          id="f-payment"
          name="payment"
          defaultValue={values.payment ?? ""}
          className="input"
        >
          <option value="">Any payment type</option>
          {PAYMENT_TYPES.map((p) => (
            <option key={p} value={p}>
              {PAYMENT_LABELS[p]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-3">
        <button type="submit" className="btn-primary flex-1">
          Apply filters
        </button>
        {hasFilters && (
          <Link href="/internships" className="text-sm font-medium text-indigo-600 hover:underline">
            Clear
          </Link>
        )}
      </div>
    </form>
  );
}

