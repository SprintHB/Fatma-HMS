import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  async headers() {
    return [
      "/admin",
      "/admin/:path*",
      "/admin/preview/:path*",
      "/api/portraits/:path*",
      "/staff",
      "/patient",
      "/api/report/:path*",
      "/api/portal",
      "/api/enquiry",
    ].map((source) => ({
      source,
      headers: [
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "Cache-Control", value: "private, no-store" },
      ],
    }));
  },
  async redirects() {
    return [
      { source: "/portal/admin", destination: "/admin", permanent: false },
      { source: "/portal/patient", destination: "/patient", permanent: false },
    ];
  },
  reactStrictMode: true,
  outputFileTracingExcludes: { "/*": ["./.hms/portraits/**/*"] },
  outputFileTracingRoot: process.cwd(),
  images: {
    qualities: [55, 75],
    // Match the capped card, column and full-width photo slots.
    imageSizes: [32, 48, 64, 96, 128, 160, 256, 320, 384, 420, 560],
    deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920, 2048, 3840],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};

// Keep a production build from replacing assets served by an active dev server.
export default function config(phase: string): NextConfig {
  return phase === PHASE_DEVELOPMENT_SERVER
    ? { ...nextConfig, distDir: ".next-dev" }
    : nextConfig;
}
