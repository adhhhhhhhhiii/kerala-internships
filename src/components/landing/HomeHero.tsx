import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Search } from "lucide-react";
import { createAnonClient } from "@/lib/supabase/anon";
import { InternshipCard } from "@/components/internship/InternshipCard";
import type { InternshipWithCompany } from "@/lib/types";

/**
 * The public home: hero + live summary strip + latest roles + hubs.
 * Server-rendered and cacheable — the stats come from one anon query,
 * the same way <HomeContent /> already did.
 */

const FEATURED_HUBS = [
  {
    id: "infopark",
    title: "Infopark Kochi",
    district: "Ernakulam",
    techPark: "Infopark",
    summary:
      "Product teams, SaaS startups, and frontend engineering hubs along Kakkanad.",
    image: "/images/hub_technopark_1798185649336.jpg",
  },
  {
    id: "technopark",
    title: "Technopark Campus",
    district: "Thiruvananthapuram",
    techPark: "Technopark",
    summary:
      "Data science, enterprise engineering, and mobile product studios in Kazhakkoottam.",
    image: "/images/hub_infopark_1798185650057.jpg",
  },
  {
    id: "cyberpark",
    title: "Cyberpark Kozhikode",
    district: "Kozhikode",
    techPark: "Cyberpark",
    summary:
      "QA automation, digital studios, and fast-growing Malabar engineering teams.",
    image: "/images/hub_cyberpark_1798185648516.jpg",
  },
] as const;

const POPULAR = ["React", "Python", "Figma", "Node.js"];

