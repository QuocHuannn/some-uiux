"use client";
/** @registry name="video-lightbox" type="ui" title="Video Lightbox" description="A video cover that grows into a player and shrinks back into its place on the page. The film is only fetched when somebody presses it, starts with sound, and stops when it closes. Captions, speed, full screen and the usual keys come with the player; Escape, a press outside or a pull down closes it and focus returns to the cover." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/video-modal at dae24ee.
   Rewritten for some-uiux on its Morphing Dialog and Video Player: a native modal dialog, and no film until it is asked for. */

import { useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/some-uiux/utils";
import { MorphingDialog, MorphingDialogClose, MorphingDialogContent, MorphingDialogDescription, MorphingDialogImage, MorphingDialogTitle, MorphingDialogTrigger } from "../morphing-dialog/morphing-dialog";
import { VideoPlayer, type VideoSource, type VideoTrack } from "../video-player/video-player";

export interface VideoLightboxProps {
  /** One URL, or several encodings in order of preference. Nothing is fetched before the cover is pressed. */
  src: string | readonly VideoSource[];
  /** The cover, and the first frame while the film loads. */
  poster: string;
  title: string;
  /** Length as people read it, "1:24". Shown on the cover. */
  length?: string;
  /** Under the title in the player: a date, a place, what is not in the film. */
  description?: ReactNode;
  tracks?: readonly VideoTrack[];
  /** Width over height of the film. Default 16 / 9. */
  ratio?: number;
  /** Start without sound. Default false: the press that opened it asked for the film. */
  muted?: boolean;
  loop?: boolean;
  onOpenChange?: (open: boolean) => void;
  onEnded?: () => void;
  /** The film could not be played. The player says so in place. */
  onError?: () => void;
  /** Classes for the cover. */
  className?: string;
}

export function VideoLightbox({ src, poster, title, length, description, tracks, ratio = 16 / 9, muted, loop, onOpenChange, onEnded, onError, className }: VideoLightboxProps) {
  const [open, setOpen] = useState(false);
  return (
    <MorphingDialog
      onOpenChange={(next) => {
        // Closing takes the player away at once, so the sound stops with the press and the cover shrinks back.
        setOpen(next);
        onOpenChange?.(next);
      }}
    >
      {/* In the page before the dialog opens, so focus can land on the player. */}
      <MorphingDialogTrigger aria-label={`Play video: ${title}${length ? `, ${length}` : ""}`} onClick={() => flushSync(() => setOpen(true))} className={cn("group/cover block w-full rounded-xl border-0 bg-muted", className)}>
        <MorphingDialogImage src={poster} draggable={false} className="w-full transition-[scale] duration-(--su-dur-slow) ease-(--su-ease-out) group-hover/cover:scale-[1.02] motion-reduce:scale-100 motion-reduce:transition-none" style={{ aspectRatio: ratio }} />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/5 min-h-28 bg-linear-to-t from-black/80 via-black/60 to-transparent" />
        <span aria-hidden="true" className="absolute inset-x-3 bottom-3 flex items-center gap-2.5 text-[13.5px] text-white">
          <span className="grid size-9 flex-none place-items-center rounded-full bg-white text-black">
            <svg viewBox="0 0 16 16" className="ml-0.5 size-4">
              <path d="M4.75 3.2v9.6a.6.6 0 0 0 .9.52l7.8-4.8a.6.6 0 0 0 0-1.04l-7.8-4.8a.6.6 0 0 0-.9.52z" fill="currentColor" />
            </svg>
          </span>
          <span className="line-clamp-2 min-w-0 flex-1 leading-snug font-medium">{title}</span>
          {length ? <span className="flex-none tabular-nums">{length}</span> : null}
        </span>
      </MorphingDialogTrigger>
      <MorphingDialogContent
        className={cn("rounded-2xl [@media(max-height:30rem)]:[--su-vl-rest:7.75rem]", description ? "[--su-vl-rest:13rem]" : "[--su-vl-rest:10rem]")}
        // As wide as the screen allows with the whole film, its controls and the title in view. A phone on its side gives up the description.
        style={{ width: `min(64rem, 100% - 2rem, max(18rem, (100dvh - var(--su-vl-rest)) * ${ratio}))` }}
      >
        <div className="relative">
          <MorphingDialogImage src={poster} alt="" aria-hidden="true" className="absolute inset-x-0 top-0 w-full" style={{ aspectRatio: ratio }} />
          {open ? (
            <VideoPlayer
              data-autofocus=""
              tabIndex={-1}
              src={src}
              label={title}
              poster={poster}
              tracks={tracks}
              aspectRatio={String(ratio)}
              autoPlay
              muted={muted}
              loop={loop}
              onEnded={onEnded}
              onError={onError}
              className="relative rounded-none border-0 outline-none"
            />
          ) : (
            // Holds the player's place while the dialog shrinks.
            <div style={{ aspectRatio: ratio }} className="mb-10" />
          )}
        </div>
        <div className="relative grid gap-1 border-t px-4 py-3 [@media(max-height:30rem)]:py-2">
          <MorphingDialogTitle className="text-[16px]">{title}</MorphingDialogTitle>
          {description ? <MorphingDialogDescription className="[@media(max-height:30rem)]:sr-only">{description}</MorphingDialogDescription> : null}
        </div>
        <MorphingDialogClose label="Close video" />
      </MorphingDialogContent>
    </MorphingDialog>
  );
}

export default VideoLightbox;
