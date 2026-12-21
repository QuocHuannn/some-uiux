"use client";
/** @registry name="mail-pocket" type="ui" title="Mail Pocket" description="An envelope with a card tucked inside: press it and the card slides up out of the pocket with a slight tilt, press again and it slips back. The envelope colour is a theme token, the card holds any picture or text, and the state is a real disclosure button." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/mail-pocket/index.tsx @dae24ee. */

import { useId, useState, type ButtonHTMLAttributes, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface MailPocketProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "color" | "aria-expanded"> {
  /** The card face: a picture, an illustration, a short note. Keep it free of links and buttons: it sits inside the button. */
  children: ReactNode;
  /** Accessible name of the envelope, such as "Postcard from Ines". */
  label: string;
  /** Card out (controlled). */
  open?: boolean;
  /** Card out on first render (uncontrolled). */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Envelope colour, any CSS colour. A theme token keeps it on theme. */
  color?: string;
}

export function MailPocket({
  children,
  label,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  color = "var(--chart-1)",
  className,
  style,
  onClick,
  type = "button",
  "aria-describedby": describedBy,
  ...rest
}: MailPocketProps) {
  const [local, setLocal] = useState(defaultOpen);
  const open = openProp ?? local;
  const cardId = useId();

  const toggle = (e: MouseEvent<HTMLButtonElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    setLocal(!open);
    onOpenChange?.(!open);
  };

  return (
    <button
      {...rest}
      type={type}
      aria-label={label}
      aria-expanded={open}
      aria-describedby={[open ? cardId : "", describedBy ?? ""].join(" ").trim() || undefined}
      data-state={open ? "open" : "closed"}
      onClick={toggle}
      style={{ "--su-mp": color, ...style } as CSSProperties}
      className={cn(
        "group/mp relative isolate block size-64 shrink-0 cursor-pointer touch-manipulation select-none rounded-2xl text-start disabled:cursor-not-allowed disabled:opacity-50",
        focusRing,
        className,
      )}
    >
      {/* Back of the pocket. */}
      <span aria-hidden="true" className="absolute inset-x-0 bottom-2 h-40 rounded-xl bg-(--su-mp) shadow-lg" />
      {/* The card rides up on the kit glide; a hover peek hints that it comes out. */}
      <span
        id={cardId}
        className={cn(
          "absolute inset-x-4 bottom-6 block h-40 rounded-lg bg-card p-2 text-foreground shadow-md",
          "transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
          open ? "-translate-y-[68px] -rotate-[5deg]" : "group-enabled/mp:group-hover/mp:-translate-y-2",
        )}
      >
        <span className="block size-full overflow-hidden rounded-sm">{children}</span>
      </span>
      {/* Front: a sheet with a V cut at the top, lit from the left. */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-2 h-40 rounded-xl [clip-path:polygon(0_0,50%_53%,100%_0,100%_100%,0_100%)]"
        style={{ background: "linear-gradient(135deg, var(--su-mp), color-mix(in oklab, var(--su-mp), white 16%) 45%, var(--su-mp))" }}
      />
      {/* Bottom flap catching the light. */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-2 h-28 rounded-b-xl [clip-path:polygon(0_100%,50%_27%,100%_100%)]"
        style={{ background: "linear-gradient(to bottom, color-mix(in oklab, var(--su-mp), white 30%), var(--su-mp) 70%)" }}
      />
    </button>
  );
}
