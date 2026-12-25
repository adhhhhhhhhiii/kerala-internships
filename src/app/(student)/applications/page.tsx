import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { PaymentBadge } from "@/components/internship/PaymentBadge";
import { StatusBadge } from "@/components/application/StatusBadge";
import { MODE_LABELS } from "@/lib/constants/enums";
import { formatDate } from "@/lib/utils";
import type { ApplicationWithInternship } from "@/lib/types";

export const metadata = { title: "My applications" };

export default async function ApplicationsPage() {
  const profile = await requireRole("student");
  const supabase = await createClient();

  const { data } = await supabase
    .from("applications")
    .select(
      "*, internships(id, title, district, mode, payment_type, amount, companies(id, name))",
    )
    .eq("student_user_id", profile.id)
    .order("created_at", { ascending: false });

  const applications = (data ?? []) as ApplicationWithInternship[];

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
      <h1 className="text-xl font-bold text-slate-900">My applications</h1>
      <p className="mt-1 text-sm text-slate-600">
        Track every application from submitted to selected.
      </p>

      {applications.length === 0 ? (
        <div className="card mt-6 p-8 text-center">
          <p className="font-medium text-slate-800">No applications yet</p>
          <p className="mt-1 text-sm text-slate-600">
            Find an internship you like and hit Apply.
          </p>
          <Link href="/internships" className="btn-primary mt-4 inline-flex">
            Browse internships
          </Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {applications.map((app) => {
            // RLS keeps posts visible to applicants even after they
            // close (internships_select_applied); the fallbacks below
            // are belt-and-braces against a null embed.
            const post = app.internships;
            return (
              <li key={app.id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm text-slate-500">
                      {post?.companies?.name ?? "Company"}
                    </p>
                    {post ? (
                      <Link
                        href={`/internships/${post.id}`}
                        className="block font-semibold text-slate-900 hover:text-indigo-600 hover:underline"
                      >
                        {post.title}
                      </Link>
                    ) : (
                      <p className="block font-semibold text-slate-900">
                        Internship no longer available
                      </p>
                    )}
                    <p className="mt-1 text-sm text-slate-600">
                      {post ? `${post.district} Â· ${MODE_LABELS[post.mode]} Â· ` : ""}
                      Applied {formatDate(app.created_at)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={app.status} />
                    {post && (
                      <PaymentBadge
                        paymentType={post.payment_type}
                        amount={post.amount}
                      />
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

