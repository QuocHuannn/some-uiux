# AGENTS.md

Guidance for coding agents working in this repository. People: start with [CONTRIBUTING.md](CONTRIBUTING.md); it covers the same ground in more detail.

## What this repo is

some-uiux: an MIT-licensed shadcn registry of React components, blocks, templates and flows for AI products, plus the Next.js docs site that shows them (static export, Tailwind CSS v4, shadcn/ui tokens).

## Commands

Node.js 22.18+ and pnpm 10.

- `pnpm install`, then `pnpm dev` (runs `pnpm gen` first).
- `pnpm gen`: regenerates `content/*.generated.ts*`, `src/app/some-uiux.generated.css` and the motion tags. Never edit generated files.
- Typecheck: `pnpm typecheck` (gen, `next typegen`, `tsc --noEmit`).
- Lint: `pnpm exec eslint <files>` for what you touched; `pnpm lint` for everything (slow).
- Registry: `pnpm registry:build`; `pnpm registry:check -- --only <item>` installs an item into a fresh Next.js app and type-checks it. Never run it without `--only` unless asked.

## Where things live

- `registry/some-uiux/{ui,lib}/some-uiux/`: item source, the single source of truth. The site imports it through `@/components/ui/some-uiux/*` and `@/lib/some-uiux/*`.
- `registry.json`: every registry entry; `pnpm registry:build` publishes them to `public/r/` (generated).
- `content/items/<slug>/meta.ts` and `examples/<n>-<name>.tsx`: the docs page for an item. `content/groups.ts` and `content/nav.ts`: categories and sidebar.
- `content/pages/*.mdx`: prose docs. `skills/<name>/SKILL.md`: agent skills shipped as registry items.
- `src/app`, `src/components`: the docs site.

## Rules

- Use theme tokens, not raw colours; prefix the kit's CSS variables, keyframes and data attributes with `su-`.
- `"use client"` on any file that uses hooks or browser APIs. No `Date.now()`, randomness or `window` reads during render: read them after mount (hydration-safe, static-export safe).
- Every item: light and dark, `prefers-reduced-motion`, keyboard support, accessible names, no horizontal scroll at 390 px, axe with no serious or critical violations.
- No new runtime dependencies without an agreed issue.
- Do not add brand logos of third-party products; use neutral glyphs.
- Third-party code: permissive licences only, keep the notice in the file header, and list it in `THIRD_PARTY_NOTICES.md`. Never remove existing copyright lines from `LICENSE`, `NOTICE` or `THIRD_PARTY_NOTICES.md`.
- Public prose (README, docs, site copy) is English and does not name the projects code was adapted from; credit "the open-source community" and link `THIRD_PARTY_NOTICES.md`.
- Commits follow Conventional Commits.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
