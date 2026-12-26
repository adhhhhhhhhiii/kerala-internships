import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { createAnonClient } from "@/lib/supabase/anon";
import { AD_EVENT_KINDS } from "@/lib/constants/enums";

export const dynamic = "force-dynamic";

const eventSchema = z.object({
  adId: z.uuid(),
  kind: z.enum(AD_EVENT_KINDS),
  visitor: z.string().min(1).max(128),
});

/**
 * Ingests one ad view or click.
 *
 * Always answers 204, valid body or not: a probe must not be able to
 * use the response to learn whether an ad id exists.
 *
 * Repeat suppression is NOT done here. It lives in
 * public.record_ad_event(), which collapses identical
 * (ad, kind, visitor) events inside a window — doing it in the database
 * means the rule holds no matter how many instances are serving, and
 * even for callers that skip this endpoint entirely and hit PostgREST
 * with the anon key.
 *
 * The visitor id is hashed with a fixed salt before it is passed on, so
 * nothing that could identify a browser is ever written down.
 */
export async function POST(request: Request) {
  const null204 = () =>
    new NextResponse(null, { status: 204, headers: { "cache-control": "no-store" } });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return null204();
  }

  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) return null204();

  const visitor = createHash("sha256")
    .update(`kerala-internships-ads:${parsed.data.visitor}`)
    .digest("hex");

  const supabase = createAnonClient();
  const { error } = await supabase.rpc("record_ad_event", {
    p_ad_id: parsed.data.adId,
    p_kind: parsed.data.kind,
    p_visitor: visitor,
  });

  // A failed call is still a non-event; the caller does not need to know.
  if (error) console.error("[ads] record_ad_event failed:", error.message);

  return null204();
}
