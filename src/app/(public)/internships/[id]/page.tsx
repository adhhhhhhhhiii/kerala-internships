import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { PaymentBadge } from "@/components/internship/PaymentBadge";
import { ApplyButton } from "@/components/application/ApplyButton";
import { MODE_LABELS } from "@/lib/constants/enums";
import { formatDate, formatDuration, skillList } from "@/lib/utils";
import type { InternshipWithCompany } from "@/lib/types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function InternshipDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const supabase = await createClient();
  // RLS does the visibility check: closed posts and posts of
  // unapproved companies simply return no row -> 404.
  const { data } = await supabase
    .from("internships")
    .select("*, companies!inner(id, name, description, website, district, tech_park, status)")
    .eq("id", id)
    .maybeSingle();

  if (!data) notFound();
  const item = data as InternshipWithCompany & {
    companies: InternshipWithCompany["companies"] & {
      description: string;
      website: string | null;
    };
  };

  const result = await getProfile();
  const profile = result?.profile ?? null;

  let hasResume = false;
  let hasApplied = false;
  if (profile?.role === "student") {
    const { data: student } = await supabase
      .from("students")
      .select("resume_path")
      .eq("user_id", profile.id)
      .maybeSingle();
    hasResume = Boolean(student?.resume_path);

    const { data: application } = await supabase
      .from("applications")
      .select("id")
      .eq("internship_id", item.id)
      .eq("student_user_id", profile.id)
      .maybeSingle();
    hasApplied = Boolean(application);
  }

  const skills = skillList(item.skills);

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
      <Link
        href="/internships"
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        ← Back to results
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Main */}
        <article className="space-y-5">
          <header>
            <p className="text-sm font-medium text-slate-500">
              <Link
                href={`/companies/${item.companies.id}`}
                className="hover:text-indigo-600 hover:underline"
              >
                {item.companies.name}
              </Link>
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              {item.title}
            </h1>
            {item.status === "closed" && (
              <p className="mt-2 inline-block rounded bg-slate-200 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                Closed
              </p>
            )}
            <div className="mt-3">
              <PaymentBadge
                paymentType={item.payment_type}
                amount={item.amount}
                size="lg"
              />
            </div>
          </header>

          <div className="card p-4">
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">
              Details
            </h2>
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <div className="flex justify-between gap-2 sm:block">
                <dt className="font-medium text-slate-500">Location</dt>
                <dd className="text-slate-900 sm:mt-0.5">
                  {item.district}
                  {item.tech_park ? ` · ${item.tech_park}` : ""}
                </dd>
              </div>
              <div className="flex justify-between gap-2 sm:block">
                <dt className="font-medium text-slate-500">Mode</dt>
                <dd className="text-slate-900 sm:mt-0.5">
                  {MODE_LABELS[item.mode]}
                </dd>
              </div>
              <div className="flex justify-between gap-2 sm:block">
                <dt className="font-medium text-slate-500">Duration</dt>
                <dd className="text-slate-900 sm:mt-0.5">
                  {formatDuration(item.duration_weeks)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 sm:block">
                <dt className="font-medium text-slate-500">Apply by</dt>
                <dd className="text-slate-900 sm:mt-0.5">
                  {formatDate(item.apply_by) ?? "Open until filled"}
                </dd>
              </div>
            </dl>
          </div>

          <section className="card p-4">
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">
              About the role
            </h2>
            <p className="text-sm leading-6 whitespace-pre-line text-slate-800">
              {item.description}
            </p>
          </section>

          {skills.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">
                Skills
              </h2>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded bg-slate-200 px-2.5 py-1 text-sm font-medium text-slate-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          )}

          <section className="card p-4">
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">
              About {item.companies.name}
            </h2>
            <p className="text-sm leading-6 text-slate-800">
              {item.companies.description}
            </p>
            <div className="mt-3 flex flex-wrap gap-4 text-sm">
              <Link
                href={`/companies/${item.companies.id}`}
                className="font-semibold text-indigo-600 hover:underline"
              >
                Company page →
              </Link>
              {item.companies.website && (
                <a
                  href={item.companies.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-indigo-600 hover:underline"
                >
                  Visit website ↗
                </a>
              )}
            </div>
          </section>
        </article>

        {/* Apply sidebar */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="card space-y-3 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Pay</span>
              <PaymentBadge
                paymentType={item.payment_type}
                amount={item.amount}
              />
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Duration</span>
              <span className="font-medium text-slate-900">
                {formatDuration(item.duration_weeks)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Mode</span>
              <span className="font-medium text-slate-900">
                {MODE_LABELS[item.mode]}
              </span>
            </div>
            <hr className="border-slate-200/80" />

            {profile?.role === "student" ? (
              hasApplied ? (
                <div className="space-y-2 text-center">
                  <p className="text-sm font-medium text-green-700">
                    ✓ Applied to this internship
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.status === "closed"
                      ? "This post is now closed — your application is still tracked."
                      : "Track its status any time."}
                  </p>
                  <Link href="/applications" className="btn-primary w-full">
                    My applications
                  </Link>
                </div>
              ) : item.status === "closed" ? (
                <p className="text-center text-sm text-slate-600">
                  This internship is no longer accepting applications.
                </p>
              ) : hasResume ? (
                <ApplyButton internshipId={item.id} />
              ) : (
                <div className="space-y-2 text-center">
                  <p className="text-sm text-slate-600">
                    Upload your resume to apply.
                  </p>
                  <Link href="/profile/edit" className="btn-primary w-full">
                    Add resume
                  </Link>
                </div>
              )
            ) : profile ? (
              <p className="text-center text-sm text-slate-600">
                Only student accounts can apply.
              </p>
            ) : (
              <div className="space-y-2">
                <Link href="/login" className="btn-primary w-full">
                  Log in to apply
                </Link>
                <p className="text-center text-xs text-slate-500">
                  New here?{" "}
                  <Link href="/signup" className="font-medium text-indigo-600">
                    Sign up
                  </Link>
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
