import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { StatusSelect } from "@/components/application/StatusSelect";
import { ResumeLink } from "@/components/application/ResumeLink";
import { StatusBadge } from "@/components/application/StatusBadge";
import { formatDate, skillList } from "@/lib/utils";
import type { ApplicationStatus } from "@/lib/constants/enums";

export const metadata = { title: "Applicants" };

/** Shapes actually returned by the select() below (subset of tables). */
type ApplicantRow = {
  id: string;
  status: ApplicationStatus;
  created_at: string;
  resume_name: string;
  students: {
    user_id: string;
    college: string | null;
    course: string | null;
    graduation_year: number | null;
    district: string | null;
    bio: string | null;
    skills: string | null;
    profiles: { full_name: string } | null;
  } | null;
};

type PostWithApplicants = {
  id: string;
  title: string;
  status: string;
  applications: ApplicantRow[];
};

export default async function ApplicantsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ post?: string }>;
}) {
  const { id } = await params;
  const { post: postFilter } = await searchParams;
  await requireRole("company");
  const supabase = await createClient();

  // RLS: only the caller's own company + its posts + their applicants.
  const { data: company } = await supabase
    .from("companies")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();
  if (!company) notFound();

  const { data: posts } = await supabase
    .from("internships")
    .select(
      `id, title, status,
       applications(
         id, status, created_at, resume_name,
         students(
           user_id, college, course, graduation_year, district, bio, skills,
           profiles(full_name)
         )
       )`,
    )
    .eq("company_id", id)
    .order("created_at", { ascending: false, referencedTable: "applications" });

  const all = (posts ?? []) as unknown as PostWithApplicants[];
  // Optional ?post= keeps the per-post "Applicants" button honest.
  const rows = postFilter ? all.filter((p) => p.id === postFilter) : all;
  const total = rows.reduce((sum, post) => sum + post.applications.length, 0);

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
      <Link
        href="/company"
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        ← Back to dashboard
      </Link>
      <div className="mb-4 mt-2">
        <h1 className="text-xl font-bold text-slate-900">Applicants</h1>
        <p className="text-sm text-slate-600">
          {company.name} · {total} application{total === 1 ? "" : "s"} across{" "}
          {rows.length} post{rows.length === 1 ? "" : "s"}
        </p>
      </div>

      {rows.length === 0 && (
        <div className="card p-8 text-center text-sm text-slate-600">
          {postFilter ? (
            <>
              No posts match this filter.{" "}
              <Link
                href={`/company/${id}/applicants`}
                className="font-medium text-indigo-600 hover:underline"
              >
                Show all posts
              </Link>
            </>
          ) : (
            "No posts yet — create one to start receiving applicants."
          )}
        </div>
      )}

      <div className="space-y-6">
        {rows.map((post) => (
          <section key={post.id}>
            <div className="mb-2 flex items-center gap-2">
              <h2 className="font-semibold text-slate-900">{post.title}</h2>
              <span className="text-xs text-slate-500">
                {post.status === "open" ? "Open" : "Closed"}
              </span>
            </div>

            {post.applications.length === 0 ? (
              <div className="card p-4 text-sm text-slate-600">
                No applications yet.
              </div>
            ) : (
              <ul className="space-y-3">
                {post.applications.map((app) => {
                  const student = app.students;
                  const skills = skillList(student?.skills ?? null);
                  return (
                    <li key={app.id} className="card p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-900">
                              {student?.profiles?.full_name ?? "Student"}
                            </span>
                            <StatusBadge status={app.status} />
                          </div>
                          <p className="mt-1 text-sm text-slate-600">
                            {[
                              student?.college,
                              student?.course,
                              student?.district,
                              student?.graduation_year
                                ? `Batch of ${student.graduation_year}`
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "No education details added"}
                          </p>
                          {student?.bio && (
                            <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                              {student.bio}
                            </p>
                          )}
                          {skills.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {skills.map((skill) => (
                                <span
                                  key={skill}
                                  className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          )}
                          <p className="mt-2 text-xs text-slate-500">
                            Applied {formatDate(app.created_at)} · Resume:{" "}
                            {app.resume_name}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-start gap-3">
                          <ResumeLink applicationId={app.id} />
                          <StatusSelect
                            applicationId={app.id}
                            initialStatus={app.status}
                          />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
