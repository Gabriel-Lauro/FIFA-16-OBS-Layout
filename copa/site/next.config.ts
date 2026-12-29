import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O site mora em gabriellauro.tech/fifa. Este valor também está em src/lib/caminho.ts.
  basePath: "/fifa",
  cacheComponents: false,
  partialPrefetching: false,
  turbopack: {
    root: process.cwd(),
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
