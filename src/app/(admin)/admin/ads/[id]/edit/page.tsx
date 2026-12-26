import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { AdForm } from "@/components/admin/AdForm";
import type { Ad } from "@/lib/types";

export const metadata = { title: "Edit ad" };

export default async function EditAdPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireRole("admin");
  const supabase = await createClient();

  // Admin RLS sees every ad, paused and expired ones included.
  const { data } = await supabase
    .from("ads")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
      <Link
        href="/admin/ads"
        className="text-sm font-medium text-accent hover:underline"
      >
        ← Back to ads
      </Link>
      <h1 className="mt-2 text-xl font-bold text-ink">Edit ad</h1>
      <p className="mt-1 text-sm text-ink-muted">{data.sponsor_name}</p>
      <div className="card mt-5 p-5">
        <AdForm ad={data as Ad} />
      </div>
    </div>
  );
}
