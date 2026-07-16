import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Required for Mapbox GL JS module resolution with Next.js + Turbopack
  transpilePackages: ["mapbox-gl"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "api.mapbox.com" },
      { protocol: "https", hostname: "*.mapbox.com" },
    ],
  },
};

export default nextConfig;
