import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { skillList } from "@/lib/utils";

export const metadata = { title: "My profile" };

export default async function ProfilePage() {
  const profile = await requireRole("student");
  const user = await getCurrentUser();
  const supabase = await createClient();

  const { data: student } = await supabase
    .from("students")
    .select("*")
    .eq("user_id", profile.id)
    .maybeSingle();

  const skills = skillList(student?.skills ?? null);

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">My profile</h1>
        <Link href="/profile/edit" className="btn-primary">
          Edit profile
        </Link>
      </div>

      <div className="space-y-4">
        <section className="card p-4">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">
            Account
          </h2>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Name</dt>
              <dd className="font-medium text-slate-900">{profile.full_name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900">
                {user?.email ?? "â€”"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="card p-4">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">
            Education & skills
          </h2>
          {!student?.college && !student?.course && skills.length === 0 ? (
            <p className="text-sm text-slate-600">
              Your profile is empty â€” fill it in so companies see who you are.
            </p>
          ) : (
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">College</dt>
                <dd className="font-medium text-slate-900">
                  {student?.college ?? "â€”"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Course</dt>
                <dd className="font-medium text-slate-900">
                  {student?.course ?? "â€”"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Graduating</dt>
                <dd className="font-medium text-slate-900">
                  {student?.graduation_year ?? "â€”"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">District</dt>
                <dd className="font-medium text-slate-900">
                  {student?.district ?? "â€”"}
                </dd>
              </div>
              {skills.length > 0 && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Skills</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
              {student?.bio && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">About</dt>
                  <dd className="mt-1 whitespace-pre-line text-slate-800">
                    {student.bio}
                  </dd>
                </div>
              )}
            </dl>
          )}
        </section>

        <section
          className={`card p-4 ${
            student?.resume_path ? "border-green-200 bg-green-50" : ""
          }`}
        >
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">
            Resume
          </h2>
          {student?.resume_path ? (
            <p className="text-sm text-green-800">
              âœ“ <span className="font-medium">{student.resume_name}</span> on
              file. Only you and companies you apply to can access it.
            </p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-slate-600">
                No resume uploaded yet â€” you need one to apply.
              </p>
              <Link href="/profile/edit" className="btn-secondary">
                Upload now
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

