import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Increase API route body size limit for large PDF payloads (30+ base64 images)
  serverExternalPackages: ["sharp"],
  experimental: {
    serverActions: {
      bodySizeLimit: "100mb",
    },
  },
};

export default nextConfig;
