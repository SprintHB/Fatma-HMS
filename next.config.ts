import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      "/admin",
      "/staff",
      "/patient",
      "/api/report/:path*",
      "/api/portal",
      "/api/enquiry",
    ].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
  async redirects() {
    return [
      { source: "/portal/admin", destination: "/admin", permanent: false },
      { source: "/portal/patient", destination: "/patient", permanent: false },
    ];
  },
  reactStrictMode: true,
  outputFileTracingRoot: process.cwd(),
  images: {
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

export default nextConfig;
