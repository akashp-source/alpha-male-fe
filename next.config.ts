
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "10.43.1.173",
    "localhost",
  ],

  images: {
    // TEMPORARY: Vercel's image-optimization quota is used up (402 errors,
    // broken images), so images are served as-is from S3 / public. Remove
    // this line once the plan is upgraded or the quota resets.
    unoptimized: true,
    // Optimized images are cached 31 days (S3 sends no Cache-Control, so the
    // default would be 4 hours). Safe: an uploaded image never changes, a new
    // upload gets a new URL (random file name).
    minimumCacheTTL: 2678400,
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


  // The homepage lives at "/" (app/(home)/page.tsx; best for SEO: the address
  // people and Google expect, and its canonical URL). Old "/home" links get a
  // permanent (308) redirect to "/".
  async redirects() {
    return [{ source: "/home", destination: "/", permanent: true }];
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
