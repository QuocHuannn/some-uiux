"use client";

import { useRef, useState } from "react";
import { NowPlayingMix, useCrossfade, type QueueItem } from "@/components/ui/some-uiux/blocks/now-playing-mix/now-playing-mix";
import { useAudioPlayer } from "@/components/ui/some-uiux/now-playing/use-audio-player";
import { Button } from "@/components/ui/some-uiux/button";
import { QUEUE } from "./data";

export const title = "Listen";

// The demo clips are 26 s long: show the real thing, with a 6 s mix.
const LIST: QueueItem[] = QUEUE.map((q) => ({ ...q, duration: 26 }));
const MIX = 6;

/** Real audio: two players, two gain nodes. Press play, or jump to the mix. */
export default function ListenExample() {
  const [slot, setSlot] = useState(0);
  const [ids, setIds] = useState([LIST[0]!.id, LIST[1]!.id]);
  const [smooth, setSmooth] = useState(true);
  const a = useAudioPlayer(LIST.find((q) => q.id === ids[0])?.src);
  const b = useAudioPlayer(LIST.find((q) => q.id === ids[1])?.src);
  const players = [a, b];
  const cur = players[slot]!;
  const nxt = players[1 - slot]!;
  const currentId = ids[slot]!;
  const nextId = ids[1 - slot]!;
  const current = LIST.find((q) => q.id === currentId)!;
  const nextTrack = LIST.find((q) => q.id === nextId)!;
  const wasPlaying = useRef(false);
  // eslint-disable-next-line react-hooks/refs -- latest-value ref read by the crossfade callbacks
  wasPlaying.current = cur.playing;

  const mix = useCrossfade({
    current: cur.audio,
    next: nxt.audio,
    duration: MIX,
    enabled: smooth,
    onDone: () => {
      cur.audio?.pause();
      // The track after the one that took over.
      const following = LIST.find((q) => q.id !== nextId && q.id !== currentId) ?? LIST[0]!;
      setSlot((s) => 1 - s);
      setIds((old) => {
        const n = [...old];
        n[slot] = following.id;
        return n;
      });
    },
  });

  const jump = () => {
    if (!cur.audio) return;
    const total = Number.isFinite(cur.audio.duration) && cur.audio.duration > 0 ? cur.audio.duration : 26;
    cur.seek(total - MIX - 1);
    cur.play();
  };
  const select = (q: QueueItem) => {
    cur.pause();
    nxt.pause();
    setIds(slot === 0 ? [q.id, currentId === q.id ? nextId : currentId] : [currentId === q.id ? nextId : currentId, q.id]);
    setSlot(slot);
    cur.seek(0);
  };

  return (
    <div className="flex flex-col items-start gap-3 px-[79px] pb-4 pt-4 max-sm:px-4">
      <div className="w-[226px] max-w-full">
        <NowPlayingMix
          track={current}
          position={cur.position}
          duration={cur.duration || 26}
          playing={cur.playing}
          volume={cur.volume}
          onPlayPause={cur.toggle}
          onSeek={cur.seek}
          onVolume={(v) => {
            a.setVolume(v);
            b.setVolume(v);
          }}
          onNext={() => cur.seek(0)}
          onPrev={() => cur.seek(0)}
          audio={cur.audio}
          queue={LIST}
          currentId={currentId}
          onSelect={select}
          smooth={smooth}
          onSmoothChange={setSmooth}
          mix={{ ...mix, start: cur.playing ? mix.start : null }}
          nextTrack={nextTrack}
          defaultExpanded
        />
      </div>
      <Button variant="secondary" size="sm" className="h-8 text-[13px]" onClick={jump}>
        Jump to the mix
      </Button>
    </div>
  );
}
