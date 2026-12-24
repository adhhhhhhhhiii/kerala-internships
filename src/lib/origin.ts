import { headers } from "next/headers";

/**
 * The public origin of the current request. Shared by server actions
 * and /auth/callback so OAuth and password-reset redirects always use
 * the same host/protocol, including behind a reverse proxy.
 */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const proto = h.get("x-forwarded-proto")?.split(",")[0].trim() ?? "http";
  const host =
    h.get("x-forwarded-host")?.split(",")[0].trim() ??
    h.get("host")?.split(",")[0].trim() ??
    "localhost:3000";
  return `${proto}://${host}`;
}
