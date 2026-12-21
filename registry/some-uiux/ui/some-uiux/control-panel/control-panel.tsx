"use client";
/** @registry name="control-panel" type="ui" title="Control Panel" description="A tweak panel drawn from a settings object: numbers, switches, choices, text, colours, vectors, XY pads, angles, live monitors and action buttons, nested in folding groups. Its values are one flat object keyed like the settings, with change and commit callbacks, Reset to defaults and Copy as JSON." */
/* Adapted from ouestlabs/audio-ui (MIT, © 2025 Ouest Labs) apps/www/src/registry/bases/audio-ui/elements/settings-panel.tsx @35c14c8.
   Rewritten for some-uiux without the UI SDK kernel: the fields are kit components (Slider, ScrubInput, Switch, Select,
   SegmentedControl, Input, ColorPicker, VectorField, XYPad, AngleField, MonitorField, Button), folders fold with the kit's
   Fold, and the panel adds a header with Reset and Copy. */

import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Select } from "@/components/ui/some-uiux/select";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Input } from "@/components/ui/some-uiux/input";
import { Button } from "@/components/ui/some-uiux/button";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { ColorPicker } from "@/components/ui/some-uiux/color-picker/color-picker";
import { ScrubInput } from "@/components/ui/some-uiux/scrub-input/scrub-input";
import { VectorField } from "@/components/ui/some-uiux/vector-field/vector-field";
import { XYPad, type XYPoint } from "@/components/ui/some-uiux/xy-pad/xy-pad";
import { AngleField } from "@/components/ui/some-uiux/angle-field/angle-field";
import { MonitorField } from "@/components/ui/some-uiux/monitor-field/monitor-field";

export interface ControlOption {
  value: string;
  label: string;
}

interface Described {
  /** The row's name. Default: the key in words, `glowRadius` is "Glow radius". */
  label?: string;
  /** A short note on what the setting does, behind an info button after the name. */
  hint?: string;
  disabled?: boolean;
}

/** One entry of a settings object: the field it draws. */
export type ControlSetting =
  | (Described & { type: "number"; defaultValue?: number; min?: number; max?: number; step?: number; unit?: string; format?: (value: number) => string })
  | (Described & { type: "switch"; defaultValue?: boolean })
  | (Described & { type: "choice"; defaultValue?: string; options: readonly ControlOption[] })
  | (Described & { type: "select"; defaultValue?: string; options: readonly ControlOption[] })
  | (Described & { type: "text"; defaultValue?: string; placeholder?: string })
  | (Described & { type: "color"; defaultValue?: string; alpha?: boolean })
  | (Described & { type: "vector"; defaultValue?: number[]; min?: number; max?: number; step?: number; axes?: string[]; unit?: string; linkable?: boolean })
  | (Described & { type: "xy"; defaultValue?: XYPoint; minX?: number; maxX?: number; minY?: number; maxY?: number; stepX?: number; stepY?: number; axisLabels?: [string, string] })
  | (Described & { type: "angle"; defaultValue?: number; step?: number; convention?: "compass" | "math" })
  | (Described & { type: "monitor"; read: () => number; min?: number; max?: number; format?: (value: number) => string; interval?: number })
  | (Described & { type: "action"; actions: readonly ControlOption[]; onAction: (value: string) => void })
  | { type: "folder"; label?: string; defaultOpen?: boolean; settings: ControlSettings }
  | { type: "separator" };

/** A settings object: one entry per key, drawn in order. */
export type ControlSettings = Readonly<Record<string, ControlSetting>>;

type ValueOf<S> = S extends { type: "number" | "angle" }
  ? number
  : S extends { type: "switch" }
    ? boolean
    : S extends { type: "vector" }
      ? number[]
      : S extends { type: "xy" }
        ? XYPoint
        : S extends { type: "choice" | "select" | "text" | "color" }
          ? string
          : never;
type HeldKeys<S extends ControlSettings> = { [K in keyof S]: ValueOf<S[K]> extends never ? never : K }[keyof S];
type FolderValues<S extends ControlSettings> = { [K in keyof S]: S[K] extends { settings: infer Inner extends ControlSettings } ? ControlValues<Inner> : never }[keyof S];
type Both<U> = (U extends unknown ? (v: U) => void : never) extends (v: infer I) => void ? I : never;

