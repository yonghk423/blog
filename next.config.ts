import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  async headers() {
    return [{
      source: "/:path*",
      missing: [{ type: "host", value: "www\\.yong-hee\\.com" }],
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }]
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
      },
    ],
    // Next 16 treats some NAT64 CDN lookups as private IPs and 400s the optimizer.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "yong-hee\\.com" }],
        destination: "https://www.yong-hee.com/:path*",
        permanent: true,
      },
      {
        source: "/project",
        destination: "/about",
        permanent: false,
      },
      {
        source: "/snapshot",
        destination: "/about",
        permanent: false,
      },
      {
        source: "/projects/worklist",
        destination: "/projects/worklist/automatic-refresh-inp",
        permanent: true,
      },
      {
        source: "/projects/worklist/overview",
        destination: "/projects/worklist/automatic-refresh-inp",
        permanent: true,
      },
      {
        source: "/projects/viewer/ai-regression-testing",
        destination: "/projects/worklist/ai-regression-testing",
        permanent: true,
      },
      {
        source: "/projects/viewer",
        destination: "/projects/viewer/part1",
        permanent: true,
      },
      {
        source: "/projects/viewer/overview",
        destination: "/projects/viewer/part1",
        permanent: true,
      },
      {
        source: "/projects/bundler",
        destination: "/studies/role-of-module-bundlers",
        permanent: true,
      },
      {
        source: "/projects/bundler/module-bundler",
        destination: "/studies/role-of-module-bundlers",
        permanent: true,
      },
    ]
  },
};

export default nextConfig;
