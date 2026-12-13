---
name: some-uiux-motion
description: Animate the way some-uiux does - the shared motion tokens (MOTION durations, EASE curves, SPRING presets), the helpers in lib/some-uiux/motion.tsx (Fold, useMotionList/RowShell, useFlip, Flash, SwapText, usePlay, TickNumber, Odometer, useSpring) and the reduced-motion, offscreen and frequency rules every item follows. Use when adding or reviewing transitions, list animations, counters or any motion in a project that uses some-uiux.
---

# Motion in some-uiux

Every some-uiux item animates from one small set of tokens and helpers in `lib/some-uiux/motion.tsx` (installed with any animated item, or alone with `npx shadcn@latest add @some-uiux/motion`). Use them instead of new durations, curves or animation libraries, so your screens move like the kit.

## Rules

1. **Motion explains a change.** Something appeared, moved, finished or needs attention. No motion for decoration on things people use all day.
2. **Frequency sets the budget.** Many times a minute (typing, hovering, toggling): `MOTION.fast` or instant. A few times a session (opening a panel, a run finishing): `base` to `travel`. Rare moments (a deploy succeeded): `celebrate` / `pop`.
3. **Three curves, never ease-in.** `EASE.out` for anything that enters, leaves, opens or closes (exit just shorter). `EASE.inOut` for something already on screen that moves or resizes. `EASE.spring` (small overshoot) only for a rare confirm. `EASE.glide` (with `MOTION.glide`) for an open, a fold or an indicator glide.
4. **Compositor only.** Animate `transform` and `opacity`. The one exception the kit allows is a fold on grid rows (`Fold`), which needs no measuring.
5. **Reduced motion means instant.** Under `prefers-reduced-motion: reduce` states change at once; loops show a still frame. Never only slow it down.
6. **Offscreen and hidden tabs pause.** Anything that animates every frame stops when it scrolls out of view or the tab is hidden.
7. **Interruptible.** A new change starts from where things are drawn now; nothing waits for an animation to end.

## Tokens

```ts
import { EASE, MOTION, SPRING } from "@/lib/some-uiux/motion";

// MOTION (ms): fast 120 · base 180 · slow 280 · travel 420 · celebrate 760 · glide 410 · pop 670
// EASE: out, inOut, spring (cubic-bezier) · glide, pop (linear() spring curves)
// SPRING: glide { stiffness: 380, damping: 34 } · pop { stiffness: 500, damping: 18 }
export const panel = { duration: MOTION.base, easing: EASE.out };
export const settle = SPRING.glide;
```

The same values are CSS variables on `:root`, written into your global CSS by the core item (`some-uiux-core`): `--su-dur-fast`, `--su-dur`, `--su-dur-slow`, `--su-dur-travel`, `--su-dur-celebrate`, `--su-dur-glide`, `--su-dur-pop`, `--su-ease-out`, `--su-ease-inout`, `--su-ease-glide`, `--su-ease-pop`. In Tailwind, `transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none` matches the kit. Setting `--su-dur` on a region retimes the kit inside it.

## Helpers

```tsx
"use client";
import { useState } from "react";
import { Flash, Fold, MotionStyle, RowShell, SwapText, TickNumber, useMotionList } from "@/lib/some-uiux/motion";

interface Job {
  id: string;
  title: string;
  status: "queued" | "running" | "done";
}

export function JobList({ jobs, spent }: { jobs: Job[]; spent: number }) {
  const rows = useMotionList(jobs, (j) => j.id);
  const [open, setOpen] = useState(false);
  return (
    <section className="grid gap-2">
      <MotionStyle />
      <p className="text-sm">
        Spent <TickNumber value={spent} format={(n) => `$${n.toFixed(2)}`} />
      </p>
      <ul className="grid">
        {rows.map((row) => (
          <RowShell key={row.key} row={row} innerClassName="flex justify-between py-1.5">
            <span>{row.item.title}</span>
            <Flash value={row.item.status}>
              <SwapText value={row.item.status}>{row.item.status}</SwapText>
            </Flash>
          </RowShell>
        ))}
      </ul>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Details
      </button>
      <Fold open={open}>
        <p className="py-2 text-sm text-muted-foreground">Jobs retry twice before they fail.</p>
      </Fold>
    </section>
  );
}
```

| Helper | Does |
| --- | --- |
| `<MotionStyle />` | Injects the shared keyframes once (hoisted, deduplicated). Render it in any component that uses the classes below. |
| `Fold` | Opens and closes a region on grid rows, no layout jump, unmounts after close. |
| `useMotionList` + `RowShell` | Rows added after mount slide in, removed rows collapse out. `delay` on `RowShell` staggers a batch (`stagger(n)` gives the delays). |
| `useFlip(ref)` | Children marked `data-su-flip="<key>"` glide to their new place when the list reorders. |
| `Flash` / `SwapText` | A changed value flashes once / settles in; still on first render. |
| `usePlay(value, pick)` | Picks one of `draw`, `shake`, `pulse`, `pop`, `confirm` once per change; put it in `data-su-m` on an element keyed by the value. |
| `TickNumber`, `Odometer` | A number that counts, or rolls digit by digit. |
| `useSpring(target, SPRING.glide)`, `createSpring` | An interruptible spring for things that follow the hand. |
| `useIndicator()` | A selection indicator that glides between items. |
| `prefersReducedMotion()` | `true` when the reader asked for no motion (false on the server). |

## Your own animations

```tsx
"use client";
import { useRef } from "react";
import { EASE, MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";

export function NudgeButton() {
  const ref = useRef<HTMLButtonElement>(null);
  const nudge = () => {
    if (prefersReducedMotion()) return;
    ref.current?.animate([{ transform: "translateX(0)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }], { duration: MOTION.slow, easing: EASE.inOut });
  };
  return (
    <button ref={ref} type="button" onClick={nudge}>
      Try again
    </button>
  );
}
```

## Pitfalls

- Never import a second animation library for something the helpers cover; it doubles the reduced-motion work.
- Do not animate `width`, `height`, `top`, `left`, `filter: blur()` on large areas or `box-shadow` per frame.
- `Fold` closed on first render mounts nothing; do not query its children before it opens.
- Keep text readable while it moves: `SwapText` keeps full opacity from the first frame for that reason. Do not fade words in from 0 on content people read.
- Celebrations (confetti, `pop`) only for rare, real successes, never on page load.
- Test once with reduced motion on (macOS: Accessibility > Display > Reduce motion; DevTools: Rendering > Emulate prefers-reduced-motion).
