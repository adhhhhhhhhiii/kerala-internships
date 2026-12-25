"use client";

import { CrowdCanvas } from "@/components/ui/skiper39";
import { SearchBar } from "@/components/internship/SearchBar";

export function HeroCrowd() {
  return (
    <section className="relative flex min-h-[100svh] flex-col overflow-hidden bg-white px-4 pb-0 pt-10 text-slate-900 sm:pt-14">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_420px_at_50%_-10%,rgba(199,210,254,0.7),transparent_65%)]" />
      <div className="relative z-10 mx-auto w-full max-w-4xl text-center">
        <p className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/80 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-indigo-700 shadow-sm backdrop-blur sm:px-4 sm:text-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Built for Kerala&apos;s next builders
        </p>
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
          Find your next internship,
          <span className="mt-1 block text-indigo-600">right here in Kerala</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:mt-5 sm:text-lg">
          Smart matching between students and IT companies across Kerala.
          Search by district, tech park, skills, mode and pay.
        </p>
        <div className="mx-auto mt-7 max-w-2xl text-left sm:mt-8">
          <SearchBar />
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-medium text-slate-500 sm:gap-x-6 sm:text-sm">
          <span>14 districts</span>
          <span className="h-1 w-1 rounded-full bg-slate-300" />
          <span>Real IT companies</span>
          <span className="h-1 w-1 rounded-full bg-slate-300" />
          <span>Free for students</span>
        </div>
      </div>

      <div className="relative mx-auto mt-auto min-h-[42svh] w-full max-w-6xl flex-1 overflow-hidden pt-4 sm:min-h-[50svh]">
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-16 bg-gradient-to-b from-white to-transparent" />
        <CrowdCanvas src="/images/peeps.png" rows={15} cols={7} />
      </div>
    </section>
  );
}
