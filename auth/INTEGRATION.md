# Wiring the sign-in gate into the site

**Status: applied.** The edits below are in the tree; this file records where the gate lives and why.

Two switches:
- **Build:** `NEXT_PUBLIC_AUTH_URL=/api/auth` (production deploy). Unset (dev, forks, previews): every piece below is inert, copies work directly, no account control renders and nothing is requested from `/api`.
- **Runtime:** with the build switch on, the site reads `GET /api/auth/providers` on load and enforces the gate only while a sign-in method works for every reader (`social` non-empty or `magicLink: true`). The owner turns the gate on by adding OAuth or SMTP credentials to the Worker; no rebuild. If the endpoint fails, the gate stays open. `/admin` always offers email sign-in for the `ADMIN_EMAILS` addresses.

What gets gated: opening an example's **Code tab** (and the "View code" button under the first example), opening the Installation section's **Manual tab** (the item's files), copying an item's **code** (example code tab, manual-install files), the page **as Markdown**, and the **hand-offs to Claude/ChatGPT**. What stays open: previews, the docs, every **agent prompt** (`kind` `prompt` and `kit_prompt` always pass) and **install command** (the CLI registry `/r/*.json` is open anyway), "Copy link", the MCP setup, "View source on GitHub", the homepage theme playground's CSS, and code blocks in prose docs (setup instructions).

## The API

```tsx
import { AuthProvider } from "@/components/auth/auth-provider";
import { AuthUserMenu } from "@/components/auth/auth-user-menu";
import { CodeGate, useCodeGate } from "@/components/auth/code-gate";
```

- `<AuthProvider>`: mount once around the site. Holds the sign-in dialog and the star prompt; reads the session after hydration (server HTML never depends on it). `/admin` and `/account` mount their own; a root-level one wins and the inner ones become pass-through.
- `useCodeGate(meta?)` → `{ run, view, allow, locked, status, signIn }`
  - `await gate.run(() => copy(text), meta?)`: runs the action when allowed (signed in, gate off, or the Worker unreachable: the gate fails open), else opens the sign-in dialog and returns `undefined`. Call it straight from the click handler: when the session is known the action runs synchronously, which the clipboard needs.
  - `gate.allow(meta?)`: the same decision synchronously, for a link, a menu row or a `getText` callback. `false` = stop, the dialog is open.
  - `await gate.view(() => openCode())`: the same decision for revealing code instead of copying it. Never counted, no star prompt. `gate.locked` is true while a reveal would be refused.
  - A copy that stops at the dialog (`gate_shown`) and a prompt copied without an account (`item_prompt`) are counted without a name (`POST /api/hits`; `src/lib/hits.ts`).
  - A signed-in copy is counted (`POST /api/events`, `copy_code` with `item` + `kind`) and may bring up the star prompt (first gated copy per browser; never again after a click or two "Maybe later").
  - `meta = { item: "<docs slug>", kind: "source" | "example" | "file" | "prompt" | "markdown" | "ai_handoff" }`, or for a style kit `{ item: "kit-<id>", kind: "kit_prompt" | "kit_command" }`.
- `<CodeGate item kind match?>`: gates clicks inside it without editing the wrapped component (capture phase, `display: contents`, no layout change). `match` is a CSS selector so only clicks on matching elements are gated (e.g. the Copy button of a card that also has tabs). Without `match` every click in its React subtree is gated, including rows of menus it renders through portals.
- `<AuthUserMenu />`: the header account control, one 32px square like the icons beside it: the kit `UserMenu` (Account, Admin for admins, Sign out) when signed in, a "Sign in" icon button when signed out and the gate is on, an empty square otherwise. With the build switch on the square is always in the server HTML, so the header never shifts (measured: 0 header layout shifts on `/` and `/docs/dot-ripple`, gate on and off, 1440 and 390); without it there is no square at all.

## Edits, file by file

### 1. `src/app/layout.tsx`: mount the provider

```tsx
import { AuthProvider } from "@/components/auth/auth-provider";
// in <body>, around the children:
<AuthProvider>{children}</AuthProvider>
```

### 2. `src/components/site/site-top-bar.tsx`: account control in the header

In `SiteTopBar`, `<AuthUserMenu />` after the GitHub link inside `actions`:

```tsx
import { AuthUserMenu } from "@/components/auth/auth-user-menu";
// …
actions={
  <>
    {repoUrl && (<Tooltip content="GitHub">…existing <a>…</Tooltip>)}
    <AuthUserMenu />
  </>
}
```

### 3. `registry/some-uiux/ui/some-uiux/blocks/docs/docs-preview.tsx`: mark the code tab's Copy

`CopyCode` (≈ line 240): add `data-copy="code"` to its `<button>`. Kit behaviour is unchanged; the attribute only lets the site target that button.

### 4. `registry/some-uiux/ui/some-uiux/blocks/docs/docs-install.tsx`: mark the Copy buttons

`CopyBtn` (≈ line 36): add `data-copy={kind ?? "file"}` to its `<button>` (values: `command` for the CLI command, `prompt` for PromptBlock, `file` for a manual-install file).

### 5. `src/components/docs/example-card.tsx`: gate the example's Code tab and its Copy

Wrap the `<DocsPreview …>` element built in `card`:

```tsx
import { CodeGate } from "@/components/auth/code-gate";
const card = (
  <CodeGate item={slug} kind="example" match='[data-copy="code"]'>
    <DocsPreview …unchanged…>{children}</DocsPreview>
  </CodeGate>
);
```

The card owns the open tab, so the Code tab and "View code" go through `gate.view`, and the tab it hands `DocsPreview` falls back to Preview while `gate.locked`:

```tsx
const { view, locked } = useCodeGate();
<DocsPreview tab={locked ? "preview" : tab} onTabChange={(t) => (t === "code" ? void view(() => setTab("code")) : setTab("preview"))} … />
```

The code is still in the page's static HTML and in the open registry, so this is a prompt to sign in, not access control.

`TemplateShowcase` renders an `ExampleCard`, so templates are covered by this edit.

### 6. `src/components/docs/install-block.tsx`: gate manual-install files and the prompt, not commands

In `InstallBlock`, wrap `<DocsInstall …>`:

```tsx
import { CodeGate } from "@/components/auth/code-gate";
return (
  <CodeGate item={name} kind="file" match='[data-copy="file"]'>
    <CodeGate item={name} kind="prompt" match='[data-copy="prompt"]'>
      <DocsInstall …unchanged… />
    </CodeGate>
  </CodeGate>
);
```

The Manual tab shows the item's files, so it opens through `gate.view`. `DocsInstall` takes the open tab for that (`tab` / `onTabChange`, optional; unset, it keeps its own):

```tsx
const [tab, setTab] = useState("cli");
const { view, locked } = useCodeGate();
<DocsInstall tab={locked ? "cli" : tab} onTabChange={(t) => (t === "manual" ? void view(() => setTab(t)) : setTab(t))} … />
```

`InstallChip` (the install command) stays ungated.

### 7. `registry/some-uiux/ui/some-uiux/blocks/docs/docs-page-header.tsx`: forward the menu event

`CopyPageButton` drops the menu's select event, which the site needs to stop a gated link row. Change the prop type to `onSelect?: (item: MenuItem, event: MenuSelectEvent) => void` (import `MenuSelectEvent` from `../../menu`) and the call (≈ line 85) to `onSelect={(item, event) => onSelect?.(item, event)}`. Backward compatible.

### 8. `src/components/docs/copy-page-menu.tsx`: gate Markdown, prompt and the AI hand-offs

```tsx
import { useCodeGate } from "@/components/auth/code-gate";
// in CopyPageMenu:
const gate = useCodeGate();
const GATED: Record<string, CopyKind> = { "view-md": "markdown", claude: "ai_handoff", chatgpt: "ai_handoff" };
// (import type { CopyKind } from "@/components/auth/code-gate")

<CopyPageButton
  getText={() => {
    // The main segment copies the page as Markdown. Throwing aborts that copy (CopyPageButton catches it).
    if (!gate.allow({ item: slug, kind: "markdown" })) throw new Error("sign in to copy");
    return markdown;
  }}
  items={items}
  onSelect={(item, event) => {
    if (item.id === "markdown") {
      if (gate.allow({ item: slug, kind: "markdown" })) void copy(markdown, "Page copied as Markdown");
    } else if (item.id === "prompt" && prompt) {
      if (gate.allow({ item: slug, kind: "prompt" })) void copy(prompt, "Prompt copied");
    } else if (item.id === "mcp") void copy(MCP_SETUP, "MCP setup copied");
    else if (GATED[item.id] && !gate.allow({ item: slug, kind: GATED[item.id] })) event.preventDefault(); // link rows
  }}
/>
```

"View source on GitHub" and "MCP: add the registry" stay open. (The menu calls `onSelect` with the row's real click event before the browser follows the link, so `preventDefault()` stops a signed-out hand-off.)

### 9. `src/components/site/site-top-bar.tsx`: the search palette's ⌘⇧C (copy prompt)

In `SiteSearch`, `const gate = useCodeGate();` and at the top of the `prompt` action's `run`:

```tsx
if (!gate.allow({ item: e.slug, kind: "prompt" })) return "Sign in to copy the prompt";
```

(`gate` joins the `useMemo` deps.) The sign-in dialog opens above the palette (both are native modal dialogs; the newer one is on top). ⌘C (install command) stays open.

### 10. Build and deploy

`scripts/deploy-preview.sh`: `NEXT_PUBLIC_AUTH_URL=/api/auth` in the `next build` environment, always. The gate itself turns on at runtime (above).

## Local check

Run the Worker (`cd auth && npm run dev`, `.dev.vars` with `TRUSTED_ORIGINS=http://localhost:3200`), then open any dev-server page with `?auth=http://localhost:8787/api/auth` (development builds only; `?auth=off` clears it). The magic link for an address is at `http://localhost:8787/api/_dev/outbox?email=…`.

## Pages added

- `/admin` (noindex): role-gated dashboard: overview, users (ban/unban, sign out everywhere, admin role, delete), events log, CSV exports. Shows "Auth is not configured" when the gate is off.
- `/account` (noindex, follow): the signed-in account (sign out, delete account), sign-in error messages (`?error=`), and the privacy note at `/account#privacy`, which the sign-in dialog links to. Consider a "Privacy" link in the site footer pointing at `/account#privacy`.
