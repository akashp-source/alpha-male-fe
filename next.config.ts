
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "10.43.1.173",
    "localhost",
  ],

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "alpha-male.s3.us-east-1.amazonaws.com",
        pathname: "/**",
      },
      // Product images uploaded from the admin panel (backend S3 region).
      {
        protocol: "https",
        hostname: "*.s3.ap-south-1.amazonaws.com",
        pathname: "/**",
      },
    ],
  },


  // The homepage lives at "/" (best for SEO: the address people and Google
  // expect, and its canonical URL). The page itself is app/home/page.tsx,
  // served at "/" by the rewrite below; old "/home" links get a permanent
  // (308) redirect to "/". Before, "/" redirected to "/home" (307).
  // To show the coming-soon page (app/page.tsx) again, remove both.
  async redirects() {
    return [{ source: "/home", destination: "/", permanent: true }];
  },

  async rewrites() {
    // beforeFiles: applies even though app/page.tsx also matches "/".
    return { beforeFiles: [{ source: "/", destination: "/home" }], afterFiles: [], fallback: [] };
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
