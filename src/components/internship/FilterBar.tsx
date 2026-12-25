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
 * Filter rail. A plain GET form so the URL is shareable and works
 * without JavaScript. On mobile it collapses behind a capsule button
 * to keep the page simple.
 */
export function FilterBar({ values }: { values: FilterValues }) {
  const [district, setDistrict] = useState(values.district ?? "");
  const [techPark, setTechPark] = useState(values.techPark ?? "");
  const [open, setOpen] = useState(false);

  const parks = district
    ? (TECH_PARKS[district as keyof typeof TECH_PARKS] ?? [])
    : ALL_TECH_PARKS;

  const activeCount = Object.values(values).filter((v) => v && v.length > 0).length;
  const hasFilters = activeCount > 0;

  return (
    <form action="/internships" method="get" className="card p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm"
          aria-expanded={open}
          aria-controls="mobile-filters"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
          </svg>
          <span>Filters</span>
          {activeCount > 0 && (
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
              {activeCount}
            </span>
          )}
        </button>
        {hasFilters && (
          <Link href="/internships" className="text-sm font-medium text-indigo-600 hover:underline">
            Clear all
          </Link>
        )}
      </div>

      <div id="mobile-filters" className={(open ? "mt-4 flex" : "hidden") + " flex-col gap-3 lg:mt-0 lg:flex"}>
        <div>
          <label htmlFor="f-q" className="label">Keyword</label>
          <input id="f-q" type="search" name="q" defaultValue={values.q ?? ""} placeholder="React, marketing, API..." className="input rounded-full" />
        </div>

        <div>
          <label htmlFor="f-skill" className="label">Skill</label>
          <input id="f-skill" type="text" name="skill" list="skill-suggestions" defaultValue={values.skill ?? ""} placeholder="e.g. Python" className="input rounded-full" />
          <datalist id="skill-suggestions">
            {SKILL_SUGGESTIONS.map((skill) => (
              <option key={skill} value={skill} />
            ))}
          </datalist>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <div>
            <label htmlFor="f-district" className="label">District</label>
            <select id="f-district" name="district" value={district} onChange={(e) => { setDistrict(e.target.value); setTechPark(""); }} className="input rounded-full">
              <option value="">Any district</option>
              {DISTRICTS.map((d) => (<option key={d} value={d}>{d}</option>))}
            </select>
          </div>

          <div>
            <label htmlFor="f-park" className="label">Tech park</label>
            <select id="f-park" name="techPark" value={techPark} onChange={(e) => setTechPark(e.target.value)} className="input rounded-full" disabled={parks.length === 0}>
              <option value="">{parks.length === 0 ? "None in this district" : "Any tech park"}</option>
              {parks.map((p) => (<option key={p} value={p}>{p}</option>))}
            </select>
          </div>

          <div>
            <label htmlFor="f-mode" className="label">Mode</label>
            <select id="f-mode" name="mode" defaultValue={values.mode ?? ""} className="input rounded-full">
              <option value="">Any mode</option>
              {MODES.map((m) => (<option key={m} value={m}>{MODE_LABELS[m]}</option>))}
            </select>
          </div>

          <div>
            <label htmlFor="f-duration" className="label">Duration</label>
            <select id="f-duration" name="duration" defaultValue={values.duration ?? ""} className="input rounded-full">
              <option value="">Any duration</option>
              {DURATION_OPTIONS.map((d) => (<option key={d.value} value={d.value}>{d.label}</option>))}
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-1">
            <label htmlFor="f-payment" className="label">Payment</label>
            <select id="f-payment" name="payment" defaultValue={values.payment ?? ""} className="input rounded-full">
              <option value="">Any payment type</option>
              {PAYMENT_TYPES.map((p) => (<option key={p} value={p}>{PAYMENT_LABELS[p]}</option>))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button type="submit" className="btn-primary flex-1 rounded-full">Apply filters</button>
          {hasFilters && (
            <Link href="/internships" className="hidden text-sm font-medium text-indigo-600 hover:underline lg:inline">Clear</Link>
          )}
        </div>
      </div>
    </form>
  );
}
