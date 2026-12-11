import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
