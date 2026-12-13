"use client";
/** @registry name="hero-split" type="block" title="Hero Split" description="Hero with copy beside fixed-aspect lazy media (image, video or any node). Builds on hero." */

/**
 * Hero, split: the copy on one side and a framed, fixed-aspect media box on the other (two columns from the
 * lg breakpoint, media under the copy below it). The media is an image (lazy, with a dark variant), a video that loads
 * on play, or any node. Takes the same copy props as Hero (eyebrow, title, lead, primary, secondary, command, proof,
 * facts) plus `note`, a quiet line under the actions.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Actions, Backdrop, CommandChip, Eyebrow, Facts, Lead, Proof, Title, type HeroCopy } from "@/components/ui/some-uiux/blocks/marketing/hero";
import { MediaFrame, type MediaFrameProps } from "@/components/ui/some-uiux/blocks/marketing/section-heading";

export interface HeroSplitProps extends HeroCopy {
  /** The media: image or video props for a MediaFrame, or any node (a live component) to put in the frame. */
  media: MediaFrameProps | ReactNode;
  /** Aspect of the media box, as a CSS aspect-ratio. Default "4/3". */
  mediaAspect?: string;
  /** Media on the left from the lg breakpoint up. Default false (right). */
  mediaStart?: boolean;
  /** A quiet line under the actions, e.g. "Free for up to 5 cardholders." */
  note?: ReactNode;
  /** Opt-in: behind everything, one of our Backgrounds sized to fill. */
  background?: ReactNode;
  /** Called after the install command is copied. */
  onCommandCopy?: () => void;
  className?: string;
}

const isFrame = (m: unknown): m is MediaFrameProps => !!m && typeof m === "object" && !("$$typeof" in (m as object)) && ("src" in (m as object) || "video" in (m as object) || "children" in (m as object));

export function HeroSplit({ eyebrow, title, as, rotate, rotateAuto, lead, primary, secondary, proof, command, facts, media, mediaAspect = "4/3", mediaStart, note, background, onCommandCopy, className }: HeroSplitProps) {
  return (
    <section data-slot="hero" data-variant="split" className={cn("relative isolate overflow-hidden", className)}>
      <Backdrop>{background}</Backdrop>
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:gap-16">
        <div className={cn("flex flex-col items-start gap-6", mediaStart && "lg:order-2")}>
          {eyebrow && <Eyebrow eyebrow={eyebrow} />}
          <Title title={title} rotate={rotate} rotateAuto={rotateAuto} as={as} className="text-[48px] leading-[1.04] sm:text-[56px]" />
          <Lead className="max-w-xl">{lead}</Lead>
          <div className="mt-2 flex w-full min-w-0 flex-col items-start gap-6">
            {proof ? (
              <div className="flex flex-col items-start gap-3">
                <Actions primary={primary} secondary={secondary} />
                <Proof proof={proof} />
              </div>
            ) : (
              <Actions primary={primary} secondary={secondary} />
            )}
            {command && <CommandChip command={command} onCopy={onCommandCopy} />}
          </div>
          {note && <p className="text-[13px] text-muted-foreground">{note}</p>}
          <Facts facts={facts} />
        </div>
        <div className="min-w-0">{isFrame(media) ? <MediaFrame aspect={mediaAspect} {...media} /> : <MediaFrame aspect={mediaAspect}>{media}</MediaFrame>}</div>
      </div>
    </section>
  );
}

export default HeroSplit;
