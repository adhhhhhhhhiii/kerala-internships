import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents is intentionally NOT enabled: this app is auth-heavy and
  // almost every page reads cookies()/session data per request. The classic
  // dynamic-rendering model (see guides/caching-without-cache-components.md)
  // keeps server components simple and interview-explainable.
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
