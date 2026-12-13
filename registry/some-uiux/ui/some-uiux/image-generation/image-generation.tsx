"use client";
/** @registry name="image-generation" type="ui" title="Image Generation" description="Images an agent is generating in its reply: a quiet placeholder with progress while it works, then one to four results to pick from, with Use image, Regenerate and Download. A failure says why and offers a retry; the receipt keeps the picked image." */
// Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/image-generation.tsx @37792a4.

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { AnswerCardFooter, CheckGlyph, DownloadGlyph, FooterNote, LiveNote, ReceiptNote, RedoGlyph, SparkGlyph, SubmitError, answerCardClass, useAnswerSubmit, useKeepFocus } from "@/lib/some-uiux/answer-card";

export type ImageGenerationStatus = "generating" | "done" | "error";

export interface GeneratedImage {
  id: string;
  src: string;
  alt: string;
}

export interface ImageGenerationProps {
  prompt: string;
  status: ImageGenerationStatus;
  /** 0 to 1 while generating. Without it the placeholder just breathes. */
  progress?: number;
  /** The results, one to four. */
  images?: GeneratedImage[];
  /** Placeholders while generating. Default: the number of images, or 1. */
  count?: number;
  /** CSS aspect ratio of every tile. Default "1 / 1". */
  aspectRatio?: string;
  /** Small text in the corner: "1024 × 1024", a model name. */
  meta?: ReactNode;
  /** The picked image id. With `submitted` it renders a past turn. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  submitted?: boolean;
  defaultSubmitted?: boolean;
  /** Uses the picked image. A promise keeps the button busy; a rejection keeps the card open with the reason. */
  onSubmit?: (id: string) => void | Promise<unknown>;
  /** Shows Regenerate when done, and Try again after an error. */
  onRegenerate?: () => void;
  /** Shows a Download link for the picked image. */
  download?: boolean;
  /** Default "Use image". */
  submitLabel?: string;
  /** Default "Using". */
  submittedLabel?: string;
  /** Shown when status is error. Default "The image could not be made." */
  error?: ReactNode;
  disabled?: boolean;
  /** Default "No longer taking answers". */
  disabledNote?: ReactNode;
  className?: string;
}

const DOTS = Array.from({ length: 36 }, (_, i) => i);

