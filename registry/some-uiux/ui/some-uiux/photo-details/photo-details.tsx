"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/** @registry name="photo-details" type="ui" title="Photo Details" description="A photo with its file details tucked under it: press Details and a sheet of facts rises over the lower half while the picture slides up, so its middle stays in view and the page below never moves. Copy every line at once, add your own actions." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/image-metadata-preview at dae24ee. */

import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { CopyButton } from "../copy-button/copy-button";

export interface PhotoDetail {
  label: string;
  value: string;
  /** Set the value in the monospace font, for ids, hashes and paths. */
  mono?: boolean;
}

export interface PhotoDetailsProps {
  src: string;
  srcSet?: string;
  sizes?: string;
  alt: string;
  width: number;
  height: number;
  /** The line under the photo, and the heading of the sheet. */
  fileName: string;
  /** A sentence about the photo, over the facts. */
  note?: ReactNode;
  /** The facts, in reading order. */
  details: readonly PhotoDetail[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** A button on the sheet that copies every line as "Label: value". Default true. */
  copyable?: boolean;
  /** Your own buttons before Details, such as Download. */
  actions?: ReactNode;
  /** Classes for the photo's frame, e.g. "aspect-square". */
  photoClassName?: string;
  className?: string;
}

/**
 * PhotoDetails: a disclosure whose panel lives inside the photo's own frame. The sheet is measured, and the picture
 * moves up by half its height: what stays visible above the sheet is the middle of the photo, not its top edge.
 */
export function PhotoDetails({ src, srcSet, sizes, alt, width, height, fileName, note, details, open: openProp, defaultOpen = false, onOpenChange, copyable = true, actions, photoClassName, className }: PhotoDetailsProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const el = sheet.current;
    if (!el) return;
    const read = () => root.current?.style.setProperty("--su-sheet", `${el.offsetHeight}px`);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const set = (next: boolean) => {
    if (openProp === undefined) setOwn(next);
    onOpenChange?.(next);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !open) return;
    e.stopPropagation();
    set(false);
    toggle.current?.focus({ preventScroll: true });
  };

  const move = "transition-[translate,visibility] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none";

  return (
    <figure ref={root} data-open={open || undefined} onKeyDown={onKeyDown} className={cn("group/photo w-full overflow-hidden rounded-xl border border-border bg-card text-card-foreground", className)} style={{ "--su-sheet": "0px" } as CSSProperties}>
      <div className={cn("relative aspect-[4/3] overflow-hidden bg-muted", photoClassName)}>
        <img src={src} srcSet={srcSet} sizes={sizes} alt={alt} width={width} height={height} draggable={false} className={cn("size-full object-cover", move, open && "translate-y-[calc(var(--su-sheet)*-0.5)]")} />
        <div
          ref={sheet}
          id={id}
          role="region"
          aria-label={`Details of ${fileName}`}
          inert={!open || undefined}
          tabIndex={open && !copyable ? 0 : undefined}
          className={cn(
            "absolute inset-x-0 bottom-0 max-h-[calc(100%-4rem)] overflow-y-auto overscroll-contain border-t border-border bg-card px-4 pt-3.5 pb-4 text-[13px] leading-5 outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]",
            move,
            open ? "visible translate-y-0" : "invisible translate-y-full",
          )}
        >
          <div className="flex items-start justify-between gap-4">
            <p className={cn("min-w-0 pt-0.5 [overflow-wrap:anywhere]", note ? "text-foreground" : "font-medium")}>{note ?? fileName}</p>
            {copyable ? <CopyButton iconOnly variant="ghost" size="sm" label="Copy details" className="-me-1.5 -mt-0.5 flex-none" value={[`File: ${fileName}`, ...details.map((d) => `${d.label}: ${d.value}`)].join("\n")} /> : null}
          </div>
          <dl className="mt-3 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-5 gap-y-1.5">
            {details.map((d) => (
              <div key={d.label} className="col-span-2 grid grid-cols-subgrid items-baseline">
                <dt className="text-muted-foreground">{d.label}</dt>
                <dd className={cn("m-0 tabular-nums [overflow-wrap:anywhere]", d.mono && "font-mono text-[12px]")}><bdi>{d.value}</bdi></dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      {/* Drawn over the sheet's lower edge, so the sheet comes out from behind the bar. */}
      <figcaption className="relative flex items-center gap-2 border-t border-border bg-card py-2 ps-4 pe-2">
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium" title={fileName}>
          {fileName}
        </span>
        {actions}
        <Button ref={toggle} variant="ghost" size="sm" aria-expanded={open} aria-controls={id} onClick={() => set(!open)}>
          <span className="inline-flex items-center gap-1.5">
            Details
            <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={cn("transition-[rotate] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", open && "rotate-180")}>
              <path d="m4.5 9.75 3.5-3.5 3.5 3.5" />
            </svg>
          </span>
        </Button>
      </figcaption>
    </figure>
  );
}

export default PhotoDetails;
