import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { InternshipCard } from "@/components/internship/InternshipCard";
import { COMPANY_STATUS_BADGES, COMPANY_STATUS_LABELS } from "@/lib/constants/enums";
import { cn, formatDate } from "@/lib/utils";
import type { Company, InternshipWithCompany } from "@/lib/types";

export default async function CompanyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!UUID_RE.test(id)) notFound();

  const supabase = await createClient();

  // RLS: approved companies are public; owners also see their own.
  const { data: company } = await supabase
    .from("companies")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!company) notFound();

  const result = await getProfile();
  const isOwner = result?.profile.id === company.owner_user_id;

  let query = supabase
    .from("internships")
    .select("*, companies!inner(id, name, district, tech_park, status)")
    .eq("company_id", id)
    .order("created_at", { ascending: false });
  if (!isOwner) query = query.eq("status", "open");

  const { data } = await query;
  const posts = (data ?? []) as InternshipWithCompany[];
  const openCount = posts.filter((p) => p.status === "open").length;

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
      <header className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {company.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {company.district}
              {company.tech_park ? ` · ${company.tech_park}` : ""} · Joined{" "}
              {formatDate(company.created_at)}
            </p>
          </div>
          <span
            className={cn(
              "badge",
              COMPANY_STATUS_BADGES[company.status as Company["status"]],
            )}
          >
            {COMPANY_STATUS_LABELS[company.status as Company["status"]]}
          </span>
        </div>

        {company.website && (
          <a
            href={company.website}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm font-semibold text-indigo-600 hover:underline"
          >
            {company.website.replace(/^https?:\/\//, "")} ↗
          </a>
        )}

        <p className="mt-3 text-sm leading-6 whitespace-pre-line text-slate-800">
          {company.description}
        </p>

        {isOwner && (
          <div className="mt-4 flex gap-2">
            <Link href="/company/profile/edit" className="btn-secondary">
              Edit profile
            </Link>
            <Link
              href={`/company/${company.id}/applicants`}
              className="btn-secondary"
            >
              View applicants
            </Link>
          </div>
        )}
      </header>

      <h2 className="mb-3 mt-6 text-lg font-bold text-slate-900">
        {isOwner
          ? openCount === posts.length
            ? `${posts.length} open post${posts.length === 1 ? "" : "s"}`
            : `${posts.length} post${posts.length === 1 ? "" : "s"} · ${openCount} open`
          : `${posts.length} open post${posts.length === 1 ? "" : "s"}`}
      </h2>

      {posts.length === 0 ? (
        <div className="card p-6 text-center text-sm text-slate-600">
          No {isOwner ? "" : "open "}internships posted yet.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {posts.map((item) => (
            <InternshipCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
