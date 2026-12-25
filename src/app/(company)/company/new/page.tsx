import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { CompanyForm } from "@/components/company/CompanyForm";

export const metadata = { title: "Create company profile" };

/** First-run step: register the (always pending) company row. */
export default async function NewCompanyPage() {
  const profile = await requireRole("company");
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("companies")
    .select("id")
    .eq("owner_user_id", profile.id)
    .maybeSingle();
  if (existing) redirect("/company");

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
      <h1 className="mb-1 text-xl font-bold text-slate-900">
        Create your company profile
      </h1>
      <p className="mb-4 text-sm text-slate-600">
        Submitted profiles are reviewed by our admin before posts go public.
      </p>
      <div className="card p-5">
        <CompanyForm mode="create" />
      </div>
    </div>
  );
}
