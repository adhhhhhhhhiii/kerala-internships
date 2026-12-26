import { Suspense, Fragment } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SearchBar } from "@/components/internship/SearchBar";
import { FilterBar, type FilterValues } from "@/components/internship/FilterBar";
import { InternshipCard } from "@/components/internship/InternshipCard";
import { AdBanner } from "@/components/ads/AdBanner";
import { AdCard } from "@/components/ads/AdCard";
import { getAds } from "@/lib/ads";
import { DURATION_OPTIONS } from "@/lib/constants/enums";
import { sanitizeLike } from "@/lib/utils";
import type { InternshipWithCompany } from "@/lib/types";

export const metadata = { title: "Browse internships" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const PAGE_SIZE = 24;

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value.trim().slice(0, 100) : "";
}

function pageNumber(value: string | string[] | undefined): number {
  const parsed = Number.parseInt(first(value), 10);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 1000) : 1;
}

/** Builds a pagination link that keeps every active filter. */
function hrefForPage(page: number, values: FilterValues): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/internships?${qs}` : "/internships";
}

/**
 * The page itself never awaits, so the shell (heading + skeleton) is
 * sent immediately. The query streams in behind an inner Suspense —
 * and because there is NO segment-level loading.tsx, sibling routes
 * like /internships/[id] block and can return a real 404 status.
 */
export default function InternshipsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
      <h1 className="mb-4 text-xl font-bold text-ink">
        Browse internships
      </h1>
      <Suspense fallback={<ResultsSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <div className="card h-96 animate-pulse bg-surface-muted" />
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card h-40 animate-pulse bg-surface-muted" />
        ))}
      </div>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;

  const values: FilterValues = {
    q: first(sp.q),
    skill: first(sp.skill),
    district: first(sp.district),
    techPark: first(sp.techPark),
    mode: first(sp.mode),
    duration: first(sp.duration),
    payment: first(sp.payment),
  };
  const page = pageNumber(sp.page);
  const from = (page - 1) * PAGE_SIZE;

  const supabase = await createClient();

  // RLS already hides expired deadlines; the query only returns visible posts.
  const filtered = () => {
    let query = supabase
      .from("internships")
      .select("*, companies!inner(id, name, district, tech_park, status)", {
        count: "exact",
      })
      .eq("status", "open")
      .eq("companies.status", "approved");

    const q = sanitizeLike(values.q ?? "");
    if (q) {
      query = query.or(
        `title.ilike.%${q}%,description.ilike.%${q}%,skills.ilike.%${q}%`,
      );
    }
    if (values.skill) {
      query = query.ilike("skills", `%${sanitizeLike(values.skill)}%`);
    }
    if (values.district) query = query.eq("district", values.district);
    if (values.techPark) query = query.eq("tech_park", values.techPark);
    if (values.mode) query = query.eq("mode", values.mode);
    if (values.payment) query = query.eq("payment_type", values.payment);

    const range = DURATION_OPTIONS.find((d) => d.value === values.duration);
    if (range) {
      query = query.gte("duration_weeks", range.min).lte("duration_weeks", range.max);
    }
    return query;
  };

  const { data, count, error } = await filtered()
    .order("created_at", { ascending: false })
    .order("id", { ascending: true })
    .range(from, from + PAGE_SIZE - 1);

  const items = (error ? [] : (data ?? [])) as InternshipWithCompany[];
  let total = count ?? items.length;
  // PostgREST returns PGRST103 when the requested page is past the end;
  // get the real total so we can offer a link back to the last page.
  if (error?.code === "PGRST103") {
    const { count: exact } = await filtered().limit(0);
    total = exact ?? 0;
  }
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const showingFrom = total === 0 ? 0 : from + 1;
  const showingTo = Math.min(from + items.length, total);

  // Two slots, two independent draws: a banner above the results and a
  // single card after the 6th result. Each returns [] when nothing is
  // running for that placement, so both are skipped without a gap.
  const [topAd] = await getAds("search_banner", 1);
  const inlineAd = items.length > 6 ? (await getAds("search_card", 1))[0] : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      {/* Filter rail (mobile: collapses above the results) */}
      <aside className="lg:sticky lg:top-20 lg:self-start">
        {/* Remount on URL changes (Clear, Back/Forward) so dependent
            select state resets to the new filter values. */}
        <FilterBar key={JSON.stringify(values)} values={values} />
      </aside>

      {/* Results */}
      <section>
        <div className="mb-3">
          <SearchBar initialQuery={values.q} />
        </div>

        {topAd && (
          <div className="mb-3">
            <AdBanner ad={topAd} />
          </div>
        )}

        <p className="mb-3 text-sm text-ink-muted">
          {total === 1
            ? "1 internship found"
            : items.length === 0
              ? `${total} internships found`
              : `${showingFrom}-${showingTo} of ${total} internships found`}
        </p>

        {items.length === 0 ? (
          <div className="card p-8 text-center text-sm text-ink-muted">
            <p className="font-medium text-ink">
              {page > 1 && total > 0 ? "No posts on this page" : "No matches"}
            </p>
            <p className="mt-1">
              {page > 1 && total > 0 ? (
                <Link
                  href={hrefForPage(totalPages, values)}
                  className="font-medium text-accent hover:underline"
                >
                  Go to page {totalPages}
                </Link>
              ) : (
                "Try removing a filter or searching for a broader keyword."
              )}
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {items.map((item, index) => (
              <Fragment key={item.id}>
                <InternshipCard item={item} />
                {/* One inline slot, after the 6th result — never more
                    than the two ads per page this page allows. */}
                {index === 5 && inlineAd && <AdCard ad={inlineAd} />}
              </Fragment>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <nav
            aria-label="Results pages"
            className="mt-5 flex items-center justify-between gap-3 text-sm"
          >
            {page > 1 ? (
              <Link
                href={hrefForPage(page - 1, values)}
                className="btn-secondary px-3! py-1.5!"
              >
                ← Previous
              </Link>
            ) : (
              <span className="text-ink-subtle">← Previous</span>
            )}
            <span className="text-ink-muted">
              Page {page} of {totalPages}
            </span>
            {page < totalPages ? (
              <Link
                href={hrefForPage(page + 1, values)}
                className="btn-secondary px-3! py-1.5!"
              >
                Next →
              </Link>
            ) : (
              <span className="text-ink-subtle">Next →</span>
            )}
          </nav>
        )}
      </section>
    </div>
  );
}

