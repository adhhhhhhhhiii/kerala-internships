import type { NextConfig } from "next";

/**
 * Ad creatives live in the public `ads` bucket on Supabase, so
 * next/image has to be told that host is allowed to be optimised.
 * The hostname is read from NEXT_PUBLIC_SUPABASE_URL rather than
 * hardcoded: local stack (127.0.0.1:54321) and the hosted project
 * (xxxx.supabase.co) then both work with no code change.
 */
function supabaseImageConfig(): NonNullable<NextConfig["images"]> {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) return {};

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return {};
  }

  // Next.js refuses to proxy image fetches from private/loopback hosts
  // (an SSRF guard). Local Supabase IS127.0.0.1, so without this every
  // ad creative would fail to render in development. Relaxing the guard
  // is safe only when the configured storage host is itself local — a
  // hosted project (xxxx.supabase.co) never sets it.
  const hostname = url.hostname;
  const isLocalHost =
    hostname === "localhost" ||
    hostname === "::1" ||
    hostname === "[::1]" ||
    hostname === "127.0.0.1" ||
    /^10\./.test(hostname) ||
    /^192\.168\./.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(hostname);

  return {
    remotePatterns: [
      {
        protocol: url.protocol === "http:" ? "http" : "https",
        hostname: url.hostname,
        ...(url.port ? { port: url.port } : {}),
        pathname: "/storage/v1/object/**",
      },
    ],
    ...(isLocalHost ? { dangerouslyAllowLocalIP: true } : {}),
  };
}

const nextConfig: NextConfig = {
  // cacheComponents is intentionally NOT enabled: this app is auth-heavy and
  // almost every page reads cookies()/session data per request. The classic
  // dynamic-rendering model (see guides/caching-without-cache-components.md)
  // keeps server components simple and interview-explainable.
  images: supabaseImageConfig(),
  turbopack: {
    // The parent folder (D:\projects) has its own lockfile; pin the
    // workspace root to this project so Turbopack doesn't infer it.
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
