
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


  // "/" goes straight to the storefront on the server. Before, "/" loaded
  // the old coming-soon page in the browser, which then redirected, so for
  // a moment only the footer showed. Temporary (307) so it can be undone:
  // remove this to show the coming-soon page (app/page.tsx) again.
  async redirects() {
    return [{ source: "/", destination: "/home", permanent: false }];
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
