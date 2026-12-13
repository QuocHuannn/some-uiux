"use client";
/** @registry name="status-item" type="ui" title="Status Item" description="A status item for the end of a menu bar: a glyph with a state dot and short text that opens a menu of rows or a small panel, for an assistant, agents or sync running in the background." */
// Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#menu-bar-extra.html @3fe7293.

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Menu, type MenuItem, type MenuSection, type MenuSelectEvent } from "../menu";
import { Popover } from "../popover";
import { StatusDot, type StatusDotState } from "../status-dot";

const STATUS_TEXT: Record<StatusDotState, string> = { idle: "Idle", busy: "Working", blocked: "Needs you", failed: "Failed", finished: "Done" };

interface BaseProps {
  /** Name of the item, read first, e.g. "Assistant". */
  label: string;
  /** 16px glyph shown in the bar. */
  icon: ReactNode;
  /** Short text after the glyph: a count, a timer, a percentage. Keep it under ~10 characters. */
  text?: ReactNode;
  /** A dot on the glyph. Busy and Needs you pulse. Part of the button's name, and changes are announced politely. */
  status?: StatusDotState;
  /** Spoken name of the status in place of Idle, Working, Needs you, Failed or Done. */
  statusLabel?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Panel alignment to the item. Default "end" (status items sit at the right of the bar). */
  align?: "start" | "end";
  className?: string;
}

export type StatusItemProps = BaseProps &
  (
    | {
        /** Menu style: rows with shortcuts, checks, switches and submenus (a Menu). */
        items: MenuItem[] | MenuSection[];
        /** An enabled row was picked. */
        onSelect: (item: MenuItem, event: MenuSelectEvent) => void;
        /** Menu style: a line above the rows, such as what is running right now. */
        header?: ReactNode;
        children?: undefined;
        width?: undefined;
        defaultOpen?: undefined;
      }
    | {
        /** Panel style: any content in a small dialog (status, progress, toggles, buttons). */
        children: ReactNode;
        /** Panel width in px (capped to the viewport). Default 320. */
        width?: number;
        /** Panel style: start open, without moving focus (a first look at a dashboard or a docs page). */
        defaultOpen?: boolean;
        items?: undefined;
        onSelect?: undefined;
        header?: undefined;
      }
  );

/**
 * A status item for a menu bar. The trigger is a compact button with a glyph, an optional state dot and short text;
 * it opens either a Menu (pass `items`) or a Popover panel (pass `children`).
 */
export function StatusItem(props: StatusItemProps) {
  const { label, icon, text, status, statusLabel, onOpenChange, align = "end", className } = props;
  const [own, setOwn] = useState(props.defaultOpen ?? false);
  const open = props.open ?? own;
  const setOpen = (v: boolean) => {
    if (props.open === undefined) setOwn(v);
    onOpenChange?.(v);
  };
  // The panel a page starts with open must not take focus; every later open does.
  const [quiet, setQuiet] = useState(props.defaultOpen ?? false);
  if (quiet && !open) setQuiet(false);
  const spoken = status ? (statusLabel ?? STATUS_TEXT[status]) : undefined;

  // Announce a status change (not the first render): the dot alone is easy to miss.
  const [announce, setAnnounce] = useState("");
  const [seen, setSeen] = useState(spoken);
  if (seen !== spoken) {
    setSeen(spoken);
    setAnnounce(spoken ? `${label}: ${spoken}` : "");
  }

  const trigger = (
    <button
      type="button"
      className={cn(
        "relative flex h-7 flex-none cursor-default items-center gap-1.5 rounded-[7px] px-1.5 text-[12.5px] leading-none whitespace-nowrap text-foreground select-none tabular-nums",
        "outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
        "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.06] aria-expanded:bg-foreground/[0.1] motion-reduce:transition-none dark:aria-expanded:bg-foreground/[0.14]",
        className,
      )}
    >
      <span className="sr-only">
        {label}
        {spoken ? `, ${spoken}` : ""}
        {text !== undefined ? ", " : ""}
      </span>
      <span aria-hidden className="relative flex size-4 flex-none items-center justify-center [&_svg]:size-4">
        {icon}
        {status && (
          <span className="absolute -right-0.5 -bottom-0.5 flex rounded-full ring-2 ring-background">
            <StatusDot state={status} label={false} className="size-1.5" />
          </span>
        )}
      </span>
      {text !== undefined && <span className="pr-0.5">{text}</span>}
    </button>
  );

  return (
    <>
      {props.items ? (
        <Menu trigger={trigger} items={props.items} onSelect={props.onSelect} header={props.header} aria-label={label} align={align} side="bottom" open={open} onOpenChange={setOpen} />
      ) : (
        <Popover
          trigger={trigger}
          aria-label={label}
          side="bottom"
          align={align}
          open={open}
          onOpenChange={setOpen}
          focusOnOpen={!quiet}
          className="p-0"
        >
          <div style={{ width: `min(${props.width ?? 320}px, calc(100vw - 16px))` }}>{props.children}</div>
        </Popover>
      )}
      <span className="sr-only" aria-live="polite">
        {announce}
      </span>
    </>
  );
}

export default StatusItem;
