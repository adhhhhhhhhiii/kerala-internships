import { requireRole } from "@/lib/auth";
import { AdForm } from "@/components/admin/AdForm";

export const metadata = { title: "New ad" };

export default async function NewAdPage() {
  await requireRole("admin");

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
      <h1 className="text-xl font-bold text-ink">New ad</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Ads only appear while the dates are current and the ad is switched
        on. Everything is labelled &ldquo;Sponsored&rdquo;.
      </p>
      <div className="card mt-5 p-5">
        <AdForm />
      </div>
    </div>
  );
}