/** A breathing dot grid, paused when off screen. */
function Placeholder({ ratio, index }: { ratio: string; index: number }) {
  const el = useRef<HTMLDivElement>(null);
  const [off, setOff] = useState(false);
  useEffect(() => {
    const node = el.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOff(!e!.isIntersecting));
    io.observe(node);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={el} aria-hidden="true" style={{ aspectRatio: ratio }} className="relative w-full overflow-hidden rounded-xl border bg-muted/40">
      <div className="absolute inset-0 grid grid-cols-6 place-items-center p-[12%]">
        {DOTS.map((d) => (
          <span
            key={d}
            className="size-1 rounded-full bg-foreground/25 motion-safe:animate-pulse"
            style={{ animationDelay: `${((d % 6) + Math.floor(d / 6) + index * 2) * 110}ms`, animationPlayState: off ? "paused" : undefined } as CSSProperties}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * An image job in a reply. While generating: placeholders with a breathing dot grid (still with reduced motion, paused
 * off screen) and a progress bar when there is a number. Done: the results as radio tiles, so arrows pick and the
 * picked one has a ring and a check; Use image sends it, Regenerate asks again, Download saves it. A single result
 * needs no picking. Failed: the reason and Try again. The receipt keeps the picked image.
 */
export function ImageGeneration({
  prompt,
  status,
  progress,
  images = [],
  count,
  aspectRatio = "1 / 1",
  meta,
  value,
  defaultValue,
  onValueChange,
  submitted,
  defaultSubmitted,
  onSubmit,
  onRegenerate,
  download = false,
  submitLabel = "Use image",
  submittedLabel = "Using",
  error,
  disabled = false,
  disabledNote = "No longer taking answers",
  className,
}: ImageGenerationProps) {
  const uid = useId();
  const [own, setOwn] = useState<string | undefined>(defaultValue);
  const pickedId = (value ?? own) && images.some((i) => i.id === (value ?? own)) ? (value ?? own) : images.length === 1 ? images[0]!.id : undefined;
  const picked = images.find((i) => i.id === pickedId);
  const { done, pending, error: sendError, submit, clearError } = useAnswerSubmit<[string]>({ submitted, defaultSubmitted, onSubmit, disabled });
  const { ref, focusProps } = useKeepFocus<HTMLElement>();
  const locked = done || pending || disabled;
  const ready = status === "done" && images.length > 0;
  const tiles = Math.max(1, Math.min(4, count ?? (images.length || 1)));
  const grid = (n: number) => (n === 1 ? "grid-cols-1" : "grid-cols-2");
  const pct = progress === undefined ? undefined : Math.round(Math.min(1, Math.max(0, progress)) * 100);
  const index = picked ? images.indexOf(picked) + 1 : 0;
  const receipt = images.length > 1 ? `${submittedLabel} image ${index}` : `${submittedLabel} this image`;
  const downloadHref = safeHref(picked?.src);

  const pick = (id: string) => {
    if (locked) return;
    clearError();
    if (value === undefined) setOwn(id);
    onValueChange?.(id);
  };

  return (
    <section
      ref={ref}
      tabIndex={-1}
      {...focusProps}
      data-slot="image-generation"
      data-state={done ? "submitted" : status === "generating" ? "generating" : status === "error" ? "error" : pending ? "pending" : disabled ? "disabled" : "idle"}
      aria-labelledby={`${uid}-p`}
      className={cn(answerCardClass, "max-w-md", className)}
    >
      <div className="mb-3 flex items-start gap-2.5">
        <span aria-hidden="true" className="mt-px grid size-6 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
          <SparkGlyph className="size-3.5" />
        </span>
        <p id={`${uid}-p`} className="min-w-0 flex-1 text-[13.5px] leading-snug text-pretty break-words">
          <span className="sr-only">Image from the prompt: </span>
          {prompt}
        </p>
        {meta ? <span className="shrink-0 pt-px font-mono text-[11.5px] text-muted-foreground tabular-nums">{meta}</span> : null}
      </div>

      {status === "generating" ? (
        <>
          <div className={cn("grid gap-2", grid(tiles))}>
            {Array.from({ length: tiles }, (_, i) => (
              <Placeholder key={i} ratio={aspectRatio} index={i} />
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3">
            {pct !== undefined ? (
              <div role="progressbar" aria-label="Generating" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]">
                <div className="h-full rounded-full bg-primary transition-[width] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ width: `${pct}%` }} />
              </div>
            ) : (
              <span className="flex-1" />
            )}
            <span className="shrink-0 text-[12.5px] text-muted-foreground tabular-nums">{pct !== undefined ? `Generating, ${pct}%` : "Generating"}</span>
          </div>
        </>
      ) : status === "error" ? (
        <div style={{ aspectRatio }} className="grid w-full place-items-center rounded-xl border border-dashed p-4 text-center">
          <p role="alert" className="max-w-64 text-[13px] leading-snug text-pretty text-muted-foreground">
            {error ?? "The image could not be made."}
          </p>
        </div>
      ) : done && picked ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={picked.src} alt={picked.alt} style={{ aspectRatio }} className="w-full rounded-xl border object-cover" />
      ) : images.length === 1 ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={images[0]!.src} alt={images[0]!.alt} style={{ aspectRatio }} className="w-full rounded-xl border object-cover" />
      ) : (
        <fieldset className="m-0 min-w-0 border-0 p-0" disabled={locked}>
          <legend className="sr-only">Pick an image</legend>
          <div className={cn("grid gap-2", grid(images.length))}>
            {images.map((img, i) => {
              const on = img.id === pickedId;
              return (
                <label
                  key={img.id}
                  data-selected={on || undefined}
                  className={cn(
                    "group/tile relative block overflow-hidden rounded-xl border",
                    "has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                    on ? "border-transparent ring-2 ring-primary" : "",
                    locked ? "cursor-default" : "cursor-pointer",
                  )}
                >
                  <input type="radio" name={`${uid}-img`} value={img.id} checked={on} onChange={() => pick(img.id)} aria-label={`Image ${i + 1}: ${img.alt}`} className="absolute inset-0 z-10 m-0 size-full cursor-[inherit] appearance-none opacity-0" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.src} alt="" style={{ aspectRatio }} className={cn("w-full object-cover transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", !locked && "group-hover/tile:scale-[1.02]")} />
                  <span aria-hidden="true" className="absolute top-2 left-2 grid h-5 min-w-5 place-items-center rounded-[5px] bg-background/90 px-1 text-[11px] font-medium text-foreground shadow-xs">
                    {i + 1}
                  </span>
                  {on ? (
                    <span aria-hidden="true" className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground shadow-xs">
                      <CheckGlyph className="size-3" />
                    </span>
                  ) : null}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <SubmitError message={done || disabled ? null : sendError} />
      {status !== "generating" || done || disabled ? (
        <AnswerCardFooter>
          {done ? (
            <ReceiptNote>{receipt}</ReceiptNote>
          ) : disabled ? (
            <FooterNote>{disabledNote}</FooterNote>
          ) : status === "error" ? (
            onRegenerate ? (
              <Button size="md" variant="secondary" icon={<RedoGlyph />} onClick={onRegenerate}>
                Try again
              </Button>
            ) : null
          ) : (
            <>
              {/* Secondary actions as icons on the left until the card is wide; the primary button keeps the right edge. */}
              <div className="mr-auto -ml-2 flex min-w-0 items-center gap-1">
                {download && downloadHref ? (
                  <a
                    href={downloadHref}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Download image ${index || 1}`}
                    className={cn("inline-flex h-8 items-center gap-2 rounded-[9px] px-2.5 text-[13.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:h-10", focusRing)}
                  >
                    <DownloadGlyph className="size-4" />
                    <span className="hidden @lg/answer:inline">Download</span>
                  </a>
                ) : null}
                {onRegenerate ? (
                  <Button variant="ghost" size="md" icon={<RedoGlyph />} aria-label="Regenerate" disabled={pending} onClick={onRegenerate} className="px-2.5">
                    <span className="hidden @lg/answer:inline">Regenerate</span>
                  </Button>
                ) : null}
                {images.length > 1 ? <FooterNote className="ml-1 hidden @lg/answer:inline">{picked ? `Image ${index} of ${images.length}` : "Pick one"}</FooterNote> : null}
              </div>
              <Button size="md" disabled={!picked && !pending} loading={pending} onClick={() => picked && void submit(picked.id)}>
                {submitLabel}
              </Button>
            </>
          )}
        </AnswerCardFooter>
      ) : null}
      <LiveNote>{done ? receipt : status === "generating" ? "" : status === "error" ? "" : ready ? `${images.length} ${images.length === 1 ? "image" : "images"} ready` : ""}</LiveNote>
    </section>
  );
}

export default ImageGeneration;
