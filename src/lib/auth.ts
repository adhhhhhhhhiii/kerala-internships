import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/constants/enums";
import type { Profile } from "@/lib/types";

/** Where each role lands after login / when hitting the wrong area. */
export function homeFor(role: Role): string {
  if (role === "company") return "/company";
  if (role === "admin") return "/admin";
  return "/";
}

/**
 * Current auth user, cached once per server request. React's cache()
 * deduplicates the GoTrue /user roundtrip across Header, layouts and pages.
 */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/** Current user + profile, or null when logged out / row missing. */
export const getProfile = cache(async (): Promise<{
  profile: Profile;
} | null> => {
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, role, full_name, created_at, role_confirmed")
    .eq("id", user.id)
    .maybeSingle();

  if (!data) return null;
  return { profile: data as Profile };
});

/** Redirect to login when there is no session. */
export async function requireProfile(): Promise<Profile> {
  const result = await getProfile();
  if (!result) redirect("/login");
  return result.profile;
}

/**
 * Role guard for layouts and server actions. Wrong role (or no
 * session) bounces the user to their own home area.
 */
export async function requireRole<R extends Role>(role: R): Promise<Profile> {
  const profile = await requireProfile();
  if (profile.role !== role) redirect(homeFor(profile.role));
  return profile;
}
