import type { NextConfig } from "next";

/* @info - The browser only ever talks to this origin: /api/v1 is proxied to
   the API Worker, so the refresh cookie stays first-party. API_ORIGIN is a
   server-side setting (not NEXT_PUBLIC); it defaults to `wrangler dev`. */
const API_ORIGIN = process.env.API_ORIGIN ?? "http://localhost:8787";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/api/v1/:path*", destination: `${API_ORIGIN}/api/v1/:path*` },
    ];
  },
  // Next only serves quality levels listed here; 90 is for the auth photo.
  images: { qualities: [75, 90] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
