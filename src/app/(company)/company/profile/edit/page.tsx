import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { CompanyForm } from "@/components/company/CompanyForm";
import type { Company } from "@/lib/types";

export const metadata = { title: "Edit company profile" };

export default async function EditCompanyPage() {
  const profile = await requireRole("company");
  const supabase = await createClient();

  // RLS scopes this to the caller's own company; someone else's id
  // returns null -> 404.
  const { data } = await supabase
    .from("companies")
    .select("*")
    .eq("owner_user_id", profile.id)
    .maybeSingle();
  if (!data) notFound();

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
      <Link
        href="/company"
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        â† Back to dashboard
      </Link>
      <h1 className="mb-4 mt-2 text-xl font-bold text-slate-900">
        Edit company profile
      </h1>
      <div className="card p-5">
        <CompanyForm mode="edit" initial={data as Company} />
      </div>
    </div>
  );
}

