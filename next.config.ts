import createMDX from "@next/mdx";
import type { NextConfig } from "next";

// STATIC_EXPORT=1 builds the static site into .next-export/ (what scripts/deploy-preview.sh publishes): its own build
// folder, so it can run while `next dev` uses .next.
const staticExport = process.env.STATIC_EXPORT === "1";

// The stylesheet of the site's own pages; the preview and kit frames load tailwind-full.css as well.
const SITE_CSS = /^src\/app\/tailwind-site\.css$/;

const nextConfig: NextConfig = {
  ...(staticExport ? { output: "export" as const, distDir: ".next-export" } : {}),
  // Pictures come from scripts/gen-thumbs.mjs after a build, so a checkout has none: `next dev` shows the ones in
  // public/thumbs (scripts/gen-grounds.mjs puts them there) and asks the live site for the rest.
  ...(staticExport ? {} : { rewrites: async () => ({ beforeFiles: [], afterFiles: [], fallback: [
          { source: "/thumbs/:path*", destination: "https://someuiux.ventrarocket.vn/thumbs/:path*" },
          // The code sheet reads these; only a release builds them.
          { source: "/r/:path*", destination: "https://someuiux.ventrarocket.vn/r/:path*" },
        ] }) }),
  // The footer's year: the build's, not the visitor's clock.
  env: { NEXT_PUBLIC_BUILD_YEAR: String(new Date().getFullYear()) },
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  turbopack: {
    rules: {
      "*.css": [
        { condition: { not: { path: SITE_CSS } }, loaders: ["@tailwindcss/turbopack"], as: "*.css" },
        // Loaders run from the last to the first: the files to read for classes, then Tailwind.
        { condition: { path: SITE_CSS }, loaders: ["@tailwindcss/turbopack", "./scripts/site-css-loader.mjs"], as: "*.css" },
      ],
    },
  },
};

// Prose pages live in content/pages/<slug>.mdx and are imported by the docs route.
export default createMDX({})(nextConfig);
