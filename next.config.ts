import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['playwright']
  },
  // Ensure API routes use Node.js runtime for Playwright compatibility
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals.push('playwright');
    }
    return config;
  }
};

export default nextConfig;
