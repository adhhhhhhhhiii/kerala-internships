import { getProfile } from "@/lib/auth";
import { SignInWall } from "@/components/landing/SignInWall";
import { HomeContent } from "@/components/landing/HomeContent";

/**
 * The landing. Signed-out visitors get the Higgsfield-style sign-in
 * wall; signed-in users get the internship home. The session check
 * is defensive: if Supabase is unreachable we still show the wall.
 */
async function currentProfile() {
  try {
    return await getProfile();
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const profile = await currentProfile();
  if (profile) return <HomeContent />;
  return <SignInWall />;
}
