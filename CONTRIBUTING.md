# Contributing to some-uiux

Thanks for helping. Bug reports, component requests, docs fixes and new items are all welcome.

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security issues privately, as described in [SECURITY.md](SECURITY.md), never in a public issue.

## Ways to help

- **Report a bug.** Open a [bug report](https://github.com/QuocHuannn/some-uiux/issues/new?template=bug_report.yml) with the item name, what you expected, what happened and how to reproduce it.
- **Ask for a component.** Open a [new component request](https://github.com/QuocHuannn/some-uiux/issues/new?template=new_component.yml) describing the job it does in a real product.
- **Fix something.** Issues labelled `good first issue` are a good start. For a larger change (a new item, a new dependency, a change to a shared helper), open an issue first so we can agree on the shape before you write it.

## Set up

You need Node.js 22.18 or newer and pnpm 10 (`corepack enable` picks the version pinned in `package.json`).

```bash
git clone https://github.com/QuocHuannn/some-uiux.git
cd some-uiux
pnpm install
pnpm dev            # http://localhost:3000
```

`pnpm dev` runs `pnpm gen` first, which writes the generated content index (`content/*.generated.ts*`) and CSS. Those files are not committed; never edit them by hand.

## How an item is put together

An item is a registry entry (what the CLI installs) plus a docs page (what the site shows).

1. **Source.** Put the files under `registry/some-uiux/ui/some-uiux/<name>/`, and code shared by several items under `registry/some-uiux/lib/some-uiux/`. Import siblings relatively and shared code as `@/registry/some-uiux/lib/some-uiux/...`. Start a file with `"use client";` when it uses hooks or browser APIs.
2. **Registry entry.** Add `{ name, type, title, description, dependencies, registryDependencies, files: [{ path, type, target }] }` to the `items` array in `registry.json`, next to related items. Other some-uiux items go in `registryDependencies` as their full registry URL (`https://someuiux.ventrarocket.vn/r/<item>.json`), the way existing entries write them. Keyframes and CSS variables an item needs go in the `css` field of the `some-uiux-core` item.
3. **Docs page.** Create `content/items/<slug>/meta.ts` (copy a similar item's file and edit it: description, used for, props, states, when to use) and one file per preview, `content/items/<slug>/examples/<n>-<kebab-name>.tsx`:

   ```tsx
   "use client";
   import { Button } from "@/components/ui/some-uiux/button";

   export const title = "Button"; // the card title
   export const flush = true;     // optional: the example pads itself
   export default function Example() {
     return <Button>Save</Button>;
   }
   ```

4. **List it.** Add the slug to its category in `content/groups.ts`. `pnpm gen` (or `pnpm dev`) picks it up in the library, the menus and the search. Then add its line to `content/style-tags.ts`, which says how it looks and where it goes on a page: `node scripts/gen-style-tags.mjs --suggest <slug>` prints one to start from. Without that line `pnpm gen` stops.

5. **Give it its ground.** Every item stands on a colour measured from its own picture. With `pnpm dev` running: `node scripts/gen-grounds.mjs --only <slug>` takes the picture and writes its line in `content/grounds.json` (commit that line). Without it `pnpm gen` stops. Run it again when the item's look or height changes. It also picks the part of the picture a tile shows (`content/crops.json`); if that part is wrong, give the item a line in `content/crops-by-hand.json` and run `node scripts/gen-crops.mjs --only <slug>`.
6. **Give its examples their room.** `node scripts/gen-example-boxes.mjs --only <slug>`, with `pnpm dev` running, measures how tall each example is and writes the line in `content/example-boxes.json` (commit it). Without it `pnpm gen` stops.

Good pages to copy from: `button` (a stage with several rows), `agent-lanes` (a simulated run with controls) and `auth-card` (two examples, one full-page).

## Conventions

- **Tokens, not colours.** Use the shadcn/ui theme variables (`bg-background`, `text-muted-foreground`, `border`, `--su-accent`…) so items follow the user's theme. Prefix the kit's own CSS variables, keyframes and data attributes with `su-`.
- **Light and dark.** Check every example in both.
- **Reduced motion.** Animations, canvases and shaders must slow down or stop under `prefers-reduced-motion: reduce`.
- **Accessible.** Real buttons and links, visible focus, names for icon-only controls, keyboard support for anything you can click or drag, polite live regions for streaming updates, and AA contrast. The site is checked with axe: no serious or critical violations.
- **Phone layout.** Examples must work at 390 px wide without horizontal scrolling.
- **Hydration-safe and static-export safe.** No `Date.now()`, random values or `window` reads during render; read them after mount. The site is a static export, so no server-only features at request time.
- **No new runtime dependencies** without an issue first. Prefer what the kit already uses.
- **Site pages and their CSS.** A page under `src/app` gets only the Tailwind classes written in the files it imports (found at build time by `scripts/site-css-loader.mjs`), so write class names out in full and import what you show. A route that can show any item, as `/preview` does, needs a `layout.tsx` that imports `src/app/tailwind-full.css`.
- **Honest content.** Demo data should look like a real product but never claim real customers, numbers or logos.
- **Third-party code.** Only adapt code under a permissive licence (MIT, Apache-2.0, BSD). Keep its copyright notice in a comment and add it to [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The shadcn CLI drops comments above a file's first statement and above a type, so the notice goes further down: `pnpm registry:notices --fix` puts it there, and `pnpm registry:notices` checks that it survives an install.

## Before you open a pull request

Run the checks CI runs:

```bash
pnpm typecheck                              # pnpm gen + next typegen + tsc --noEmit
pnpm lint                                   # ESLint
pnpm registry:build                         # every registry item builds
pnpm registry:check -- --only <your-item>   # installs it into a fresh Next.js app and type-checks it
```

`pnpm registry:check` without `--only` installs every item and takes a long time; you only need your own items.

Then:

- Keep the pull request to one change. Describe what changed and why, and add before/after screenshots (light and dark) for anything visual.
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages, for example `feat(chat): add message reactions` or `fix(button): keep focus while loading`.
- Call out user-visible changes in the description; the maintainer writes `CHANGELOG.md` when cutting a release.

## What happens after you open it

- **Labels** are added by CodeRabbit from the files you changed; new issues get type and area labels from Claude.
- **CodeRabbit** posts a review with a summary and line comments. Reply to it like you would to a person, or comment `@coderabbitai review` to ask for a fresh pass. Drafts are not reviewed until you mark them ready, and generated files and lockfiles are skipped.
- **CI** runs the typecheck, lint, registry build and the auth Worker tests. A pull request can merge once they pass; a maintainer reviews and merges it.
- Maintainers can mention **@claude** on an issue or on a pull request from a branch in this repository to have Claude Code answer a question or push a fix. It does not run on pull requests from forks.
- Issues and pull requests that wait on their author for 60 days are marked stale and close 14 days later. Issues labelled bug, new component or accessibility are never closed this way.

By contributing you agree that your contribution is licensed under the [MIT License](LICENSE).
