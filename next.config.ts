import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["msedge-tts", "ws"],
  async headers() {
    return [
      {
        source: "/((?!api|_next/static|_next/image).*)",
        headers: [{ key: "Vary", value: "Accept" }],
      },
    ];
  },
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