/** The values of a settings object: one flat object, a folder's keys beside the rest. */
export type ControlValues<S extends ControlSettings> = { [K in HeldKeys<S>]: ValueOf<S[K]> } & ([FolderValues<S>] extends [never] ? unknown : Both<FolderValues<S>>);

export type ControlChange<S extends ControlSettings> = <K extends keyof ControlValues<S>>(key: K, value: ControlValues<S>[K], values: ControlValues<S>) => void;

export interface ControlPanelProps<S extends ControlSettings> {
  /** What the panel holds: one field per key, folders by nesting. */
  settings: S;
  /** Values held outside, by key; those given win over the panel's own. */
  values?: Partial<ControlValues<S>>;
  /** Every change: each move of a drag, each key, each keystroke. */
  onValueChange?: ControlChange<S>;
  /** Once a change settles: a drag released, a key, a choice made, a text field left. */
  onValueCommit?: ControlChange<S>;
  /** Title in the header. Without a title, actions or collapse there is no header. */
  title?: ReactNode;
  /** A Reset button in the header that puts every value back to its default. Default true. */
  resettable?: boolean;
  /** A Copy button in the header that copies the values as JSON. Default true. */
  copyable?: boolean;
  /** The header folds the whole panel. Default false. */
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  /** "sm" for dense panels. Default "md". */
  size?: "sm" | "md";
  "aria-label"?: string;
  className?: string;
}

type Values = Record<string, unknown>;

/** A key in words: `glowRadius` and `glow_radius` are "Glow radius". */
export function labelOf(key: string, label?: string) {
  if (label) return label;
  const words = key
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/[-_]+/g, " ")
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
}

/** The value a setting starts on. */
function startOf(s: ControlSetting): unknown {
  switch (s.type) {
    case "number":
      return s.defaultValue ?? s.min ?? 0;
    case "angle":
      return s.defaultValue ?? 0;
    case "switch":
      return s.defaultValue ?? false;
    case "choice":
    case "select":
      return s.defaultValue ?? s.options[0]?.value ?? "";
    case "text":
      return s.defaultValue ?? "";
    case "color":
      return s.defaultValue ?? "#000000";
    case "vector":
      return s.defaultValue ?? [0, 0];
    case "xy":
      return s.defaultValue ?? { x: ((s.minX ?? 0) + (s.maxX ?? 1)) / 2, y: ((s.minY ?? 0) + (s.maxY ?? 1)) / 2 };
    default:
      return undefined;
  }
}

/** Every starting value, folders included, in one flat object. */
export function defaultValues(settings: ControlSettings, into: Values = {}): Values {
  for (const [key, s] of Object.entries(settings)) {
    if (s.type === "folder") defaultValues(s.settings, into);
    else {
      const v = startOf(s);
      if (v !== undefined) into[key] = v;
    }
  }
  return into;
}

const sameValue = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Info = () => (
  <svg {...svg}>
    <circle cx="8" cy="8" r="6" />
    <path d="M8 7.25v3.5M8 5.2v.05" />
  </svg>
);
const Chevron = ({ open }: { open: boolean }) => (
  <svg {...svg} className={cn("transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", open ? "rotate-0" : "-rotate-90")}>
    <path d="M4.5 6.5L8 10l3.5-3.5" />
  </svg>
);

type FieldSetting = Exclude<ControlSetting, { type: "folder" | "separator" }>;

interface RowProps {
  name: string;
  setting: FieldSetting;
  value: unknown;
  size: "sm" | "md";
  change: (key: string, value: unknown) => void;
  commit: (key: string, value: unknown) => void;
}

/** The name column of a row: the label and, with a hint, an info button. */
function RowLabel({ id, label, hint, size }: { id?: string; label: string; hint?: string; size: "sm" | "md" }) {
  return (
    <span className="flex min-w-0 items-center gap-1">
      <span id={id} className={cn("min-w-0 truncate font-medium text-foreground", size === "sm" ? "text-[12px]" : "text-[12.5px]")}>
        {label}
      </span>
      {hint ? (
        <Tooltip content={hint}>
          <button
            type="button"
            aria-label={`About ${label}`}
            className={cn("grid size-5 flex-none place-items-center rounded-[5px] text-muted-foreground hover:text-foreground [&_svg]:size-3.5", focusRing)}
          >
            <Info />
          </button>
        </Tooltip>
      ) : null}
    </span>
  );
}

