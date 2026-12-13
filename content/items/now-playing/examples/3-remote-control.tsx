"use client";

import { useEffect, useRef, useState } from "react";
import { NowPlaying, type NowPlayingLabels } from "@/components/ui/some-uiux/now-playing/now-playing";
import { Button } from "@/components/ui/some-uiux/button";
import { UNPRESSED } from "@/components/docs/example-kit";
import { TRACK } from "./sim";

export const title = "Remote control";

const VI: Partial<NowPlayingLabels> = {
  nowPlaying: "Đang phát",
  nothingPlaying: "Không có gì đang phát",
  play: "Phát",
  pause: "Tạm dừng",
  previous: "Bài trước",
  next: "Bài tiếp",
  mute: "Tắt tiếng",
  unmute: "Bật tiếng",
  position: "Vị trí",
  volume: "Âm lượng",
};

/** A remote that pushes its state: the host keeps the clock running between pushes. */
export default function RemoteControlExample() {
  const t0 = useRef(0);
  const [clock, setClock] = useState(83);
  const [push, setPush] = useState({ position: 83, at: 0 });
  const [playing, setPlaying] = useState(true);
  const [pending, setPending] = useState(false);
  const [vi, setVi] = useState(false);
  const playRef = useRef(playing);
  // eslint-disable-next-line react-hooks/refs -- latest-value ref read by the interval callbacks
  playRef.current = playing;

  useEffect(() => {
    t0.current = Date.now();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock starts on mount, not on the server
    setPush({ position: 83, at: Date.now() });
    const id = setInterval(() => setClock(83 + (Date.now() - t0.current) / 1000), 100);
    return () => clearInterval(id);
  }, []);

  const send = (next: boolean) => {
    setPending(true);
    setTimeout(() => {
      const now = Date.now();
      setPlaying(next);
      setPush({ position: 83 + (now - t0.current) / 1000, at: now });
      setPending(false);
    }, 600);
  };

  return (
    <div className="mx-auto grid max-w-[520px] grid-cols-[minmax(0,1fr)] gap-[13px] pt-[15px] pb-[17px]">
      <div>
        <Button variant="secondary" size="sm" className={UNPRESSED} onClick={() => setVi((v) => !v)}>
          Tiếng Việt
        </Button>
      </div>
      <NowPlaying
        size="large"
        source="Music"
        track={TRACK}
        position={push.position}
        positionUpdatedAt={push.at}
        playing={playing}
        pending={pending}
        volume={65}
        onVolume={() => {}}
        onMute={() => {}}
        onPlayPause={() => send(!playing)}
        onNext={() => {}}
        onPrev={() => {}}
        labels={vi ? VI : undefined}
      />
      <p className="font-mono text-[12px] text-muted-foreground">
        host clock {clock.toFixed(1)} s · last push {push.position.toFixed(1)} s · {pending ? "waiting" : "idle"}
      </p>
    </div>
  );
}
