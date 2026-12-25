import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile, homeFor } from "@/lib/auth";
import { ChooseRoleForm } from "@/components/auth/ChooseRoleForm";

export const metadata: Metadata = { title: "Choose your account type" };

/**
 * Landing spot for a first-time Google login: the profile trigger has
 * no role to read from OAuth metadata, so the row is created as
 * 'student' with role_confirmed = false and this page consumes that
 * single claim. /auth/callback routes here; everything else bounces.
 */
export default async function ChooseRolePage() {
  const result = await getProfile();

  // No session (typed URL, expired link, signed out) -> back to login.
  if (!result) redirect("/login");
  // Already claimed -> nothing left to choose.
  if (result.profile.role_confirmed) redirect(homeFor(result.profile.role));

  return (
    <>
      <h1 className="mb-1 text-xl font-bold text-slate-900">One last step</h1>
      <p className="mb-5 text-sm text-slate-600">
        How will you use Kerala Internships? You can&apos;t change this later.
      </p>
      <ChooseRoleForm fullName={result.profile.full_name} />
    </>
  );
}

