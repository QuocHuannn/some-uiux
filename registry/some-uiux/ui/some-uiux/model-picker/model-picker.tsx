"use client";
/** @registry name="model-picker" type="ui" title="Model picker" description="Pick a model with provider logos, context size, price, speed and capability tags; search, groups and full keyboard, as a popover or dialog." */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Popover } from "@/components/ui/some-uiux/popover";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { formatContext, formatPrice, groupModels, SPEED_BARS, SPEED_LABEL, spokenModel, type ModelOption } from "./model-picker-utils";

export type { ModelOption, ModelSpeed } from "./model-picker-utils";

export interface ModelListProps {
  models: ModelOption[];
  value?: string;
  onValueChange?: (id: string, model: ModelOption) => void;
  /** Capability chips above the list. Default: on when the models have tags. */
  filters?: boolean;
  /** Logos for models modelIcon does not know, by model id. */
  icons?: Record<string, ReactNode>;
  placeholder?: string;
  emptyText?: ReactNode;
  className?: string;
}

export interface ModelPickerProps extends Omit<ModelListProps, "className"> {
  presentation?: "popover" | "dialog";
  /** Trigger text while nothing is picked. Default "Choose a model". */
  label?: string;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}

function Logo({ model, icons, className }: { model: ModelOption; icons?: Record<string, ReactNode>; className: string }) {
  const icon = icons?.[model.id] ?? modelIcon(model.name) ?? modelIcon(model.provider);
  return (
    <span aria-hidden="true" className={cn("grid flex-none place-items-center", className)}>
      {icon ?? <span className="grid size-full place-items-center text-[11px] font-semibold">{model.name.slice(0, 1)}</span>}
    </span>
  );
}

function Check() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 flex-none text-foreground">
      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const HEIGHTS = [5, 8, 11];

