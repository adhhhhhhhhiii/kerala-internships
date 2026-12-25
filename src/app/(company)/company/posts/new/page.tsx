import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { InternshipForm } from "@/components/internship/InternshipForm";

export const metadata = { title: "New internship post" };

export default async function NewInternshipPage() {
  const profile = await requireRole("company");
  const supabase = await createClient();

  const { data: company } = await supabase
    .from("companies")
    .select("id")
    .eq("owner_user_id", profile.id)
    .maybeSingle();
  if (!company) redirect("/company/new");

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
      <Link
        href="/company"
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        â† Back to dashboard
      </Link>
      <h1 className="mb-1 mt-2 text-xl font-bold text-slate-900">
        New internship post
      </h1>
      <p className="mb-4 text-sm text-slate-600">
        Posts from unapproved companies stay hidden until an admin approves
        your profile.
      </p>
      <div className="card p-5">
        <InternshipForm mode="create" />
      </div>
    </div>
  );
}

