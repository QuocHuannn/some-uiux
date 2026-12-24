---
name: some-uiux-kit
description: How to find, read, install and wire some-uiux, the React + Tailwind UI kit for AI products that ships as a shadcn registry (every item MIT-licensed). Use when a task mentions some-uiux, when you need an agent, chat, voice, eval or marketing UI in a shadcn project, or before adding any some-uiux item.
---

# Working with some-uiux

some-uiux is a shadcn registry: every item is source code copied into the project by the shadcn CLI, so after install the files belong to the project and can be edited like any other. Every item is MIT-licensed.

Docs site: https://someuiux.ventrarocket.vn (every page also as Markdown, see "Read before you build").

## Requirements

- React 19 and Tailwind CSS v4.
- A shadcn project (`components.json` at the root). If there is none, ask the user before running `npx shadcn@latest init`.
- Dark mode through a `.dark` class, as shadcn sets it up: `@custom-variant dark (&:is(.dark *));` in the global CSS.

## A whole site: start from a style kit

A style kit is a finished page whose items, colours and fonts were chosen together and checked by eye. Before building a site from single items, fetch `https://someuiux.ventrarocket.vn/kits.json` and follow the `some-uiux-style-kits` skill if a kit for that kind of site is listed. An empty list means no kit is out yet: carry on below.

## Read before you build

Do not guess props. Each page has a Markdown twin that is cheaper to read than the HTML:

| What | Where |
| --- | --- |
| Index of every page, one line each | `https://someuiux.ventrarocket.vn/llms.txt` |
| All docs in one file (no component source) | `https://someuiux.ventrarocket.vn/llms-full.txt` |
| One page: what it is, when to use it, props, examples | `https://someuiux.ventrarocket.vn/docs/md/<slug>.md` |
| A ready install-and-wire prompt for one item | `https://someuiux.ventrarocket.vn/docs/md/<slug>.prompt.md` |
| The registry item itself (description, dependencies, full source) | `https://someuiux.ventrarocket.vn/r/<name>.json` |

From a terminal, `npx shadcn@latest view @some-uiux/<name>` prints an item's files without installing it (needs the registry entry below). The `some-uiux-choose-components` skill maps jobs to item names.

## Install

By URL, no setup:

```bash
npx shadcn@latest add https://someuiux.ventrarocket.vn/r/agent-graph.json https://someuiux.ventrarocket.vn/r/button.json
```

By name, after adding the registry to `components.json`:

```json
{
  "registries": {
    "@some-uiux": "https://someuiux.ventrarocket.vn/r/{name}.json"
  }
}
```

```bash
npx shadcn@latest add @some-uiux/agent-graph @some-uiux/approval-prompt
```

Where files land (with the default shadcn aliases):

- Components: `components/ui/some-uiux/<name>/<name>.tsx`; small core parts sit flat, e.g. `components/ui/some-uiux/button.tsx`.
- Blocks: `components/ui/some-uiux/blocks/<area>/<file>.tsx` (e.g. `blocks/marketing/hero.tsx`).
- Shared code: `lib/some-uiux/` (`run.ts`, `types.ts`, `motion.tsx`, `utils.ts`, `status.ts`, `icons/`). Every item shares it.
- A few `@keyframes su-*` rules are appended to the global CSS. They only add animations.

Import from those paths:

```tsx
import { Button } from "@/components/ui/some-uiux/button";
import { AgentGraph } from "@/components/ui/some-uiux/agent-graph/agent-graph";
import { useAgentRun } from "@/lib/some-uiux/run";

export function Demo() {
  const run = useAgentRun();
  return (
    <div className="grid gap-3">
      <AgentGraph run={run} />
      <Button onClick={() => run.emit({ type: "reset" })}>Reset</Button>
    </div>
  );
}
```

## Workflow

1. Find the item (llms.txt, the choose-components skill, or `shadcn search`). Read its `/docs/md/<slug>.md`.
2. Install it. If shadcn asks to overwrite files under `lib/some-uiux/`, check `git diff` first: those files are shared, and a local edit would be lost.
3. Wire it to real data: most agent views take a run (`some-uiux-agent-run-views` skill) or plain props.
4. Verify: `npx tsc --noEmit`, open the page in light and dark, try the keyboard, and turn on reduced motion once.

## Pitfalls

- Components are client components (`"use client"`). A server component may render them with serialisable props; functions such as `onDecision` need a client parent.
- Components that show times take a `now` (or `clock`) prop. Pass a fixed value for static renders and tests, or the server and client render different text.
- Do not restyle by editing `lib/some-uiux/*`. Use theme tokens and `className` (`some-uiux-theming` skill).
- Do not wrap kit components in another design system's primitives; they already read the shadcn tokens.
- Install items by URL or `@some-uiux/<name>`, never by copying files from the docs site's HTML.
