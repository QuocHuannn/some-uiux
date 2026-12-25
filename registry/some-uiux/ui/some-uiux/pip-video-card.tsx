"use client";

import { Maximize2, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface PipVideoCardProps {
  src?: string;
  poster?: ReactNode;
  /** Seconds of the generated colour-scene clip when no src is given. */
  duration?: number;
  title?: string;
  nativePip?: boolean;
  onClose?: () => void;
  onExpand?: () => void;
  className?: string;
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const ICON = cn("grid size-6 place-items-center rounded-md text-white/90 hover:bg-white/15", focusRing);

/** Video card for a floating dock: poster or generated scene, play/pause, a seek bar, mute and optional PiP. */
export function PipVideoCard({ src, poster, duration = 90, title = "Now playing", nativePip = false, onClose, onExpand, className }: PipVideoCardProps) {
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [t, setT] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  // The clip's own length, known once its metadata is in. It belongs to one src.
  const [length, setLength] = useState({ src, seconds: 0 });
  useEffect(() => {
    // The metadata of a server-rendered video can arrive before hydration, and its event is lost.
    const seconds = videoRef.current?.duration;
    if (seconds) setLength({ src, seconds });
  }, [src]);

  useEffect(() => {
    if (src || !playing) return;
    const id = setInterval(() => setT((v) => (v >= duration ? 0 : v + 0.25)), 250);
    return () => clearInterval(id);
  }, [src, playing, duration]);

  const toggle = () => {
    if (src) {
      const v = videoRef.current;
      if (!v) return;
      if (v.paused) {
        void v.play().catch((e: unknown) => {
          // Refused or broken. One cut off by a pause or by closing the card has nothing left to say.
          if (!(e instanceof DOMException && e.name === "AbortError")) setPlaying(false);
        });
      } else v.pause();
    }
    setPlaying((p) => !p);
  };
  const mute = () => {
    if (videoRef.current) videoRef.current.muted = !muted;
    setMuted((m) => !m);
  };
  const seek = (value: number) => {
    setT(value);
    if (src && videoRef.current) videoRef.current.currentTime = value;
  };
  const pip = () => {
    void videoRef.current?.requestPictureInPicture?.();
  };
  const total = (src && length.src === src && length.seconds) || duration;

  return (
    <figure className={cn("relative aspect-[286/160] w-full overflow-hidden bg-black text-white", className)}>
      {src ? (
        <video
          ref={videoRef}
          src={src}
          poster={typeof poster === "string" ? poster : undefined}
          onDurationChange={(e) => setLength({ src, seconds: e.currentTarget.duration })}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(60%_70%_at_20%_30%,#ff7a59_0%,transparent_70%),radial-gradient(55%_65%_at_85%_25%,#7c4dff_0%,transparent_70%),radial-gradient(70%_50%_at_45%_100%,#0f766e_0%,transparent_75%)] bg-[#0b0b10]"
        />
      )}
      {!src && poster}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
      <div className="absolute inset-x-1.5 top-[5px] flex items-center gap-1">
        <span className="min-w-0 flex-1 truncate pl-[5px] text-[13px]">{title}</span>
        {onExpand && (
          <button type="button" onClick={onExpand} aria-label="Expand" className={ICON}>
            <Maximize2 className="size-3.5" aria-hidden />
          </button>
        )}
        {onClose && (
          <button type="button" aria-label="Close" onClick={onClose} className={ICON}>
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>
      <figcaption className="absolute inset-x-1.5 bottom-[3px] grid gap-px">
        <input
          type="range"
          aria-label="Seek"
          min={0}
          max={duration}
          step={0.25}
          value={t}
          onChange={(e) => seek(Number(e.currentTarget.value))}
          aria-valuetext={`${fmt(t)} of ${fmt(duration)}`}
          className="h-3 w-full accent-white"
        />
        <div className="flex items-center gap-1">
          <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className={ICON}>
            {playing ? <Pause className="size-3.5 fill-current" aria-hidden /> : <Play className="size-3.5 fill-current" aria-hidden />}
          </button>
          <button type="button" onClick={mute} aria-label={muted ? "Unmute" : "Mute"} className={ICON}>
            {muted ? <VolumeX className="size-3.5" aria-hidden /> : <Volume2 className="size-3.5" aria-hidden />}
          </button>
          <span className="ml-1 flex-1 text-[12px] tabular-nums text-white/80">
            {fmt(t)} of {fmt(total)}
          </span>
          {nativePip && src && (
            <button type="button" onClick={pip} className={cn("text-[12px] text-white/80", focusRing)}>
              PiP
            </button>
          )}
        </div>
      </figcaption>
    </figure>
  );
}
