import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { ProfileForm } from "@/components/profile/ProfileForm";
import type { Student } from "@/lib/types";

export const metadata = { title: "Edit profile" };

export default async function ProfileEditPage() {
  const profile = await requireRole("student");
  const supabase = await createClient();

  const { data: student } = await supabase
    .from("students")
    .select("*")
    .eq("user_id", profile.id)
    .maybeSingle();

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
      <Link
        href="/profile"
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        â† Back to profile
      </Link>
      <h1 className="mb-4 mt-2 text-xl font-bold text-slate-900">
        Edit profile
      </h1>
      <div className="card p-5">
        <ProfileForm
          fullName={profile.full_name}
          student={(student as Student | null) ?? null}
        />
      </div>
    </div>
  );
}

