import Link from "next/link";
import { createAnonClient } from "@/lib/supabase/anon";
import { InternshipCard } from "@/components/internship/InternshipCard";
import { HeroBrusha } from "@/components/ui/hero-brusha";
import type { InternshipWithCompany } from "@/lib/types";

export const metadata = { title: "Kerala Internships" };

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
      <HeroBrusha />

      {/* Latest posts */}
      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">
        <div className="mb-5 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end sm:gap-4">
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
      <section className="px-4 pb-10 sm:pb-12">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 to-cyan-500 px-5 py-7 text-center text-white shadow-lg shadow-indigo-100 sm:flex-row sm:justify-between sm:px-10 sm:py-8 sm:text-left">
          <div>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              Hiring interns at your company?
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-indigo-100">
              Create a profile, get approved, and meet motivated students from across Kerala.
            </p>
          </div>
          <Link href="/signup" className="inline-flex w-full shrink-0 items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 sm:w-auto">
            List an internship
          </Link>
        </div>
      </section>
    </div>
  );
}
