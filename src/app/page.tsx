import Link from "next/link";
import { createAnonClient } from "@/lib/supabase/anon";
import { SearchBar } from "@/components/internship/SearchBar";
import { InternshipCard } from "@/components/internship/InternshipCard";
import type { InternshipWithCompany } from "@/lib/types";

export const metadata = { title: "OpenBot AI" };

// Public landing data, readable by the anon role through RLS. Re-render
// at most every 60s and serve from Vercel's edge cache in between -
// visitors get the page from a server near them instead of a fresh
// render per request.
export const revalidate = 60;

export default async function HomePage() {
  const supabase = createAnonClient();
  const { data } = await supabase
    .from("internships")
    .select("*, companies!inner(id, name, district, tech_park, status)")
    .eq("status", "open")
    .eq("companies.status", "approved")
    .order("created_at", { ascending: false })
    .order("id", { ascending: true })
    .limit(6);

  const latest = (data ?? []) as InternshipWithCompany[];

  return (
    <div className="flex flex-1 flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden px-4 py-14 text-white sm:py-20">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-700 via-indigo-600 to-cyan-500" />
        <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-20 -left-16 h-72 w-72 rounded-full bg-cyan-300/20 blur-3xl" />
        <div className="relative mx-auto max-w-4xl text-center">
          <p className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-indigo-50 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
            Built for Kerala&apos;s next builders
          </p>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            Find your next internship,
            <span className="block text-cyan-200">powered by OpenBot AI</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-indigo-100 sm:text-lg">
            Smart matching between students and IT companies across Kerala.
            Search by district, tech park, skills, mode and pay.
          </p>
          <div className="mx-auto mt-8 max-w-2xl text-left">
            <SearchBar />
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-indigo-100/90">
            <span>14 districts</span>
            <span className="hidden h-1 w-1 rounded-full bg-indigo-200/70 sm:inline-block" />
            <span>Real IT companies</span>
            <span className="hidden h-1 w-1 rounded-full bg-indigo-200/70 sm:inline-block" />
            <span>Free for students</span>
          </div>
        </div>
      </section>

      {/* Latest posts */}
      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">Opportunities</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Latest internships</h2>
          </div>
          <Link
            href="/internships"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
          >
            View all &rarr;
          </Link>
        </div>

        {latest.length === 0 ? (
          <div className="card p-10 text-center text-sm text-slate-600">
            <p className="font-medium text-slate-800">No internships yet</p>
            <p className="mt-1">
              New posts will appear here as companies get approved.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((item) => (
              <InternshipCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* Companies CTA */}
      <section className="px-4 pb-12">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 to-cyan-500 px-6 py-8 text-center text-white shadow-lg shadow-indigo-100 sm:flex-row sm:justify-between sm:px-10 sm:text-left">
          <div>
            <h2 className="text-xl font-bold tracking-tight">
              Hiring interns at your company?
            </h2>
            <p className="mt-1 text-sm text-indigo-100">
              Create a profile, get approved, and meet motivated students from across Kerala.
            </p>
          </div>
          <Link href="/signup" className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50">
            List an internship
          </Link>
        </div>
      </section>
    </div>
  );
}

