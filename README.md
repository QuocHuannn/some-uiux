<p align="center">
  <a href="https://someuiux.ventrarocket.vn">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="public/brand/logo-wordmark-dark.svg">
      <img alt="some-uiux" src="public/brand/logo-wordmark-light.svg" height="56">
    </picture>
  </a>
</p>

<p align="center">
  <strong>The open-source UI kit for AI products.</strong><br>
  React components, blocks, templates and flows for chat, agents, evals and dashboards,<br>
  copied into your repo with the shadcn CLI.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue.svg"></a>
  <a href="https://github.com/QuocHuannn/some-uiux/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/QuocHuannn/some-uiux?style=flat&logo=github"></a>
  <a href="https://github.com/QuocHuannn/some-uiux/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/QuocHuannn/some-uiux/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://someuiux.ventrarocket.vn"><img alt="Live site" src="https://img.shields.io/badge/live-someuiux.ventrarocket.vn-7c6cff"></a>
</p>

<p align="center">
  <a href="https://someuiux.ventrarocket.vn">Website</a> ·
  <a href="https://someuiux.ventrarocket.vn/docs/installation">Docs</a> ·
  <a href="https://someuiux.ventrarocket.vn/docs/gallery">Gallery</a> ·
  <a href="https://someuiux.ventrarocket.vn/flows">Flows</a> ·
  <a href="#sponsor">Sponsor</a>
</p>

<p align="center">
  <a href="https://someuiux.ventrarocket.vn">
    <img alt="The some-uiux homepage: a live agent run built from the kit's own chat composer, thinking state, tool call card and agent plan" src=".github/assets/homepage.webp" width="900">
  </a>
</p>

## What's inside

Every item is free and MIT-licensed. Nothing is paywalled; the CLI registry and this repo are open.

