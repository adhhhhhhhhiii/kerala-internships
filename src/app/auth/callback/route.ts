import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requestOrigin } from "@/lib/origin";

/**
 * OAuth / email-confirmation callback: exchanges the `code` query
 * param for a session cookie, then redirects home (or to a safe
 * internal path passed as `next`).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const origin = await requestOrigin();
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/";

  // Only allow same-site relative paths (no open redirects).
  const next =
    nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // A first-time OAuth signup has no role yet — claim it before
      // letting it loose on the app. Guarded on `next === "/"` so a
      // password-reset link still reaches /reset-password even for a
      // user in that state.
      if (next === "/" && data.user) {
        const { data: profileRow } = await supabase
          .from("profiles")
          .select("role_confirmed")
          .eq("id", data.user.id)
          .maybeSingle();

        if (profileRow && profileRow.role_confirmed === false) {
          return NextResponse.redirect(`${origin}/choose-role`);
        }
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=confirmation`);
}
