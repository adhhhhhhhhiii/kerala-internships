import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { PaymentBadge } from "@/components/internship/PaymentBadge";
import { StatusToggle } from "@/components/internship/StatusToggle";
import { COMPANY_STATUS_BADGES, COMPANY_STATUS_LABELS, MODE_LABELS } from "@/lib/constants/enums";
import { cn, formatDuration } from "@/lib/utils";
import type { Company, Internship } from "@/lib/types";

export const metadata = { title: "Company dashboard" };

type PostRow = Internship & { applications: [{ count: number }] };

export default async function CompanyDashboardPage() {
  const profile = await requireRole("company");
  const supabase = await createClient();

  const { data: company } = await supabase
    .from("companies")
    .select("*")
    .eq("owner_user_id", profile.id)
    .maybeSingle();

  // No company profile yet -> onboarding card.
  if (!company) {
    return (
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        <div className="card p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900">
            Create your company profile
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Tell students who you are. Our team reviews every company before
            its posts go public â€” usually within a day.
          </p>
          <Link href="/company/new" className="btn-primary mt-5 inline-flex">
            Get started
          </Link>
        </div>
      </div>
    );
  }

  const { data: posts } = await supabase
    .from("internships")
    .select("*, applications(count)")
    .eq("company_id", company.id)
    .order("created_at", { ascending: false });

  const rows = (posts ?? []) as PostRow[];

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{company.name}</h1>
          <span
            className={cn(
              "badge mt-1",
              COMPANY_STATUS_BADGES[company.status as Company["status"]],
            )}
          >
            {COMPANY_STATUS_LABELS[company.status as Company["status"]]}
          </span>
        </div>
        <div className="flex gap-2">
          <Link
            href="/company/profile/edit"
            className="btn-secondary"
          >
            Edit profile
          </Link>
          <Link href="/company/posts/new" className="btn-primary">
            New post
          </Link>
        </div>
      </div>

      {/* Status banners */}
      {company.status === "pending" && (
        <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Your company is awaiting approval. You can create posts now â€” they
          will become visible to students once an admin approves you.
        </div>
      )}
      {company.status === "rejected" && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <strong>Application rejected.</strong>{" "}
          {company.rejection_reason ?? "Please contact support."}
        </div>
      )}

      {/* Posts */}
      <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">
        Your posts ({rows.length})
      </h2>

      {rows.length === 0 ? (
        <div className="card p-8 text-center text-sm text-slate-600">
          No posts yet. Create your first internship to start receiving
          applications.
        </div>
      ) : (
        <ul className="space-y-3">
          {rows.map((post) => (
            <li key={post.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/internships/${post.id}`}
                      className="font-semibold text-slate-900 hover:text-indigo-600 hover:underline"
                    >
                      {post.title}
                    </Link>
                    <span
                      className={cn(
                        "badge",
                        post.status === "open"
                          ? "bg-green-100 text-green-800"
                          : "bg-slate-200 text-slate-600",
                      )}
                    >
                      {post.status === "open" ? "Open" : "Closed"}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    {post.district}
                    {post.tech_park ? ` Â· ${post.tech_park}` : ""} Â·{" "}
                    {MODE_LABELS[post.mode]} Â· {formatDuration(post.duration_weeks)}{" "}
                    Â· {post.applications[0]?.count ?? 0} applicant
                    {(post.applications[0]?.count ?? 0) === 1 ? "" : "s"}
                  </p>
                  <div className="mt-2">
                    <PaymentBadge
                      paymentType={post.payment_type}
                      amount={post.amount}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/company/${company.id}/applicants?post=${post.id}`}
                    className="btn-secondary px-3! py-1.5! text-xs!"
                  >
                    Applicants
                  </Link>
                  <Link
                    href={`/company/posts/${post.id}/edit`}
                    className="btn-secondary px-3! py-1.5! text-xs!"
                  >
                    Edit
                  </Link>
                  <StatusToggle internshipId={post.id} status={post.status} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

