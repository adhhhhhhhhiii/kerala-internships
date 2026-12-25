import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { InternshipForm } from "@/components/internship/InternshipForm";
import type { Internship } from "@/lib/types";

export const metadata = { title: "Edit internship post" };

export default async function EditInternshipPage({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  const { postId } = await params;
  await requireRole("company");
  const supabase = await createClient();

  // RLS returns only posts of the caller's own company.
  const { data } = await supabase
    .from("internships")
    .select("*")
    .eq("id", postId)
    .maybeSingle();
  if (!data) notFound();

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
      <Link
        href="/company"
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        ← Back to dashboard
      </Link>
      <h1 className="mb-4 mt-2 text-xl font-bold text-slate-900">
        Edit post
      </h1>
      <div className="card p-5">
        <InternshipForm mode="edit" initial={data as Internship} />
      </div>
    </div>
  );
}
