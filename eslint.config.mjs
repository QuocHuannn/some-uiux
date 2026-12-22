import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Static preview export (scripts/deploy-preview.sh): built output, not source.
    ".next-export/**",
    // The auth Worker is its own package with its own lint and type checks.
    "auth/**",
    // Registry sources and generated files: checked by tsc and `pnpm registry:check`, not restyled here.
    "registry/some-uiux/**",
    "public/r/**",
    "content/index.generated.ts",
    "content/examples.generated.tsx",
    "content/examples.generated/**",
  ]),
]);

export default eslintConfig;
