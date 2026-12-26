import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { CompanyDecision } from "@/components/admin/CompanyDecision";
import {
  COMPANY_STATUS_BADGES,
  COMPANY_STATUS_LABELS,
} from "@/lib/constants/enums";
import { cn, formatDate } from "@/lib/utils";
import type { Company } from "@/lib/types";

export const metadata = { title: "Admin" };

export default async function AdminPage() {
  await requireRole("admin");
  const supabase = await createClient();

  const { data } = await supabase
    .from("companies")
    .select("*")
    .order("created_at", { ascending: false });

  const companies = (data ?? []) as Company[];
  const pending = companies.filter((c) => c.status === "pending");

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
      <h1 className="text-xl font-bold text-ink">Admin</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Only approved companies have public posts.{" "}
        <Link
          href="/internships"
          className="font-medium text-accent hover:underline"
        >
          See the public board →
        </Link>{" "}
        ·{" "}
        <Link
          href="/admin/ads"
          className="font-medium text-accent hover:underline"
        >
          Manage ads →
        </Link>
      </p>

      {/* Pending approval queue */}
      <section className="mt-6">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-subtle">
          Awaiting approval ({pending.length})
        </h2>

        {pending.length === 0 ? (
          <div className="card p-6 text-center text-sm text-ink-muted">
            Nothing waiting for review. 🎉
          </div>
        ) : (
          <ul className="space-y-3">
            {pending.map((company) => (
              <li key={company.id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">
                        {company.name}
                      </span>
                      <span
                        className={cn(
                          "badge",
                          COMPANY_STATUS_BADGES[company.status],
                        )}
                      >
                        {COMPANY_STATUS_LABELS[company.status]}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-ink-muted">
                      {company.district}
                      {company.tech_park ? ` · ${company.tech_park}` : ""} ·
                      registered {formatDate(company.created_at)}
                    </p>
                    {company.website && (
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 block text-sm font-medium text-accent hover:underline"
                      >
                        {company.website.replace(/^https?:\/\//, "")} ↗
                      </a>
                    )}
                    <p className="mt-2 line-clamp-3 text-sm text-ink-muted">
                      {company.description}
                    </p>
                  </div>

                  <CompanyDecision companyId={company.id} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* All companies */}
      <section className="mt-8">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-subtle">
          All companies ({companies.length})
        </h2>
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line/80 text-left text-xs uppercase tracking-wide text-ink-subtle">
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">Registered</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((company) => (
                <tr key={company.id} className="border-b border-surface-muted last:border-0">
                  <td className="px-4 py-3 font-medium text-ink">
                    {company.name}
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{company.district}</td>
                  <td className="px-4 py-3 text-ink-muted">
                    {formatDate(company.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "badge",
                        COMPANY_STATUS_BADGES[company.status],
                      )}
                    >
                      {COMPANY_STATUS_LABELS[company.status]}
                    </span>
                    {company.status === "rejected" && company.rejection_reason && (
                      <span className="ml-2 text-xs text-ink-subtle">
                        {company.rejection_reason}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {companies.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-ink-subtle">
                    No companies registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

