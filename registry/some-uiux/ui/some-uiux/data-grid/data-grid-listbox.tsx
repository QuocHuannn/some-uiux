"use client";
/** @registry part-of="data-grid" */
// Original some-uiux design: the option list of select and multi-select cell editors (stand-in for the command list
// the upstream sadmann7/tablecn grid uses, MIT, © 2024 Sadman Sakib, @95bb8b1).

import { CheckIcon } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";

export interface CellOption {
  value: string;
  label: string;
}

/** Keyboard model of a list with a virtual cursor (aria-activedescendant): arrows wrap, Home / End, Enter or Space picks. */
export function useOptionCursor(count: number, initial: number) {
  const [active, setActive] = useState(() => (initial >= 0 ? initial : 0));
  const index = count === 0 ? -1 : Math.min(Math.max(active, 0), count - 1);
  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>, pick: (index: number) => void, { space = true } = {}) => {
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || count === 0) return false;
    let next = index;
    if (event.key === "ArrowDown") next = (index + 1) % count;
    else if (event.key === "ArrowUp") next = (index - 1 + count) % count;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = count - 1;
    else if (event.key === "Enter" || (space && event.key === " ")) {
      event.preventDefault();
      event.stopPropagation();
      if (index >= 0) pick(index);
      return true;
    } else return false;
    event.preventDefault();
    event.stopPropagation();
    setActive(next);
    return true;
  };
  return { active: index, setActive, onKeyDown };
}

export interface CellOptionListProps {
  id: string;
  label: string;
  options: CellOption[];
  active: number;
  onActiveChange: (index: number) => void;
  isSelected: (value: string) => boolean;
  onPick: (value: string) => void;
  multiple?: boolean;
  /** The list takes focus itself (select); otherwise an input drives it (multi-select). */
  focusable?: boolean;
  onKeyDown?: (event: ReactKeyboardEvent<HTMLDivElement>) => void;
  emptyText?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

export const optionId = (listId: string, index: number) => `${listId}-opt-${index}`;

export function CellOptionList({ id, label, options, active, onActiveChange, isSelected, onPick, multiple, focusable, onKeyDown, emptyText = "No options found", className, ref }: CellOptionListProps) {
  const listRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (active < 0) return;
    document.getElementById(optionId(id, active))?.scrollIntoView({ block: "nearest" });
  }, [active, id]);

  if (options.length === 0) {
    return (
      <div role="status" className="px-3 py-5 text-center text-[12.5px] text-muted-foreground">
        {emptyText}
      </div>
    );
  }

  return (
    <div
      ref={(node) => {
        listRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      id={id}
      role="listbox"
      aria-label={label}
      aria-multiselectable={multiple || undefined}
      aria-activedescendant={focusable && active >= 0 ? optionId(id, active) : undefined}
      tabIndex={focusable ? -1 : undefined}
      onKeyDown={onKeyDown}
      className={cn("max-h-72 scroll-py-1 overflow-y-auto overscroll-contain p-1 outline-none", className)}
    >
      {options.map((option, index) => {
        const selected = isSelected(option.value);
        return (
          <div
            key={option.value}
            id={optionId(id, index)}
            role="option"
            aria-selected={selected}
            data-active={index === active ? "" : undefined}
            onPointerMove={() => index !== active && onActiveChange(index)}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => onPick(option.value)}
            className="flex h-8 cursor-pointer items-center gap-2 rounded-[8px] px-2 text-[13px] data-active:bg-muted pointer-coarse:h-10"
          >
            <span className="min-w-0 flex-1 truncate" dir="auto">
              {option.label}
            </span>
            <CheckIcon aria-hidden="true" className={cn("size-3.5 flex-none text-foreground", !selected && "invisible", multiple && "text-[color:var(--su-accent,var(--primary))]")} />
          </div>
        );
      })}
    </div>
  );
}