/** The searchable, grouped list of models, without the trigger: for a settings page or your own dialog. */
export function ModelList({ models, value, onValueChange, filters, icons, placeholder = "Search models", emptyText = "No models match.", className }: ModelListProps) {
  const uid = useId();
  const tags = useMemo(() => [...new Set(models.flatMap((m) => m.tags ?? []))], [models]);
  const showChips = (filters ?? tags.length > 0) && tags.length > 0;
  const [query, setQuery] = useState("");
  const [chips, setChips] = useState<string[]>([]);
  const groups = useMemo(() => groupModels(models, query, chips), [models, query, chips]);
  const flat = useMemo(() => groups.flatMap((g) => g.models), [groups]);
  const enabled = useMemo(() => flat.filter((m) => !m.disabled), [flat]);
  const [activeId, setActiveId] = useState<string | undefined>(value);
  const active = enabled.find((m) => m.id === activeId) ?? enabled.find((m) => m.id === value) ?? enabled[0];
  const listRef = useRef<HTMLDivElement>(null);
  const optId = (m: ModelOption) => `${uid}-${m.id}`;

  useEffect(() => {
    if (!active) return;
    document.getElementById(optId(active))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id]);

  const pick = (m: ModelOption) => {
    if (m.disabled) return;
    onValueChange?.(m.id, m);
  };
  const step = (by: number) => {
    if (!enabled.length) return;
    const at = active ? enabled.indexOf(active) : -1;
    setActiveId(enabled[Math.min(enabled.length - 1, Math.max(0, at + by))].id);
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") step(1);
    else if (e.key === "ArrowUp") step(-1);
    else if (e.key === "PageDown") step(6);
    else if (e.key === "PageUp") step(-6);
    else if (e.ctrlKey && e.key === "Home") setActiveId(enabled[0]?.id);
    else if (e.ctrlKey && e.key === "End") setActiveId(enabled[enabled.length - 1]?.id);
    else if (e.key === "Enter") {
      if (active) pick(active);
    } else return;
    e.preventDefault();
  };
  const toggle = (tag: string) => setChips((c) => (c.includes(tag) ? c.filter((x) => x !== tag) : [...c, tag]));
  const priced = models.some((m) => m.price);

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className="relative">
        <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground">
          <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <input
          role="combobox"
          aria-expanded="true"
          aria-controls={uid}
          aria-autocomplete="list"
          aria-activedescendant={active ? optId(active) : undefined}
          aria-label={placeholder}
          data-autofocus=""
          placeholder={placeholder}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKey}
          className="h-9 w-full rounded-[10px] border bg-transparent pr-3 pl-8 text-[13.5px] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
        />
      </div>
      {showChips && (
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Filter by capability">
          {tags.map((tag) => {
            const on = chips.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(tag)}
                className={cn("h-6 rounded-full border px-2.5 text-[12px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", on ? "border-transparent bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}
              >
                {tag}
              </button>
            );
          })}
        </div>
      )}
      <div className="sr-only" aria-live="polite">
        {flat.length ? `${flat.length} ${flat.length === 1 ? "model" : "models"}` : "No models match."}
      </div>
      <div ref={listRef} id={uid} role="listbox" aria-label="Models" className="relative -mx-1 mt-2 min-h-0 flex-1 overflow-y-auto px-1 pb-1">
        {flat.length === 0 && <div className="grid h-full min-h-24 place-items-center text-[13px] text-muted-foreground">{emptyText}</div>}
        {groups.map((g) => (
          <div key={g.provider} role="group" aria-labelledby={`${uid}-g-${g.provider}`} className="mt-1 first:mt-0">
            <div id={`${uid}-g-${g.provider}`} className="sticky top-0 z-10 bg-popover px-2 pt-2 pb-1 text-[11.5px] font-medium tracking-wide text-muted-foreground">
              {g.provider}
            </div>
            {g.models.map((m) => {
              const isActive = active?.id === m.id;
              const description = m.disabled ? (m.disabledReason ?? m.description) : m.description;
              return (
                <div
                  key={m.id}
                  id={optId(m)}
                  role="option"
                  aria-selected={isActive}
                  aria-disabled={m.disabled || undefined}
                  onPointerMove={() => !m.disabled && !isActive && setActiveId(m.id)}
                  onClick={() => pick(m)}
                  className={cn("group/opt flex items-start gap-3 rounded-[10px] px-2 py-2", m.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer", isActive && "bg-muted")}
                >
                  <Logo model={m} icons={icons} className="mt-0.5 size-7 rounded-[8px] border border-border bg-card p-1.5" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[13.5px] font-medium">{m.name}</span>
                      {m.badge && <span className="flex-none rounded-full border border-border px-1.5 text-[11px] leading-4 text-muted-foreground">{m.badge}</span>}
                      {value === m.id && <Check />}
                    </span>
                    {description && <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">{description}</span>}
                    {m.tags && m.tags.length > 0 && (
                      <span className="mt-1 flex flex-wrap gap-1">
                        {m.tags.map((tag) => (
                          <span key={tag} className={cn("rounded-[5px] px-1.5 text-[11px] leading-[18px]", chips.includes(tag) ? "bg-foreground/12 text-foreground" : "bg-muted text-muted-foreground")}>
                            {tag}
                          </span>
                        ))}
                      </span>
                    )}
                  </span>
                  <span className="flex flex-none flex-col items-end gap-1 pt-0.5 text-[12px] text-muted-foreground tabular-nums">
                    {m.context !== undefined && (
                      <span>
                        <span className="text-foreground">{formatContext(m.context)}</span> context
                      </span>
                    )}
                    {m.price && <span title={`${formatPrice(m.price.input)} in \u00B7 ${formatPrice(m.price.output)} out per 1M tokens`}>{`${formatPrice(m.price.input)} / ${formatPrice(m.price.output)}`}</span>}
                    {m.speed && (
                      <span className="flex items-center gap-1.5">
                        {SPEED_LABEL[m.speed]}{" "}
                        <span className="inline-flex items-end gap-[2px]" aria-hidden="true">
                          {HEIGHTS.map((h, i) => (
                            <span key={h} className={cn("w-[3px] rounded-[3px]", i < SPEED_BARS[m.speed!] ? "bg-foreground/70" : "bg-foreground/15")} style={{ height: h }} />
                          ))}
                        </span>
                      </span>
                    )}
                  </span>
                  <span className="sr-only">{spokenModel(m)}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {priced && <div className="mt-1 border-t pt-2 text-[11.5px] text-muted-foreground">Prices per 1M tokens, input / output.</div>}
    </div>
  );
}

/** A trigger with the current model (logo, name, context) that opens a searchable list in a popover or a dialog. */
export function ModelPicker({ presentation = "popover", label = "Choose a model", size = "md", disabled, className, onValueChange, ...list }: ModelPickerProps) {
  const [open, setOpen] = useState(false);
  const current = list.models.find((m) => m.id === list.value);
  const handle = (id: string, m: ModelOption) => {
    onValueChange?.(id, m);
    setOpen(false);
  };
  const trigger = (
    <button
      type="button"
      disabled={disabled}
      aria-label={current ? `Model: ${current.name}${current.context !== undefined ? `, ${formatContext(current.context)} context` : ""}` : label}
      aria-expanded={open}
      aria-haspopup="dialog"
      onClick={presentation === "dialog" ? () => setOpen(true) : undefined}
      className={cn(buttonClass("secondary", size), "max-w-full justify-start pl-2", size === "sm" ? "w-60" : "w-72", className)}
    >
      {current ? (
        <>
          <Logo model={current} icons={list.icons} className={size === "sm" ? "size-4" : "size-[18px]"} />
          <span className="truncate">{current.name}</span>
          {/* A space (not laid out in the flex row) keeps the name and context size two words when read as text. */}
          {current.context !== undefined && " "}
          {current.context !== undefined && <span className="flex-none text-muted-foreground tabular-nums">{formatContext(current.context)}</span>}
        </>
      ) : (
        <span className="truncate text-muted-foreground">{label}</span>
      )}
      <svg aria-hidden="true" viewBox="0 0 16 16" className="ml-auto size-3.5 flex-none text-muted-foreground">
        <path d="M4.5 6.5L8 10l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );

  if (presentation === "dialog") {
    return (
      <>
        {trigger}
        <Dialog open={open} onOpenChange={setOpen} title={label} sheet bodyClassName="px-4 pb-4 pt-1">
          {open && <ModelList {...list} onValueChange={handle} className="h-[min(520px,70vh)]" />}
        </Dialog>
      </>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen} trigger={trigger} aria-label={label} className="w-[min(460px,calc(100vw-24px))] p-2.5">
      <ModelList {...list} onValueChange={handle} className="max-h-[min(460px,60vh)]" />
    </Popover>
  );
}

export default ModelPicker;
