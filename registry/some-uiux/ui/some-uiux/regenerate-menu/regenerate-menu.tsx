"use client";
/** @registry name="regenerate-menu" type="ui" title="Regenerate Menu" description="Regenerate a reply, or open a menu to retry it shorter, longer, simpler or more detailed, or with another model. A split button that spins while the new reply is on its way." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/regenerate-menu.tsx @37792a4. */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu, type MenuItem, type MenuSection } from "@/components/ui/some-uiux/menu";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";

export interface RegenerateStyle {
  id: string;
  label: string;
  description?: string;
  icon?: ReactNode;
}

export interface RegenerateModel {
  id: string;
  name: string;
  /** Muted line under the name, e.g. "Fastest, for short answers". */
  description?: string;
  icon?: ReactNode;
}

/** What to regenerate with: the same settings, a style, or another model. */
export type RegenerateRequest = { kind: "again" } | { kind: "style"; style: string } | { kind: "model"; model: string };

export interface RegenerateMenuProps {
  /** Called with what was picked. Return a promise to spin until it settles, or control it with `regenerating`. */
  onRegenerate: (request: RegenerateRequest) => void | Promise<unknown>;
  regenerating?: boolean;
  /** Ways to change the reply. Default: Shorter, Longer, Simpler, More detailed. An empty list hides the group. */
  styles?: RegenerateStyle[];
  /** Models to retry with, in a submenu. Leave out to hide it. */
  models?: RegenerateModel[];
  /** The model that wrote this reply: checked in the submenu. */
  model?: string;
  /** "split" (default): Regenerate runs at once and a chevron opens the menu. "menu": one button opens the menu. */
  variant?: "split" | "menu";
  /** Text beside the icon, e.g. "Retry". Default none (icon only, with a tooltip). */
  label?: string;
  disabled?: boolean;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Icon = {
  regen: (cls?: string) => (
    <svg {...svg} className={cls}>
      <path d="M12.75 6A5 5 0 1 0 13 9.5M13 3v3h-3" />
    </svg>
  ),
  chevron: (
    <svg {...svg}>
      <path d="M4.5 6.5L8 10l3.5-3.5" />
    </svg>
  ),
  shorter: (
    <svg {...svg}>
      <path d="M3 5h10M3 8h6M3 11h3" />
    </svg>
  ),
  longer: (
    <svg {...svg}>
      <path d="M3 4h10M3 7h10M3 10h10M3 13h6" />
    </svg>
  ),
  simpler: (
    <svg {...svg}>
      <circle cx="8" cy="8" r="5.25" />
      <path d="M5.75 9.5c.6.8 1.35 1.25 2.25 1.25s1.65-.45 2.25-1.25M6 6.5h.01M10 6.5h.01" />
    </svg>
  ),
  detailed: (
    <svg {...svg}>
      <path d="M8 2.5v3M8 10.5v3M2.5 8h3M10.5 8h3M4.2 4.2l1.6 1.6M10.2 10.2l1.6 1.6M11.8 4.2l-1.6 1.6M5.8 10.2l-1.6 1.6" />
    </svg>
  ),
  model: (
    <svg {...svg}>
      <rect x="3" y="3" width="10" height="10" rx="2.5" />
      <path d="M6 6.5h4M6 9.5h2.5" />
    </svg>
  ),
};

export const DEFAULT_STYLES: RegenerateStyle[] = [
  { id: "shorter", label: "Shorter", icon: Icon.shorter },
  { id: "longer", label: "Longer", icon: Icon.longer },
  { id: "simpler", label: "Simpler", icon: Icon.simpler },
  { id: "detailed", label: "More detailed", icon: Icon.detailed },
];

const AGAIN = "su-regen-again";
const STYLE = "su-regen-style:";
const MODEL = "su-regen-model:";

/**
 * Regenerate for the line of actions under a reply. The split button runs a plain retry at once; its chevron (or
 * the whole button with variant="menu") opens a menu to retry the reply shorter, longer, simpler, more detailed, or
 * with another model. The icon spins until the returned promise settles.
 */
export function RegenerateMenu({ onRegenerate, regenerating: regeneratingProp, styles = DEFAULT_STYLES, models, model, variant = "split", label, disabled, className }: RegenerateMenuProps) {
  const [busy, setBusy] = useState(false);
  const regenerating = regeneratingProp ?? busy;
  const [status, setStatus] = useState("");
  // Whether still mounted when a regenerate settles (set again on remount, e.g. under StrictMode).
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const run = async (request: RegenerateRequest) => {
    if (regenerating || disabled) return;
    const what = request.kind === "again" ? "Regenerating" : request.kind === "style" ? `Regenerating: ${styles.find((s) => s.id === request.style)?.label ?? request.style}` : `Regenerating with ${models?.find((m) => m.id === request.model)?.name ?? request.model}`;
    setStatus(what);
    const r = onRegenerate(request);
    if (r && typeof (r as Promise<unknown>).then === "function") {
      setBusy(true);
      try {
        await r;
      } finally {
        if (alive.current) {
          setBusy(false);
          setStatus("New reply ready");
        }
      }
    }
  };

  const sections: MenuSection[] = [
    { id: "again", items: [{ id: AGAIN, label: "Try again", icon: Icon.regen(), description: variant === "menu" ? "Same settings" : undefined, disabled: regenerating }] },
    ...(styles.length ? [{ id: "style", label: "Change the reply", items: styles.map((s): MenuItem => ({ id: STYLE + s.id, label: s.label, description: s.description, icon: s.icon, disabled: regenerating })) }] : []),
    ...(models?.length
      ? [
          {
            id: "model",
            items: [
              {
                id: "su-regen-models",
                label: "Use another model",
                icon: Icon.model,
                disabled: regenerating,
                items: models.map((m): MenuItem => ({ id: MODEL + m.id, label: m.name, description: m.description, icon: m.icon, kind: "radio", checked: m.id === model, textValue: m.name })),
              },
            ],
          },
        ]
      : []),
  ];

  const pick = (item: MenuItem) => {
    if (item.id === AGAIN) run({ kind: "again" });
    else if (item.id.startsWith(STYLE)) run({ kind: "style", style: item.id.slice(STYLE.length) });
    else if (item.id.startsWith(MODEL)) run({ kind: "model", model: item.id.slice(MODEL.length) });
  };

  const spin = Icon.regen(cn("size-3.5", regenerating && "motion-safe:animate-spin"));
  const ghost = "text-muted-foreground hover:text-foreground aria-expanded:bg-[color-mix(in_srgb,var(--muted)_70%,transparent)] aria-expanded:text-foreground";

  return (
    <div data-slot="regenerate-menu" className={cn("inline-flex items-center", className)}>
      {variant === "split" ? (
        <>
          <Tooltip content={regenerating ? "Regenerating" : "Regenerate"}>
            <Button
              variant="ghost"
              size="sm"
              aria-label={regenerating ? "Regenerating" : "Regenerate"}
              aria-disabled={regenerating || undefined}
              disabled={disabled}
              onClick={() => run({ kind: "again" })}
              icon={spin}
              className={cn(ghost, "rounded-r-[4px]", label && "pr-2")}
            >
              {label}
            </Button>
          </Tooltip>
          <Menu
            aria-label="Regenerate options"
            align="start"
            items={sections}
            onSelect={pick}
            trigger={<Button variant="ghost" size="sm" aria-label="Regenerate options" disabled={disabled} icon={Icon.chevron} className={cn(ghost, "w-6 rounded-l-[4px] px-0 pointer-coarse:w-8")} />}
          />
        </>
      ) : (
        <Menu
          aria-label="Regenerate options"
          align="start"
          items={sections}
          onSelect={pick}
          trigger={
            <Button variant="ghost" size="sm" aria-label={label ? undefined : regenerating ? "Regenerating" : "Regenerate options"} disabled={disabled} icon={spin} iconRight={label ? Icon.chevron : undefined} className={ghost}>
              {label}
            </Button>
          }
        />
      )}
      <span className="sr-only" aria-live="polite">
        {status}
      </span>
    </div>
  );
}

export default RegenerateMenu;
