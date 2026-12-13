"use client";
/** @registry name="reasoning-effort" type="ui" title="Reasoning Effort" description="Choose how hard the model thinks: Low, Medium or High, with what each costs and a meter of the thinking budget spent in the current run. As a panel, or as a compact menu for a composer toolbar." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/reasoning-effort.tsx @37792a4. */

import { useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu } from "@/components/ui/some-uiux/menu";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export interface EffortLevel {
  value: string;
  label: string;
  /** Thinking budget in tokens. Shown with the meter. */
  budget?: number;
  /** One line on what it is for, e.g. "Quick answers, lowest cost". */
  description?: string;
}

export const DEFAULT_EFFORT_LEVELS: EffortLevel[] = [
  { value: "low", label: "Low", budget: 1024, description: "Quick answers to simple questions. Lowest cost." },
  { value: "medium", label: "Medium", budget: 8192, description: "Thinks before answering. Right for most work." },
  { value: "high", label: "High", budget: 32768, description: "Reasons through hard problems. Slower, costs more." },
];

export interface ReasoningEffortProps {
  levels?: EffortLevel[];
  /** The chosen level. Controlled; or use `defaultValue`. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Thinking tokens spent in the current run. Shows a meter against the level's budget. */
  spent?: number;
  /** "panel": label, segmented choice, description and meter. "compact": a small button with a menu, for a composer toolbar. Default "panel". */
  variant?: "panel" | "compact";
  /** Heading of the panel. Default "Thinking". */
  label?: string;
  disabled?: boolean;
  className?: string;
}

const fmt = (n: number) => n.toLocaleString("en-US");
const FULL = "Budget used up: the model answers with what it has.";
const compact = (n: number) => (n >= 1000 ? `${Math.round(n / 1024)}k` : String(n));

/** Signal bars that fill with the level: one, two or three of three. */
export function EffortGlyph({ level, of, className }: { level: number; of: number; className?: string }) {
  const bars = Math.max(3, of);
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-4", className)}>
      {Array.from({ length: bars }, (_, i) => {
        const h = 4 + (i * 8) / (bars - 1);
        const w = 10 / bars;
        return <rect key={i} x={3 + i * (w + 1.2)} y={13 - h} width={w} height={h} rx="0.9" fill="currentColor" opacity={i < level ? 1 : 0.25} />;
      })}
    </svg>
  );
}

/**
 * How hard the model thinks before it answers. The panel shows the levels as a segmented choice with what the
 * chosen one is for, and, during a run, a meter of the thinking budget spent. The compact variant is a small button
 * with a menu, for a composer toolbar.
 */
export function ReasoningEffort({ levels = DEFAULT_EFFORT_LEVELS, value, defaultValue, onValueChange, spent, variant = "panel", label = "Thinking", disabled, className }: ReasoningEffortProps) {
  const [own, setOwn] = useState(defaultValue ?? levels[Math.min(1, levels.length - 1)]?.value ?? "");
  const current = value ?? own;
  const index = Math.max(0, levels.findIndex((l) => l.value === current));
  const level = levels[index];
  const set = (v: string) => {
    if (value === undefined) setOwn(v);
    onValueChange?.(v);
  };

  if (variant === "compact") {
    return (
      <Menu
        aria-label={`${label} effort`}
        role="menu"
        items={levels.map((l, i) => ({
          id: l.value,
          label: l.label,
          description: l.description,
          kind: "radio" as const,
          checked: l.value === current,
          icon: <EffortGlyph level={i + 1} of={levels.length} />,
          trailing: l.budget ? <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{compact(l.budget)}</span> : undefined,
          textValue: l.label,
        }))}
        width={300}
        onSelect={(item) => set(item.id)}
        trigger={
          <Button variant="ghost" size="sm" disabled={disabled} aria-label={`${label}: ${level?.label ?? ""}`} icon={<EffortGlyph level={index + 1} of={levels.length} />} className={cn("text-muted-foreground hover:text-foreground aria-expanded:text-foreground", className)}>
            {level?.label}
          </Button>
        }
      />
    );
  }

  const budget = level?.budget;
  const ratio = budget && spent !== undefined ? Math.min(1, spent / budget) : 0;
  const full = spent !== undefined && budget !== undefined && spent >= budget;
  const near = !full && ratio >= 0.85;

  return (
    <div data-slot="reasoning-effort" className={cn("flex w-full flex-col gap-2.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] font-medium text-foreground">{label}</span>
        {budget !== undefined && (
          <span className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
            {spent !== undefined ? `${fmt(Math.min(spent, budget))} / ` : "up to "}
            {fmt(budget)} tokens
          </span>
        )}
      </div>
      <SegmentedControl aria-label={`${label} effort`} disabled={disabled} value={current} onValueChange={set} options={levels.map((l) => ({ value: l.value, label: l.label }))} className="w-full" />
      {level?.description && <p className="text-[12.5px] leading-[1.45] text-muted-foreground">{level.description}</p>}
      {/* Always mounted, so running out of budget mid-run is announced. */}
      <span className="sr-only" aria-live="polite">
        {full ? FULL : ""}
      </span>
      {spent !== undefined && budget !== undefined && (
        <div className="flex flex-col gap-1.5">
          <div
            role="progressbar"
            aria-label="Thinking budget used"
            aria-valuemin={0}
            aria-valuemax={budget}
            aria-valuenow={Math.min(spent, budget)}
            aria-valuetext={`${fmt(Math.min(spent, budget))} of ${fmt(budget)} tokens`}
            className="h-1.5 w-full overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)] forced-colors:outline forced-colors:outline-1"
          >
            <div
              className={cn(
                "h-full origin-left rounded-full transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none",
                full ? "bg-amber-500" : near ? "bg-amber-500/80" : "bg-[color:var(--su-accent,var(--primary))]",
              )}
              style={{ transform: `scaleX(${ratio})` }}
            />
          </div>
          {full && (
            <p aria-hidden="true" className="text-[12px] text-amber-700 dark:text-amber-400">
              {FULL}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default ReasoningEffort;
