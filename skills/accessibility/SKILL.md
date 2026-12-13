---
name: some-uiux-accessibility
description: Accessibility checklist for screens built with some-uiux - names for icon buttons, charts, canvases and regions, labels and errors on fields, focus, keyboard, live announcements for agent and chat updates, contrast with tones and accents, reduced motion and touch targets. Use when building, reviewing or fixing any UI that uses some-uiux items, and before shipping a page.
---

# Accessibility with some-uiux

The kit's parts handle their own semantics: roles, keyboard support, focus rings, live regions, reduced motion. Most accessibility bugs appear where they are composed: a missing name, a field without a label, an announcement flood, a colour override. Go through this list for every screen.

## 1. Every control has a name

```tsx
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { Switch } from "@/components/ui/some-uiux/switch";

export function Settings() {
  return (
    <form className="grid gap-4">
      {/* Icon-only buttons are square and silent without aria-label. */}
      <Button icon={<Plus />} aria-label="Add a model" />

      {/* Input has no label prop: pair it with a <label> and describe errors with aria-describedby. */}
      <div className="grid gap-1.5">
        <label htmlFor="budget" className="text-sm font-medium">
          Monthly budget
        </label>
        <Input id="budget" inputMode="decimal" invalid aria-invalid aria-describedby="budget-error" />
        <p id="budget-error" className="text-sm text-red-700 dark:text-red-300">
          Enter an amount in dollars, e.g. 250.
        </p>
      </div>

      {/* Switch, Checkbox and similar take `label`. */}
      <Switch label="Email me when a run fails" defaultChecked />
    </form>
  );
}
```

Names the kit asks for, and that you must fill with real words:

- `Chart` `label`, `Waveform` / `ScrollingWaveform` `label`, `ShaderCanvas` `label` (only when the picture means something; without it the canvas is hidden from assistive tech).
- `MessageScrollerViewport` `aria-label` ("Conversation"), `DataTable` `aria-label`, `SegmentedControl` `aria-label`.
- Logos: `LogoCloud` uses each logo's `name` as its accessible name.

## 2. Keyboard and focus

- Tab through the screen once. Every action must be reachable and show a focus ring. Kit parts use the `focusRing` classes from `lib/some-uiux/utils.ts`; reuse them on your own interactive elements:

```tsx
import { cn, focusRing } from "@/lib/some-uiux/utils";

export function CardLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className={cn("block rounded-xl border p-4", focusRing)}>
      {children}
    </a>
  );
}
```

- Do not remove outlines with `outline-none` unless you add a visible `focus-visible` style back.
- `Dialog` and `Sheet` open a native modal `<dialog>` (the rest of the page goes inert, Escape closes); the kit's menus and popovers manage focus too. Use them instead of hand-rolled overlay `div`s.
- Scrollable regions you add (a wide table wrapper, a code panel) need `tabIndex={0}`, a `role="region"` and an `aria-label`, so keyboard users can scroll them.

## 3. Live updates without a flood

- Agent and chat views announce changes for you: `ApprovalPrompt` announces new requests (`live`), `AgentPlan` announces step changes (`announce`). Leave them on in real apps; turn them off only for scripted demos that run on a timer.
- Stream answers into one message element. Mark it `aria-busy` while streaming instead of announcing every token.
- Status text that changes (Saved, Failed, Reconnecting) goes in a polite live region or a toast from the kit, not in an alert dialog.

## 4. Colour and contrast

- Body text at least 4.5:1, large text and UI parts 3:1, in light and in dark.
- Use `tone` on Badge, Tag, Alert, Progress and StatusDot; the tones are tuned for both modes. If you set `--su-accent`, check `--su-accent-foreground` on it.
- Never carry meaning by colour alone: keep the word ("Failed", "Needs you") or an icon with it.
- Text over backgrounds and shaders: use `focus="center"` / `"band"` or a solid panel (see `some-uiux-shader-backgrounds`).

## 5. Motion

- Kit animations stop under `prefers-reduced-motion: reduce`. Your own animations must too: `motion-reduce:` in Tailwind, or `prefersReducedMotion()` from `lib/some-uiux/motion`.
- Nothing flashes more than three times a second. Auto-playing content that lasts longer than five seconds needs a pause control or must stop on its own.

## 6. Structure and touch

- One `h1`; headings in order. Blocks take `as` for their heading level (e.g. `HeroCentered as="h2"`).
- `lang` on `<html>`. Landmarks: `header`, `main`, `nav`, `footer`.
- Touch targets at least 24×24 CSS px (44×44 for primary actions on mobile). Size `sm` and `xs` buttons are for dense desktop tools.
- Check the screen at 320–360px wide and at 200% zoom: no sideways scroll, nothing cut off.

## 7. Test before you ship

A minimal check per page: load it in light and dark, run axe (for example `new AxeBuilder({ page }).analyze()` from `@axe-core/playwright` in a Playwright test), fail on `serious` and `critical` violations, then tab through it by hand and try it once with reduced motion on. Automated checks find only part of the problems; the manual pass is not optional.
