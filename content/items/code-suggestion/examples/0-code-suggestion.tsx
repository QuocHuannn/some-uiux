"use client";

import { useEffect, useRef, useState } from "react";
import { CodeSuggestion, type CodeSuggestionHunk, type CodeSuggestionStatus } from "@/components/ui/some-uiux/code-suggestion/code-suggestion";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Code Suggestion";
export const flush = true;

const CODE = `from datetime import date, timedelta

TRANSIT_DAYS = {"standard": 5, "express": 2}


def estimate_arrival(shipped: date, service: str) -> date:
    days = TRANSIT_DAYS[service]
    return shipped + timedelta(days=days)


def describe(shipped: date, service: str) -> str:
    arrival = estimate_arrival(shipped, service)
    return f"Arrives {arrival:%a %d %b}"`;

const EDITS: CodeSuggestionHunk[] = [
  { id: "economy", at: 2, remove: 1, note: "Add the economy service", add: ['TRANSIT_DAYS = {"economy": 8, "standard": 5, "express": 2}'] },
  { id: "unknown", at: 6, note: "Refuse unknown services", add: ["    if service not in TRANSIT_DAYS:", '        raise ValueError(f"Unknown service: {service}")'] },
  {
    id: "workdays",
    at: 7,
    remove: 1,
    note: "Count working days only",
    add: ["    arrival = shipped", "    while days:", "        arrival += timedelta(days=1)", "        if arrival.weekday() < 5:", "            days -= 1", "    return arrival"],
  },
  { id: "weekday", at: 12, remove: 1, note: "Spell out the weekday", add: ['    return f"Arrives {arrival:%A %d %B}"'] },
];

type Answer = "edits" | "none" | "fails";
const LINE_MS = 85;

export default function CodeSuggestionExample() {
  const [status, setStatus] = useState<CodeSuggestionStatus>("reading");
  const [hunks, setHunks] = useState<CodeSuggestionHunk[]>([]);
  const [answer, setAnswer] = useState<Answer>("edits");
  // Only an answer someone asked for is announced; the first one plays by itself when the card comes into view.
  const [asked, setAsked] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const done = useRef<CodeSuggestionHunk[]>([]);
  const auto = useRef(false);
  const wrap = useRef<HTMLDivElement>(null);
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  const finish = (kind: Answer) => {
    clear();
    auto.current = false;
    if (kind === "fails") {
      setHunks([]);
      setStatus("error");
    } else {
      setHunks(kind === "edits" ? EDITS : []);
      setStatus("review");
    }
  };

  /** Streams an answer: a short read, then each change line by line. */
  const play = (kind: Answer, byHand: boolean) => {
    clear();
    auto.current = !byHand;
    setAsked(byHand);
    done.current = [];
    setHunks([]);
    setStatus("reading");
    let t = 900;
    const at = (fn: () => void) => timers.current.push(setTimeout(fn, t));
    // Reduced motion: a short read, then the whole answer at once (nothing streams).
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      t = 500;
      at(() => finish(kind));
      return;
    }
    if (kind === "none") {
      at(() => finish("none"));
      return;
    }
    at(() => setStatus("writing"));
    const list = kind === "fails" ? EDITS.slice(0, 2) : EDITS;
    list.forEach((h, i) => {
      t += 160;
      at(() => setHunks((all) => [...all, { ...h, add: [] }]));
      h.add?.forEach((_, j) => {
        t += LINE_MS;
        at(() => setHunks((all) => all.map((x) => (x.id === h.id ? { ...x, add: h.add!.slice(0, j + 1) } : x))));
      });
      at(() => (done.current = list.slice(0, i + 1)));
    });
    t += 200;
    at(() => {
      // The failing answer drops what it wrote: the file is left as it was.
      if (kind === "fails") {
        setHunks([]);
        setStatus("error");
      } else setStatus("review");
      auto.current = false;
    });
  };

  // The first answer streams in once the card is on screen.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      play("edits", false);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once on mount
  }, []);

  // A press, key or focus inside the card while the first answer streams by itself jumps to the finished answer.
  const interrupt = () => auto.current && finish("edits");

  const stop = () => {
    clear();
    auto.current = false;
    setHunks(done.current);
    setStatus("review");
  };

  return (
    <>
      <div ref={wrap} className="flex justify-center px-4 py-10" onPointerDownCapture={interrupt} onKeyDownCapture={interrupt} onFocusCapture={interrupt}>
        <CodeSuggestion
          code={CODE}
          hunks={hunks}
          status={status}
          file="eta.py"
          folder="shipping/"
          instruction="Skip weekends when you estimate a delivery date"
          model="Fast coding model"
          error="The model lost the connection partway through. Nothing was changed."
          announce={asked}
          onStop={stop}
          onRetry={() => play(answer, true)}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next answer">
            <SegmentedControl
              aria-label="Next answer"
              size="sm"
              value={answer}
              onValueChange={(v) => setAnswer(v as Answer)}
              options={[
                { value: "edits", label: "Four changes" },
                { value: "none", label: "Nothing to change" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Ask">
            <Button variant="secondary" size="sm" onClick={() => play(answer, true)}>
              Ask again
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
