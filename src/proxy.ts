import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Next.js 16 renamed middleware.ts -> proxy.ts.
 * This runs before every matched request and refreshes the Supabase
 * session cookies. Authorisation (role checks) happens in route group
 * layouts and inside every server action — the proxy only handles
 * sessions, so server functions stay independently secure.
 */
export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Run on everything except static assets. Negative lookahead keeps
     * CSS/JS/images from being blocked by session logic.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
