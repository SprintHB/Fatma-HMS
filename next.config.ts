import type { NextConfig } from "next";
import { existsSync, readdirSync } from "node:fs";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants";

const nextConfig: NextConfig = {
  logging: { incomingRequests: { ignore: [/^\/api\/(webhooks\/whatsapp|whatsapp\/webhook)/] } },
  async headers() {
    const privateRoutes = [
      "/admin",
      "/admin/:path*",
      "/admin/preview/:path*",
      "/api/admin/:path*",
      "/api/portraits/:path*",
      "/staff",
      "/staff/:path*",
      "/patient",
      "/api/report/:path*",
      "/api/portal",
      "/api/enquiry",
      "/api/partner-enquiry",
    ].map((source) => ({
      source,
      headers: [
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "Cache-Control", value: "private, no-store" },
      ],
    }));
    return [
      ...privateRoutes,
      // The historical public URL is stored in the CMS. Its bytes are JPEG.
      {
        source: "/images/assets/doctor/dr_rajeev_kumar.png",
        headers: [
          { key: "Content-Type", value: "image/jpeg" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/portal/admin", destination: "/admin", permanent: false },
      { source: "/portal/patient", destination: "/patient", permanent: false },
      { source: "/staff/login", destination: "/admin/login", permanent: false },
      { source: "/staff/dashboard", destination: "/admin", permanent: false },
    ];
  },
  serverExternalPackages: ["exceljs"],
  reactStrictMode: true,
  outputFileTracingExcludes: { "/*": ["./.hms/portraits/**/*", "./.verification-screenshots/**/*", "./*-comparison.zip", "./*-verification.zip"] },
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
  // Public files bypass server tracing. Fail closed if a local preview was copied in.
  if (phase === PHASE_PRODUCTION_BUILD) {
    const reviewAsset = readdirSync("public", { recursive: true, encoding: "utf8" }).find(file =>
      /(^|\/)(\.verification-screenshots|visual-review|test-only|test-assets)(\/|$)|-(comparison|verification)\.zip$/i.test(String(file))
    );
    if (reviewAsset || existsSync("src/app/visual-review")) {
      throw new Error("Local review artifacts found in production inputs: " + (reviewAsset ?? "src/app/visual-review"));
    }
  }
  return phase === PHASE_DEVELOPMENT_SERVER
    ? { ...nextConfig, distDir: ".next-dev" }
    : nextConfig;
}
