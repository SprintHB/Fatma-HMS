import { existsSync, readdirSync } from "node:fs";

/** @type {import('next').NextConfig} */
const nextConfig = {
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
  outputFileTracingExcludes: {
    "/*": [
      "./.hms/portraits/**/*",
      "./.hms/media-preparation/**/*",
      "./.verification-screenshots/**/*",
      "./*-comparison.zip",
      "./*-verification.zip",
    ],
  },
  outputFileTracingRoot: process.cwd(),
  images: {
    // API media must pass the live visibility gate, including on warm requests.
    localPatterns: [{ pathname: "/images/**" }, { pathname: "/_next/static/media/**" }],
    maximumDiskCacheSize: 128 * 1024 * 1024,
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
      {
        protocol: "https",
        search: "",
        hostname: "whzibkbpqdzjtxnykpeq.supabase.co",
        pathname: "/storage/v1/object/public/fatma-public-media/portraits/**",
      },
    ],
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  ...(process.env.NODE_ENV === "development" ? { distDir: ".next-dev" } : {}),
};

if (process.argv.includes("build") && process.env.NODE_ENV === "production") {
  const reviewAsset = existsSync("public")
    ? readdirSync("public", { recursive: true, encoding: "utf8" }).find(file =>
        /(^|\/)(\.verification-screenshots|visual-review|test-only|test-assets)(\/|$)|-(comparison|verification)\.zip$/i.test(String(file))
      )
    : undefined;
  if (reviewAsset || existsSync("src/app/visual-review")) {
    throw new Error("Local review artifacts found in production inputs: " + (reviewAsset ?? "src/app/visual-review"));
  }
}

console.log("[next.config.mjs] loaded", { serverExternalPackages: nextConfig.serverExternalPackages });

export default nextConfig;
