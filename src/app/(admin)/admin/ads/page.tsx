import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { AdControls } from "@/components/admin/AdControls";
import { AD_PLACEMENT_LABELS } from "@/lib/constants/enums";
import { formatDate } from "@/lib/utils";
import type { Ad, AdStats } from "@/lib/types";

export const metadata = { title: "Ads" };

function isLive(ad: Ad): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return ad.active && ad.starts_on <= today && ad.ends_on >= today;
}

/**
 * Ad inventory plus recorded view/click totals. The admin read policy
 * sees every row (paused and expired ones included) — otherwise they
 * could not be managed from here.
 */
export default async function AdminAdsPage() {
  await requireRole("admin");
  const supabase = await createClient();

  const { data } = await supabase
    .from("ads")
    .select("*")
    .order("created_at", { ascending: false });

  const ads = (data ?? []) as Ad[];

  // Totals come from ad_stats(); RLS on ad_events still applies, so a
  // non-admin calling the same function would get nothing back.
  const { data: statRows } = await supabase.rpc("ad_stats");
  const stats = new Map<string, AdStats>(
    ((statRows ?? []) as AdStats[]).map(
      (row): [string, AdStats] => [row.ad_id, row],
    ),
  );

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink">Ads</h1>
          <p className="mt-1 text-sm text-ink-muted">
            A page shows at most two ads, chosen at random from the ones
            currently running.
          </p>
        </div>
        <Link href="/admin/ads/new" className="btn-primary">
          New ad
        </Link>
      </div>

      {ads.length === 0 ? (
        <div className="card mt-6 p-6 text-center text-sm text-ink-muted">
          No ads yet.{" "}
          <Link
            href="/admin/ads/new"
            className="font-medium text-accent hover:underline"
          >
            Create the first one
          </Link>
        </div>
      ) : (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line/80 text-left text-xs uppercase tracking-wide text-ink-subtle">
                <th className="px-4 py-3">Ad</th>
                <th className="px-4 py-3">Placement</th>
                <th className="px-4 py-3">Runs</th>
                <th className="px-4 py-3 text-right">Views</th>
                <th className="px-4 py-3 text-right">Clicks</th>
                <th className="px-4 py-3">Manage</th>
              </tr>
            </thead>
            <tbody>
              {ads.map((ad) => {
                const stat = stats.get(ad.id);
                const live = isLive(ad);
                return (
                  <tr
                    key={ad.id}
                    className="border-b border-surface-muted last:border-0"
                  >
                    <td className="px-4 py-3">
                      <span className="font-medium text-ink">
                        {ad.sponsor_name}
                      </span>
                      <p className="mt-1 max-w-[28ch] truncate text-xs text-ink-muted">
                        {ad.text}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-ink-muted">
                      {AD_PLACEMENT_LABELS[ad.placement]}
                    </td>
                    <td className="px-4 py-3 text-ink-muted whitespace-nowrap">
                      <span
                        className={
                          live
                            ? "text-accent"
                            : ad.active
                              ? "text-ink-subtle"
                              : "text-danger-ink"
                        }
                      >
                        {ad.active ? (live ? "Live" : "Scheduled") : "Paused"}
                      </span>
                      <br />
                      {formatDate(ad.starts_on)} – {formatDate(ad.ends_on)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-ink">
                      {stat?.views ?? 0}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-ink">
                      {stat?.clicks ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          href={`/admin/ads/${ad.id}/edit`}
                          className="text-sm font-medium text-accent hover:underline"
                        >
                          Edit
                        </Link>
                        <AdControls adId={ad.id} active={ad.active} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-4 text-xs text-ink-subtle">
        A repeat view from the same browser is only counted once every 30
        minutes, and a repeat click once every 5 minutes.
      </p>
    </div>
  );
}
