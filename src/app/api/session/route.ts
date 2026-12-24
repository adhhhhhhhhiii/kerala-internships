import { NextResponse } from "next/server";
import { getProfile } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Session for the client-side header: the logged-in user's profile, or
 * null. Anonymous visitors get an instant null without any database
 * roundtrip (no session cookies -> getUser() short-circuits), so this
 * endpoint stays cheap while letting public pages render statically.
 */
export async function GET() {
  const result = await getProfile();
  return NextResponse.json(
    { profile: result?.profile ?? null },
    { headers: { "cache-control": "no-store" } },
  );
}
