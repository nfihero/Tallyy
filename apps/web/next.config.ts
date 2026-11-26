import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@tally/ledger", "@tally/agent"]
};

export default nextConfig;