| Section | Items | What you get |
| --- | ---: | --- |
| [Components](https://someuiux.ventrarocket.vn/docs/group/components) | 174 | Buttons, forms, overlays, navigation, data display, media, feedback, effects and text animation. |
| [Blocks](https://someuiux.ventrarocket.vn/docs/group/blocks) | 407 | Composed sections for real screens, including the groups below. |
| ↳ AI and agent UI | 194 | Chat, agent runs and traces, tool calls, approvals and review, coding agents, voice, evals, model gateways, trust and safety, answer cards, usage and billing. |
| ↳ Charts, analytics and maps | 31 | Chart cards, pivots, funnels, maps and dashboards. |
| ↳ Backgrounds and shaders | 30 | WebGL shaders, dither fields, gradients and patterns that respect reduced motion. |
| [Templates](https://someuiux.ventrarocket.vn/docs/gallery?section=templates) | 49 | Landing pages, dashboards and whole apps: admin, AI, mail, commerce, CRM, CMS, docs, chat, agent ops. |
| [Flows](https://someuiux.ventrarocket.vn/flows) | 15 | Whole user journeys (sign up and set up, buy a plan, book a meeting, approve a tool call…) with every state and a phone layout. |

That is 645 documented items, served as 715 registry entries (shared libraries, styles and agent skills included).

## Features

- **Copy-paste, not a dependency.** A [shadcn registry](https://ui.shadcn.com/docs/registry): the CLI copies the source into your project, so you own and edit every line.
- **Tailwind CSS v4 and shadcn/ui tokens.** Items read your theme's CSS variables, so they match the rest of your app.
- **Light and dark.** Every item, every example.
- **Reduced motion.** Animations, shaders and canvases slow down or stop when the user asks for less motion.
- **Accessible.** Keyboard support, focus management, screen-reader names and live regions; the docs site is checked with axe.
- **Built for AI products.** Feed a run store from your agent stream and show it as a graph, lanes, a plan, a waterfall or an approval queue. Adapters for common agent SDKs are in the docs.
- **Agent-ready.** Agent skills for Claude Code, Codex and others, every page as Markdown (`/llms.txt`, `/docs/md/<slug>.md`), and the shadcn MCP server can browse and install items.

## Quick start

You need a React project with shadcn/ui set up (`components.json` in the project root). If you have none:

```bash
npx shadcn@latest init
```

Add items by their registry URL:

```bash
npx shadcn@latest add https://someuiux.ventrarocket.vn/r/button.json
npx shadcn@latest add https://someuiux.ventrarocket.vn/r/agent-plan.json
```

Each item lands under `components/ui/some-uiux/<name>`, its shared code under `lib/some-uiux`, and any some-uiux items it depends on are installed with it.

### Add by name

To write `@some-uiux/<name>` instead of the full URL, register the namespace in your `components.json`:

```json
{
  "registries": {
    "@some-uiux": "https://someuiux.ventrarocket.vn/r/{name}.json"
  }
}
```

```bash
npx shadcn@latest add @some-uiux/agent-graph @some-uiux/button @some-uiux/card
```

### Agent skills and MCP

```bash
# Playbooks for coding agents: .claude/skills/ and .agents/skills/
npx shadcn@latest add https://someuiux.ventrarocket.vn/r/some-uiux-skills.json

# Let your assistant search and install items (also: cursor, vscode, codex, opencode)
npx shadcn@latest mcp init --client claude
```

Then use the component:

```tsx
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";

export function Review({ run }) {
  return <ApprovalPrompt run={run} onDecision={(action, decision) => console.log(action.id, decision)} />;
}
```

More in the docs: [Installation](https://someuiux.ventrarocket.vn/docs/installation), [Theming](https://someuiux.ventrarocket.vn/docs/theming), [Run](https://someuiux.ventrarocket.vn/docs/run), [AI and MCP](https://someuiux.ventrarocket.vn/docs/ai-and-mcp).

## Run the docs site locally

Needs Node.js 22.18 or newer (the generators import `.ts` files directly) and pnpm 10.

```bash
pnpm install
pnpm dev                 # http://localhost:3000 (regenerates the content index first)
```

| Command | What it does |
| --- | --- |
| `pnpm gen` | Rebuilds the generated content index, CSS and motion tags. `pnpm dev` and `pnpm build` run it for you. |
| `pnpm typecheck` | `pnpm gen`, `next typegen`, then `tsc --noEmit`. |
| `pnpm lint` | ESLint. |
| `pnpm registry:build` | Builds every item in `registry.json` into `public/r/<item>.json` with the shadcn CLI. |
| `pnpm registry:check -- --only button,agent-graph` | Installs items into a fresh Next.js app and type-checks them. Slow without `--only`. |
| `pnpm build` | `gen`, `registry:build`, then `next build`. |

Optional environment variables: `NEXT_PUBLIC_SITE_URL` (the site and registry URL, used in install commands), `NEXT_PUBLIC_REPO_URL` (shows the GitHub links) and `NEXT_PUBLIC_AUTH_URL` (the sign-in service for the website's copy button; when unset, copying works without sign-in).

## Repository layout

| Path | What |
| --- | --- |
| `registry/some-uiux/` | The components, blocks, templates and flows: the source the CLI installs. The docs site imports the exact same files through the `@/components/ui/some-uiux/*` and `@/lib/some-uiux/*` aliases. |
| `registry.json` | The registry items (name, files, targets, dependencies) that `pnpm registry:build` publishes. |
| `content/items/<slug>/` | One docs page per item: `meta.ts` (description, props, when to use) and `examples/<n>-<name>.tsx`. |
| `content/pages/*.mdx` | Prose pages: getting started, foundations, integrations. |
| `content/groups.ts`, `content/nav.ts` | Category pages and the sidebar. |
| `skills/<name>/SKILL.md` | Agent skills, published as registry items by `scripts/gen-skills.mjs`. |
| `src/app/`, `src/components/` | The docs site (Next.js 16, static export). |
| `scripts/` | Generators (`gen-*.mjs`), an import codemod and the install check. |
| `public/` | Brand assets, demo media, wallpapers and the sponsor QR code. |

## Contributing

Bug reports, component requests and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for the setup, the conventions an item follows and the checks to run, and the [Code of Conduct](CODE_OF_CONDUCT.md). Security issues: see [SECURITY.md](SECURITY.md).

## Sponsor

some-uiux is built and maintained in my spare time. If this kit saves you time, you can buy me a coffee ☕

- **Anywhere:** [GitHub Sponsors](https://github.com/sponsors/QuocHuannn), monthly or once.
- **In Vietnam:** scan the MoMo / VietQR code with MoMo or any banking app.
- **For free:** star the repo. It helps other people find the kit.

<p>
  <a href="https://github.com/sponsors/QuocHuannn"><img alt="Sponsor on GitHub" src="https://img.shields.io/badge/sponsor-GitHub%20Sponsors-ea4aaa?logo=githubsponsors&logoColor=white"></a>
</p>

<img alt="MoMo / VietQR payment QR code for Truong Quoc Huan" src="public/sponsor/momo-qr.webp" width="240">

Sponsoring buys no extra features: everything stays MIT and free for everyone. More on the [sponsor page](https://someuiux.ventrarocket.vn/sponsor).

## License and acknowledgements

[MIT](LICENSE) © 2026 Truong Quoc Huan.

The kit was collected from around the web and rebuilt from designs we found, then refined and optimised: consistent tokens, accessibility, reduced motion, light and dark. Thanks to the open-source community whose work made it possible. Copyright notices and licence texts for third-party code are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [NOTICE](NOTICE).
