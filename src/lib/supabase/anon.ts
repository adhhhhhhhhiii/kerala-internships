import { createClient } from "@supabase/supabase-js";

/**
 * Cookie-less Supabase client for anonymous reads on statically rendered
 * pages. Row Level Security applies as the `anon` role, so it can only
 * ever see public rows — exactly what an incognito visitor sees.
 *
 * Unlike @/lib/supabase/server this never touches cookies(), which keeps
 * pages that use it eligible for ISR caching instead of being forced to
 * render per request.
 */
export function createAnonClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
