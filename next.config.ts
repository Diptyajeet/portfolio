import type { NextConfig } from "next";

const config: NextConfig = {
  // This folder is the project root, whatever lockfiles sit above it.
  turbopack: { root: __dirname },
  devIndicators: false,
};

export default config;
