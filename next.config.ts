import createMDX from "@next/mdx";
import type { NextConfig } from "next";

// STATIC_EXPORT=1 builds the static site into .next-export/ (what scripts/deploy-preview.sh publishes): its own build
// folder, so it can run while `next dev` uses .next.
const staticExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(staticExport ? { output: "export" as const, distDir: ".next-export" } : {}),
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Prose pages live in content/pages/<slug>.mdx and are imported by the docs route.
export default createMDX({})(nextConfig);
