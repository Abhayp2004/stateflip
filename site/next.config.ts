import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Workers serves the exported site. Keep next start available for local previews.
  output: process.env.STATEFLIP_STATIC === "1" ? "export" : undefined,
  outputFileTracingRoot: process.cwd(),
  // The Tailwind Turbopack adapter implements the standard loader API too.
  // Keep webpack available in environments that disallow Turbopack worker ports.
  webpack(config) {
    config.module.rules.push({
      test: /globals\.css$/,
      enforce: "pre",
      use: ["@tailwindcss/turbopack"],
    });
    return config;
  },
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
