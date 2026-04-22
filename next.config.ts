import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    // Streaming API routes work without extra config in App Router
  },
};

export default nextConfig;
