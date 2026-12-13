"use client";

import { useMemo, useState } from "react";
import { Popover } from "@/components/ui/some-uiux/popover";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { cn } from "@/lib/some-uiux/utils";
import { filterModels, groupModels, type ModelCapability, type ModelOption } from "./screen-chat-utils";

const CAPS: ModelCapability[] = ["Tools", "Vision", "Reasoning"];

const Chevron = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
    <path d="M4 6.5l4 4 4-4" />
  </svg>
);
const Search = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="size-3.5">
    <circle cx="7" cy="7" r="4.2" />
    <path d="M10.2 10.2L13 13" />
  </svg>
);
const Tick = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const logo = (m: ModelOption) => m.icon ?? modelIcon(m.name);

function Level({ level = 2 }: { level?: number }) {
  return (
    <span aria-hidden className="flex h-2.5 items-end gap-[2px]">
      {[1, 2, 3].map((i) => (
        <span key={i} className={cn("w-[2.5px] rounded-[1px] bg-current", i > level && "opacity-25")} style={{ height: 3 + i * 2 }} />
      ))}
    </span>
  );
}

export interface ChatModelPickerProps {
  models: ModelOption[];
  model: string;
  onModelChange: (id: string) => void;
  className?: string;
}

/** The header chip and its searchable, capability-filtered list. */
export function ChatModelPicker({ models, model, onModelChange, className }: ChatModelPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [caps, setCaps] = useState<ModelCapability[]>([]);
  const current = models.find((m) => m.id === model) ?? models[0];
  const groups = useMemo(() => groupModels(filterModels(models, query, caps)), [models, query, caps]);
  if (!current) return null;

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) {
          setQuery("");
          setCaps([]);
        }
      }}
      align="end"
      aria-label="Models"
      className="w-[min(460px,calc(100vw-24px))] p-0"
      trigger={
        <button
          type="button"
          aria-label={`Model: ${current.name}${current.context ? `, ${current.context} context` : ""}`}
          className={cn(
            "inline-flex h-8 items-center gap-2 rounded-[9px] bg-card px-2.5 text-[13px] text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)] outline-none transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/50 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            className,
          )}
        >
          <span aria-hidden className="grid size-4 place-items-center [&>span]:size-full">
            {logo(current)}
          </span>
          <span className="font-medium">{current.name}</span>
          {/* A space (not laid out in the flex row) keeps the name and context two words when read as text. */}
          {current.context && " "}
          {current.context && <span className="text-muted-foreground">{current.context}</span>}
          <span className="text-muted-foreground">
            <Chevron />
          </span>
        </button>
      }
    >
      <div className="flex flex-col gap-2.5 p-2">
        <label className="flex h-9 items-center gap-2 rounded-[10px] border bg-background px-2.5 text-muted-foreground focus-within:border-foreground/40">
          <Search />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search models"
            aria-label="Search models"
            className="min-w-0 flex-1 bg-transparent text-[13.5px] text-foreground outline-none placeholder:text-muted-foreground"
          />
        </label>
        <div className="flex gap-1.5">
          {CAPS.map((c) => {
            const on = caps.includes(c);
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                onClick={() => setCaps((l) => (on ? l.filter((x) => x !== c) : [...l, c]))}
                className={cn("h-6 rounded-full border px-2.5 text-[12px] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring", on && "border-foreground/40 bg-muted text-foreground")}
              >
                {c}
              </button>
            );
          })}
        </div>
        <div role="listbox" aria-label="Models" className="max-h-[420px] overflow-y-auto">
          {groups.map((g) => (
            <div key={g.provider} role="group" aria-label={g.provider || undefined} className="pb-1">
              {g.provider && <div className="px-2 pt-2 pb-1.5 text-[12px] text-muted-foreground">{g.provider}</div>}
              {g.models.map((m) => {
                const selected = m.id === current.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onModelChange(m.id);
                      setOpen(false);
                    }}
                    className={cn("grid w-full grid-cols-[28px_minmax(0,1fr)_auto] gap-x-3 rounded-[10px] px-2 py-2 text-left outline-none hover:bg-muted/60 focus-visible:bg-muted/60", selected && "bg-muted/60")}
                  >
                    <span aria-hidden className="mt-0.5 grid size-7 place-items-center rounded-[8px] border bg-card p-1.5 [&>span]:size-full">
                      {logo(m)}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 text-[14px] font-medium text-foreground">
                        {m.name}
                        {m.default && <span className="rounded-md border px-1.5 text-[11px] leading-[18px] font-normal text-muted-foreground">Default</span>}
                        {selected && <Tick />}
                      </span>
                      {m.detail && <span className="mt-0.5 block text-[12.5px] text-muted-foreground">{m.detail}</span>}
                      {m.capabilities && m.capabilities.length > 0 && (
                        <span className="mt-1.5 flex gap-1.5">
                          {m.capabilities.map((c) => (
                            <span key={c} className="rounded-md bg-muted px-1.5 text-[11px] leading-[18px] text-muted-foreground">
                              {c}
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                    <span className="flex flex-col items-end gap-0.5 text-[12.5px] text-muted-foreground">
                      {m.context && <span className="text-foreground/80">{m.context} context</span>}
                      {m.speed && (
                        <span className="flex items-center gap-1.5">
                          {m.speed}
                          <Level level={m.level} />
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
          {groups.length === 0 && <div className="px-2 py-6 text-center text-[13px] text-muted-foreground">No model matches.</div>}
        </div>
      </div>
    </Popover>
  );
}
