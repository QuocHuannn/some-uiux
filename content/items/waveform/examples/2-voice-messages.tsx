"use client";

import { Waveform, seededPeaks } from "@/components/ui/some-uiux/waveform/waveform";
import { Avatar } from "@/components/ui/some-uiux/avatar";

export const title = "Voice messages";
export const flush = true;

const MESSAGES = [
  { id: "a", who: "Maya Okafor", src: "/demo/avatars/maya-okafor.svg", mine: false, length: "0:18", peaks: seededPeaks(48, 3), progress: 1, note: "Played" },
  { id: "b", who: "You", src: undefined, mine: true, length: "0:42", peaks: seededPeaks(48, 8), progress: 0.38, note: "0:16 of 0:42" },
  { id: "c", who: "Theo Lindqvist", src: "/demo/avatars/theo-lindqvist.svg", mine: false, length: "1:05", peaks: [] as number[], progress: 0, note: "Loading…" },
];

export default function VoiceMessagesExample() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3 px-4 py-10">
      {MESSAGES.map((m) => (
        <div key={m.id} className={m.mine ? "flex justify-end" : "flex items-end gap-2"}>
          {!m.mine && <Avatar label={m.who} src={m.src} size="sm" shape="circle" />}
          <div className={m.mine ? "w-60 rounded-2xl rounded-br-md bg-primary px-3 py-2.5 text-primary-foreground" : "w-60 rounded-2xl rounded-bl-md border bg-card px-3 py-2.5"}>
            <Waveform
              data={m.peaks}
              progress={m.progress}
              height={28}
              barWidth={2}
              barGap={2}
              color={m.mine ? "color-mix(in srgb, var(--primary-foreground) 45%, transparent)" : "var(--muted-foreground)"}
              progressColor={m.mine ? "var(--primary-foreground)" : undefined}
              label={`Voice message from ${m.who}, ${m.length}`}
            />
            <div className={m.mine ? "mt-1.5 flex justify-between text-[11.5px] tabular-nums text-primary-foreground/75" : "mt-1.5 flex justify-between text-[11.5px] tabular-nums text-muted-foreground"}>
              <span>{m.note}</span>
              <span>{m.length}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
