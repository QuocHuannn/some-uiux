"use client";

import { useEffect, useRef, useState } from "react";
import { Hand } from "lucide-react";
import { TapCoin } from "@/components/ui/some-uiux/tap-coin/tap-coin";
import { Odometer } from "@/lib/some-uiux/motion";

export const title = "Applause jar";

const LIMIT = 20;

export default function ApplauseJarExample() {
  const [mine, setMine] = useState(0);
  const [room, setRoom] = useState(412);
  const [said, setSaid] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const clap = () => {
    setRoom((r) => r + 1);
    setMine((m) => {
      const next = m + 1;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setSaid(next >= LIMIT ? `You clapped ${LIMIT} times, the most per talk.` : `You clapped ${next} times.`), 600);
      return next;
    });
  };

  const full = mine >= LIMIT;

  return (
    <div className="grid place-items-center px-4 py-10">
      <section aria-labelledby="tc-talk" className="flex w-full max-w-md flex-wrap items-center gap-x-6 gap-y-5 rounded-2xl border border-border bg-card p-5 shadow-xs sm:flex-nowrap">
        <TapCoin size={104} metal="silver" disabled={full} onTap={clap} aria-label="Clap for this talk" aria-describedby="tc-talk-count">
          <Hand strokeWidth={2.25} />
        </TapCoin>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">Hall B · 14:20</p>
          <h3 id="tc-talk" className="mt-1 text-[15px] font-semibold leading-snug">
            Caching at the edge without losing your mind
          </h3>
          <p id="tc-talk-count" className="mt-2 text-[13px] text-muted-foreground">
            <Odometer value={room} className="font-medium text-foreground" /> claps from the room · yours <span className="tabular-nums">{mine}</span>/{LIMIT}
          </p>
        </div>
        <p role="status" className="sr-only">
          {said}
        </p>
      </section>
    </div>
  );
}
