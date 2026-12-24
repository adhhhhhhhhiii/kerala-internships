import Link from "next/link";
import { createAnonClient } from "@/lib/supabase/anon";
import { SearchBar } from "@/components/internship/SearchBar";
import { InternshipCard } from "@/components/internship/InternshipCard";
import type { InternshipWithCompany } from "@/lib/types";

export const metadata = { title: "Kerala Internships" };

// Public landing data, readable by the anon role through RLS. Re-render
// at most every 60s and serve from Vercel's edge cache in between —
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
      <section className="bg-blue-700 px-4 py-12 text-white sm:py-16">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Find your next IT internship in Kerala
          </h1>
          <p className="mt-3 text-blue-100 sm:text-lg">
            Internships at companies across all 14 districts — filter by tech
            park, skills, mode and pay.
          </p>
          <div className="mt-6 text-left">
            <SearchBar />
          </div>
        </div>
      </section>

      {/* Latest posts */}
      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-zinc-900">Latest internships</h2>
          <Link
            href="/internships"
            className="text-sm font-semibold text-blue-700 hover:underline"
          >
            View all →
          </Link>
        </div>

        {latest.length === 0 ? (
          <div className="card p-8 text-center text-sm text-zinc-600">
            <p className="font-medium text-zinc-800">No internships yet</p>
            <p className="mt-1">
              Run <code className="rounded bg-zinc-100 px-1">seed-demo.sql</code>{" "}
              or check back soon — new posts appear here first.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((item) => (
              <InternshipCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* Companies CTA */}
      <section className="border-t border-zinc-200 bg-white px-4 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <h2 className="text-lg font-bold text-zinc-900">
              Hiring interns at your company?
            </h2>
            <p className="text-sm text-zinc-600">
              Register, get approved by our team, and start receiving
              applications.
            </p>
          </div>
          <Link href="/signup" className="btn-primary shrink-0">
            List an internship
          </Link>
        </div>
      </section>
    </div>
  );
}
