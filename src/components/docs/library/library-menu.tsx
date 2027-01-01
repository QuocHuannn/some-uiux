"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "@/components/site/icons";

export interface Option {
  id: string;
  name: string;
  /** Before its name: a colour, or a theme's colours. */
  sample?: ReactNode;
  count?: number;
  /** Nothing would show. */
  none?: boolean;
}

/** One of several, each with its word: a list in a menu, chips in the phone's sheet. One Tab stop; arrows choose. */
export function Options({ label, options, value, onChange, className }: { label: string; options: Option[]; value: string; onChange: (id: string) => void; className?: string }) {
  const at = Math.max(0, options.findIndex((o) => o.id === value));
  const keys = (e: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const open = options.flatMap((o, i) => (o.none && i !== at ? [] : [i]));
    const here = open.indexOf(at);
    const to = e.key === "Home" ? 0 : e.key === "End" ? open.length - 1 : step && (here + step + open.length) % open.length;
    if (to === undefined) return;
    e.preventDefault();
    onChange(options[open[to]].id);
    e.currentTarget.querySelectorAll("button")[open[to]].focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className={className ?? "lib-options"} onKeyDown={keys}>
      {options.map((o, i) => (
        <button key={o.id} type="button" role="radio" aria-checked={i === at} disabled={o.none && i !== at} tabIndex={i === at ? 0 : -1} onClick={() => onChange(o.id)}>
          {o.sample}
          <b>{o.name}</b>
          {o.count !== undefined && <span>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** A colour of the grounds, as a swatch. */
export const Swatch = ({ hue }: { hue: number }) => <i aria-hidden="true" className="lib-swatch" style={{ "--h": hue, ...(hue < 0 ? { "--c": 0 } : {}) } as CSSProperties} />;

/**
 * A button that says what is chosen and opens the choice under it. Escape, a press beside it and choosing with the pointer
 * close it; the arrows choose and leave it open, to look at one after the other.
 */
export function Menu({ label, chosen, sample, onOpen, children }: { label: string; /** The name of the choice, when one is made. */ chosen?: string; sample?: ReactNode; onOpen?: () => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    (box.current?.querySelector<HTMLElement>("[aria-checked=true]") ?? box.current?.querySelector<HTMLElement>("[role=radio]"))?.focus({ preventScroll: true });
    const away = (e: Event) => e.target instanceof Node && !box.current?.contains(e.target) && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
    };
  }, [open]);
  const close = () => {
    setOpen(false);
    box.current?.querySelector("button")?.focus({ preventScroll: true });
  };
  return (
    <div
      ref={box}
      className="lib-menu"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        e.stopPropagation();
        close();
      }}
    >
      <button
        type="button"
        className="lib-chip"
        aria-expanded={open}
        aria-controls={id}
        aria-label={chosen ? `${label}: ${chosen}` : undefined}
        data-on={chosen ? "" : undefined}
        onPointerEnter={onOpen}
        onClick={() => {
          onOpen?.();
          setOpen(!open);
        }}
      >
        {sample}
        {chosen ? <b>{chosen}</b> : label}
        <Icon name="down" />
      </button>
      {/* A click with a pointer has detail; the arrows' focus and Enter on the chosen one have not. */}
      <div id={id} hidden={!open} className="lib-pop" onClick={(e) => (e.target as HTMLElement).closest("[role=radio]") && close()}>
        {open && children}
      </div>
    </div>
  );
}
