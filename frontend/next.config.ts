import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.SHAADI_EXPORT === "1"
    ? { output: "export" as const }
    : { async redirects() {
        return [{ source: "/halls/:id", destination: "/venue?id=:id", permanent: false }];
      } }),
  devIndicators: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "unsplash.com",
      },
    ],
  },
};

export default nextConfig;
