import type { NextConfig } from "next";

const basePath = process.env.PAGES_BASE_PATH?.trim();

const nextConfig: NextConfig = {
  // Static export is written to out/; the Pages workflow uploads that folder.
  output: "export",
  turbopack: { root: process.cwd() },
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  ...(basePath ? { basePath } : {}),
};

export default nextConfig;