export async function HomeHero() {
  const supabase = createAnonClient();

  const [{ data: rows }, { count: approvedCompanies }] = await Promise.all([
    supabase
      .from("internships")
      .select("*, companies!inner(id, name, district, tech_park, status)")
      .eq("status", "open")
      .eq("companies.status", "approved")
      .order("created_at", { ascending: false })
      .order("id", { ascending: true }),
    supabase
      .from("companies")
      .select("id", { count: "exact", head: true })
      .eq("status", "approved"),
  ]);

  const open = (rows ?? []) as InternshipWithCompany[];

  const stipendRoles = open.filter((i) => i.payment_type === "stipend");
  const avgStipend =
    stipendRoles.length === 0
      ? 0
      : Math.round(
          stipendRoles.reduce((sum, i) => sum + (i.amount ?? 0), 0) /
            stipendRoles.length,
        );
  const districtsCovered = new Set(open.map((i) => i.district)).size;

  const countForHub = (district: string, techPark: string) =>
    open.filter(
      (i) => i.district === district && i.tech_park === techPark,
    ).length;

  const latest = open.slice(0, 6);

  return (
    <div className="flex flex-col">
      {/* Hero split */}
      <section className="mx-auto w-full max-w-[1200px] px-4 pt-10 pb-8 sm:px-6 sm:pt-14 lg:px-8 lg:pt-16">
        <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col justify-center lg:col-span-6">
            <h1 className="text-balance font-display text-[clamp(2.35rem,4.4vw,3.85rem)] leading-[1.03] font-bold tracking-[-0.035em] text-ink">
              Find real tech internships across Kerala.
            </h1>

            <p className="mt-5 max-w-[50ch] text-base leading-relaxed text-ink-muted sm:text-[17px]">
              Browse verified roles across Infopark, Technopark, Cyberpark, and
              remote teams in all 14 districts &mdash; with stipend, free, or
              fee terms stated clearly before you apply.
            </p>

            {/* Primary search bar — a plain GET, so it works without JS */}
            <form
              action="/internships"
              method="get"
              className="mt-8 flex flex-col gap-2 rounded-lg border border-line-strong bg-surface p-1.5 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5 px-3">
                <Search
                  className="h-4 w-4 shrink-0 text-ink-subtle"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  name="q"
                  placeholder="Search role, skill, or company"
                  aria-label="Search internships by role, skill, or company"
                  className="min-w-0 w-full bg-transparent py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-accent-hover"
              >
                Search roles
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            {/* Quick filter links */}
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ink-muted">
              <span className="text-ink-subtle">Popular:</span>
              {POPULAR.map((skill) => (
                <Link
                  key={skill}
                  href={`/internships?q=${encodeURIComponent(skill)}`}
                  className="font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                >
                  {skill}
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[260px] overflow-hidden rounded-lg border border-line bg-surface-muted lg:min-h-[380px]">
              <Image
                src="/images/hero_kochi_tech_1798185650001.jpg"
                alt="Modern software engineering studio in Kochi overlooking calm Kerala backwaters and palm trees"
                fill
                priority
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/75 via-ink/30 to-transparent px-5 pt-12 pb-4">
                <p className="text-xs font-medium text-white/95">
                  Kochi &middot; Thiruvananthapuram &middot; Kozhikode &middot;
                  Remote across 14 districts
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Summary strip */}
        <dl className="mt-10 grid grid-cols-2 divide-y divide-line border-y border-line sm:grid-cols-4 sm:divide-y-0 sm:divide-x">
          <div className="py-5 pr-4 sm:px-6 sm:first:pl-0">
            <dt className="text-xs font-medium text-ink-subtle">
              Open internships
            </dt>
            <dd className="mt-1 font-mono text-2xl font-medium tabular-nums text-ink">
              {open.length}
            </dd>
          </div>
          <div className="py-5 pl-4 sm:px-6">
            <dt className="text-xs font-medium text-ink-subtle">
              Approved companies
            </dt>
            <dd className="mt-1 font-mono text-2xl font-medium tabular-nums text-ink">
              {approvedCompanies ?? 0}
            </dd>
          </div>
          <div className="py-5 pr-4 sm:px-6">
            <dt className="text-xs font-medium text-ink-subtle">
              Paid stipend roles
            </dt>
            <dd className="mt-1 font-mono text-2xl font-medium tabular-nums text-accent">
              {stipendRoles.length}
              <span className="ml-2 font-sans text-xs font-normal text-ink-subtle">
                avg&nbsp;&#8377;{avgStipend.toLocaleString("en-IN")}/mo
              </span>
            </dd>
          </div>
          <div className="py-5 pl-4 sm:px-6 sm:last:pr-0">
            <dt className="text-xs font-medium text-ink-subtle">
              Districts hiring
            </dt>
            <dd className="mt-1 font-mono text-2xl font-medium tabular-nums text-ink">
              {districtsCovered}{" "}
              <span className="font-sans text-xs font-normal text-ink-subtle">
                of 14
              </span>
            </dd>
          </div>
        </dl>
      </section>

      {/* Latest open internships */}
      <section className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end sm:gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-[-0.025em] text-ink sm:text-3xl">
              Latest open internships
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Posted by admin-approved companies across Kerala.
            </p>
          </div>
          <Link
            href="/internships"
            className="text-sm font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:text-accent hover:decoration-accent"
          >
            View all {open.length} roles &rarr;
          </Link>
        </div>

        {latest.length === 0 ? (
          <div className="card p-10 text-center text-sm text-ink-muted">
            <p className="font-medium text-ink">No internships yet</p>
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

      {/* Featured tech hubs */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-[-0.025em] text-ink sm:text-3xl">
                Explore by tech hub
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Jump straight into open internships around Kerala&apos;s major
                IT campuses.
              </p>
            </div>
            <Link
              href="/internships"
              className="text-sm font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:text-accent hover:decoration-accent"
            >
              Browse all 14 districts
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {FEATURED_HUBS.map((hub) => (
              <Link
                key={hub.id}
                href={`/internships?district=${encodeURIComponent(hub.district)}&techPark=${encodeURIComponent(hub.techPark)}`}
                className="group flex flex-col text-left"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-line bg-surface-muted">
                  <Image
                    src={hub.image}
                    alt={`${hub.title} in ${hub.district}, Kerala`}
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="mt-3.5 flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-ink group-hover:text-accent">
                    {hub.title}
                  </h3>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-ink-subtle">
                    {countForHub(hub.district, hub.techPark)} open
                  </span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                  {hub.summary}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Payment transparency */}
      <section className="mx-auto w-full max-w-[1200px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-2xl font-bold tracking-[-0.025em] text-ink sm:text-3xl">
              Clear pay terms on every listing.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Students shouldn&apos;t have to chase recruiters just to learn
              whether a role pays a stipend or charges a training fee. Every
              post is categorized upfront.
            </p>
          </div>
          <div className="divide-y divide-line border-y border-line lg:col-span-8">
            <div className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-display text-base font-semibold text-ink">
                  01. Paid stipend roles
                </h3>
                <p className="mt-0.5 text-sm text-ink-muted">
                  Monthly stipend disclosed in INR directly on each card and
                  detail page.
                </p>
              </div>
              <Link
                href="/internships?payment=stipend"
                className="shrink-0 cursor-pointer text-sm font-semibold whitespace-nowrap text-accent hover:text-accent-hover"
              >
                Filter stipend roles &rarr;
              </Link>
            </div>
            <div className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-display text-base font-semibold text-ink">
                  02. Free learning internships
                </h3>
                <p className="mt-0.5 text-sm text-ink-muted">
                  Zero fee required, ideal for first-time builders gaining real
                  project exposure.
                </p>
              </div>
              <Link
                href="/internships?payment=free"
                className="shrink-0 cursor-pointer text-sm font-semibold whitespace-nowrap text-teal-ink hover:underline"
              >
                Filter free roles &rarr;
              </Link>
            </div>
            <div className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-display text-base font-semibold text-ink">
                  03. Fee-based training cohorts
                </h3>
                <p className="mt-0.5 text-sm text-ink-muted">
                  Explicitly labeled when the student pays a program fee, so
                  nothing is hidden.
                </p>
              </div>
              <Link
                href="/internships?payment=student_pays"
                className="shrink-0 cursor-pointer text-sm font-semibold whitespace-nowrap text-amber-ink hover:underline"
              >
                Filter fee-based &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Company CTA */}
      <section className="mx-auto w-full max-w-[1200px] px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-lg bg-ink px-6 py-10 text-white sm:px-10 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-bold tracking-[-0.025em] sm:text-3xl">
              Hiring interns for your team in Kerala?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/80">
              Publish roles by district and tech park, receive resume-ready
              applications, and shortlist students from colleges across the
              state.
            </p>
          </div>
          <Link
            href="/signup"
            className="inline-flex shrink-0 items-center justify-center rounded-md bg-white px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-accent-tint"
          >
            List an internship
          </Link>
        </div>
      </section>
    </div>
  );
}