/** One entry's row. Memoised on its value, so a drag on one field redraws only that row. */
const ControlRow = memo(function ControlRow({ name, setting, value, size, change, commit }: RowProps) {
  const labelId = useId();
  // A text field typed in and not yet committed: Enter then leaving the field commits once, tabbing past commits nothing.
  const typed = useRef(false);
  const label = labelOf(name, setting.label);
  const set = (v: unknown) => change(name, v);
  const done = (v: unknown) => commit(name, v);
  const pick = (v: unknown) => {
    change(name, v);
    commit(name, v);
  };
  const fieldH = size === "sm" ? "min-h-8" : "min-h-9";
  // Label left, control right; below 320px of panel the two stack.
  const inline = (control: ReactNode) => (
    <div className={cn("flex min-w-0 flex-col gap-1.5 @[320px]:grid @[320px]:grid-cols-[minmax(0,34%)_minmax(0,1fr)] @[320px]:items-center @[320px]:gap-3", fieldH)}>
      <RowLabel id={labelId} label={label} hint={setting.hint} size={size} />
      <div className="flex min-w-0 items-center gap-2 @[320px]:justify-end">{control}</div>
    </div>
  );

  switch (setting.type) {
    case "number": {
      const n = value as number;
      const ranged = setting.min !== undefined && setting.max !== undefined;
      return inline(
        <>
          {ranged ? (
            <Slider
              aria-label={label}
              size="sm"
              min={setting.min}
              max={setting.max}
              step={setting.step}
              value={n}
              disabled={setting.disabled}
              formatValue={setting.format}
              onValueChange={set}
              onValueCommit={done}
              className="min-w-0 flex-1"
            />
          ) : null}
          <ScrubInput
            label={<span aria-hidden="true">#</span>}
            aria-label={ranged ? `${label} value` : label}
            size="sm"
            value={n}
            min={setting.min}
            max={setting.max}
            step={setting.step}
            unit={setting.unit}
            track={false}
            disabled={setting.disabled}
            resetValue={startOf(setting) as number}
            onValueChange={set}
            onValueCommit={done}
            className={ranged ? "w-[5.5rem] flex-none" : "w-full"}
          />
        </>,
      );
    }
    case "switch":
      return inline(<Switch aria-label={label} checked={value as boolean} disabled={setting.disabled} onCheckedChange={pick} />);
    case "choice":
      return inline(
        <SegmentedControl aria-label={label} size="sm" value={value as string} disabled={setting.disabled} onValueChange={pick} options={setting.options.map((o) => ({ value: o.value, label: o.label }))} />,
      );
    case "select":
      return inline(
        <Select aria-label={label} size="sm" value={value as string} disabled={setting.disabled} onChange={(e) => pick(e.target.value)} options={setting.options.map((o) => ({ value: o.value, label: o.label }))} className="w-full" />,
      );
    case "text":
      return inline(
        <Input
          aria-label={label}
          size="sm"
          value={value as string}
          placeholder={setting.placeholder}
          disabled={setting.disabled}
          onChange={(e) => {
            typed.current = true;
            set(e.target.value);
          }}
          onBlur={(e) => {
            if (!typed.current) return;
            typed.current = false;
            done(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || !typed.current) return;
            typed.current = false;
            done(e.currentTarget.value);
          }}
          className="w-full"
        />,
      );
    case "color":
      return inline(<ColorPicker aria-label={label} size="sm" value={value as string} alpha={setting.alpha} disabled={setting.disabled} onValueChange={pick} />);
    case "vector":
      return (
        <VectorField
          label={label}
          layout="stack"
          size="sm"
          value={value as number[]}
          min={setting.min}
          max={setting.max}
          step={setting.step}
          axes={setting.axes}
          unit={setting.unit}
          linkable={setting.linkable}
          disabled={setting.disabled}
          onValueChange={set}
          onValueCommit={done}
        />
      );
    case "xy":
      return (
        <XYPad
          label={label}
          size="sm"
          value={value as XYPoint}
          minX={setting.minX}
          maxX={setting.maxX}
          minY={setting.minY}
          maxY={setting.maxY}
          stepX={setting.stepX}
          stepY={setting.stepY}
          axisLabels={setting.axisLabels}
          disabled={setting.disabled}
          onValueChange={set}
          onValueCommit={done}
        />
      );
    case "angle":
      return (
        <AngleField
          label={label}
          size="sm"
          value={value as number}
          step={setting.step}
          convention={setting.convention}
          disabled={setting.disabled}
          onValueChange={set}
          onValueCommit={done}
          className={fieldH}
        />
      );
    case "monitor":
      return <MonitorField label={label} size="sm" read={setting.read} min={setting.min} max={setting.max} format={setting.format} interval={setting.interval} />;
    case "action":
      return inline(
        <div className="flex min-w-0 flex-wrap justify-end gap-1.5">
          {setting.actions.map((a) => (
            <Button key={a.value} variant="secondary" size="xs" disabled={setting.disabled} onClick={() => setting.onAction(a.value)}>
              {a.label}
            </Button>
          ))}
        </div>,
      );
  }
});

/**
 * A tweak panel drawn from a settings object. Each key becomes a row whose field fits its type; `folder` entries nest and
 * fold, `separator` draws a rule. Values are one flat object by key, typed from the settings; every change and commit
 * reports the key, its new value and all values. Reset puts every value back to its default; Copy writes them as JSON.
 */
export function ControlPanel<const S extends ControlSettings>({
  settings,
  values: held,
  onValueChange,
  onValueCommit,
  title,
  resettable = true,
  copyable = true,
  collapsible = false,
  defaultCollapsed = false,
  size = "md",
  "aria-label": ariaLabel,
  className,
}: ControlPanelProps<S>) {
  const defaults = useMemo(() => defaultValues(settings), [settings]);
  const [own, setOwn] = useState<Values>(defaults);
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(copiedTimer.current), []);
  // The same message twice in a row still changes the status text, so it is read again.
  const announce = (text: string) => setNote((n) => (n === text ? `${text}\u00a0` : text));
  const shown: Values = useMemo(() => ({ ...defaults, ...own, ...(held as Values | undefined) }), [defaults, own, held]);
  const latest = useRef({ shown, onValueChange, onValueCommit });
  useLayoutEffect(() => {
    latest.current = { shown, onValueChange, onValueCommit };
  });
  const titleId = useId();
  const bodyId = useId();
  const resetRef = useRef<HTMLButtonElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  const change = useCallback((key: string, value: unknown) => {
    const next = { ...latest.current.shown, [key]: value };
    latest.current.shown = next;
    setOwn((o) => ({ ...o, [key]: value }));
    (latest.current.onValueChange as ((k: string, v: unknown, all: Values) => void) | undefined)?.(key, value, next);
  }, []);
  const commit = useCallback((key: string, value: unknown) => {
    const next = { ...latest.current.shown, [key]: value };
    (latest.current.onValueCommit as ((k: string, v: unknown, all: Values) => void) | undefined)?.(key, value, next);
  }, []);

  const changedKeys = Object.keys(defaults).filter((k) => !sameValue(shown[k], defaults[k]));
  const reset = () => {
    // Reset turns itself off: hand focus to Copy (or the panel) rather than lose it to the page.
    if (resetRef.current === document.activeElement) (copyRef.current ?? panelRef.current)?.focus({ preventScroll: true });
    for (const k of changedKeys) {
      change(k, defaults[k]);
      commit(k, defaults[k]);
    }
    announce("Values reset to defaults");
  };
  const copy = async () => {
    let ok = true;
    try {
      await writeClipboard(JSON.stringify(latest.current.shown, null, 2));
    } catch {
      ok = false;
    }
    announce(ok ? "Values copied as JSON" : "Could not copy the values");
    setCopied(ok ? "copied" : "failed");
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied("idle"), 1600);
  };

  const rowsOf = (entries: ControlSettings): ReactNode =>
    Object.entries(entries).map(([key, s]) =>
      s.type === "separator" ? (
        <hr key={key} className="my-0.5 border-border" />
      ) : s.type === "folder" ? (
        <Folder key={key} id={key} setting={s} open={openFolders[key] ?? s.defaultOpen ?? true} onOpenChange={(o) => setOpenFolders((f) => ({ ...f, [key]: o }))} size={size}>
          {rowsOf(s.settings)}
        </Folder>
      ) : (
        <ControlRow key={key} name={key} setting={s} value={shown[key]} size={size} change={change} commit={commit} />
      ),
    );

  const header = title || resettable || copyable || collapsible;
  const body = <div className="flex flex-col gap-2.5 p-3">{rowsOf(settings)}</div>;

  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : (ariaLabel ?? "Controls")}
      className={cn("@container min-w-0 overflow-hidden rounded-[12px] border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)] outline-none", className)}
    >
      <MotionStyle />
      {header ? (
        <div className={cn("flex min-w-0 items-center gap-1 py-1.5 pr-1.5 pl-3", !collapsed && "border-b border-border")}>
          {collapsible ? (
            <button
              type="button"
              aria-expanded={!collapsed}
              aria-controls={bodyId}
              onClick={() => setCollapsed((c) => !c)}
              className={cn("-ml-1.5 flex min-h-7 min-w-0 flex-1 items-center gap-1.5 rounded-[7px] px-1.5 text-left [&_svg]:size-3.5 [&_svg]:flex-none [&_svg]:text-muted-foreground", focusRing)}
            >
              <Chevron open={!collapsed} />
              <span id={titleId} className="min-w-0 truncate text-[13px] font-semibold">
                {title ?? "Controls"}
              </span>
            </button>
          ) : (
            <span id={titleId} className="min-h-7 min-w-0 flex-1 truncate text-[13px] leading-7 font-semibold">
              {title}
            </span>
          )}
          {resettable ? (
            <Button ref={resetRef} variant="ghost" size="xs" disabled={changedKeys.length === 0} onClick={reset} aria-label={changedKeys.length ? `Reset ${changedKeys.length} changed` : "Reset, nothing changed"}>
              Reset
            </Button>
          ) : null}
          {copyable ? (
            <Button ref={copyRef} variant="ghost" size="xs" onClick={copy}>
              {/* The widest label holds the width, so the result does not shift Reset. */}
              <span className="grid justify-items-center">
                <span className="invisible col-start-1 row-start-1">Copied</span>
                <span className={cn("col-start-1 row-start-1", copied === "failed" && "text-destructive")}>
                  {copied === "copied" ? "Copied" : copied === "failed" ? "Failed" : "Copy"}
                </span>
              </span>
            </Button>
          ) : null}
        </div>
      ) : null}
      <span role="status" aria-live="polite" className="sr-only">
        {note}
      </span>
      {collapsible ? (
        <div id={bodyId}>
          <Fold open={!collapsed}>{body}</Fold>
        </div>
      ) : (
        body
      )}
    </section>
  );
}

function Folder({
  id,
  setting,
  open,
  onOpenChange,
  size,
  children,
}: {
  id: string;
  setting: Extract<ControlSetting, { type: "folder" }>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  size: "sm" | "md";
  children: ReactNode;
}) {
  const contentId = useId();
  const label = labelOf(id, setting.label);
  return (
    <div className="-mx-1 rounded-[9px] border border-border/70 bg-[color-mix(in_srgb,var(--muted)_30%,transparent)]">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => onOpenChange(!open)}
        className={cn(
          "flex w-full items-center gap-1.5 rounded-[8px] px-2 text-left font-semibold text-foreground [&_svg]:size-3.5 [&_svg]:flex-none [&_svg]:text-muted-foreground",
          size === "sm" ? "min-h-7 text-[12px] pointer-coarse:min-h-9" : "min-h-8 text-[12.5px] pointer-coarse:min-h-10",
          focusRing,
        )}
      >
        <Chevron open={open} />
        <span className="min-w-0 truncate">{label}</span>
      </button>
      <div id={contentId}>
        <Fold open={open}>
          <div className="flex flex-col gap-2.5 px-2 pt-1 pb-2.5">{children}</div>
        </Fold>
      </div>
    </div>
  );
}

export default ControlPanel;
