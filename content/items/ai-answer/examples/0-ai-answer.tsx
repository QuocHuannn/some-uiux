"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { AiAnswer, type AnswerSource, type AnswerStatus, type AnswerStep } from "@/components/ui/some-uiux/ai-answer/ai-answer";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "AI Answer";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

/** A square letter tile for a product without a logo. The letter is drawn by CSS, not page text, so it is not read into the name of the chip that shows it. */
const Mono = ({ letter, bg }: { letter: string; bg: string }) => (
  <span aria-hidden="true" data-letter={letter} className="grid size-full place-items-center rounded-[3px] text-[9px] leading-none font-semibold text-white before:content-[attr(data-letter)]" style={{ background: bg }} />
);

const SOURCES: AnswerSource[] = [
  { title: "Pricing review - Q4 shortlist", site: "Pagebook", icon: <Mono letter="P" bg="#334155" />, excerpt: "Shortlist: Tasklane, Ticketry, Tidyboard. Budget cap is $9 per seat per month." },
  { title: "Tasklane pricing - Basic, Business, Enterprise", site: "tasklane.example.com", icon: <Mono letter="T" bg="#0f766e" />, excerpt: "Basic: $8 per seat per month, billed yearly. Includes cycles and the Forge sync." },
  { title: "#pricing - what the team actually uses", site: "Huddle", icon: <Mono letter="H" bg="#7c3aed" />, excerpt: "Issues, cycles and the Forge sync. Nobody uses the roadmap view." },
  { title: "Ticketry plans", site: "ticketry.example.com", icon: <Mono letter="K" bg="#c2410c" />, excerpt: "Standard: $7.25 per seat per month." },
  { title: "Tidyboard - Team plan", site: "tidyboard.example.com", icon: <Mono letter="D" bg="#27272a" />, excerpt: "Team: $6.99 per seat. Git integrations on Business and up." },
  { title: "PR #42 - tracker comparison chart", site: "Forge", icon: <Mono letter="F" bg="#1f2937" />, excerpt: "Adds the comparison chart for Tasklane, Ticketry and Tidyboard." },
];

const TEXT = `**Tasklane** is the best fit: it covers what the team uses every day and stays under the $9 cap [1, 3].

- Price: Basic is $8 per seat, $0.75 more than Ticketry Standard [2, 4].
- Fit: issues, cycles and the Forge sync are what people asked for in #pricing [3].
- Cheaper option: Tidyboard is $6.99, but it has no Forge sync on the Team plan [5].

The comparison chart is ready in PR #42 if you want to share it [6].`;

const SUGGESTIONS = ["Compare Tasklane and Ticketry for a 40-person team", "Draft the announcement for #general"];

const LABELS = ["Searched Pagebook, Huddle and the web", "Read 6 sources", "Wrote the answer"];
const stepsAt = (active: number): AnswerStep[] => LABELS.map((label, i) => ({ label, state: i < active ? "done" : i === active ? "active" : "pending" }));

const WPS = 42;
const STREAM_MS = Math.ceil((TEXT.split(/\s+/).length / WPS) * 1000) + 300;

export default function AiAnswerExample() {
  const [card, setCard] = useState(true);
  const [status, setStatus] = useState<AnswerStatus>("thinking");
  const [step, setStep] = useState(0);
  const [text, setText] = useState("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const run = useCallback(() => {
    clear();
    setStatus("thinking");
    setText("");
    setStep(0);
    const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
    at(700, () => setStep(1));
    at(1400, () => {
      setStep(2);
      setStatus("streaming");
      setText(TEXT);
    });
    at(1400 + STREAM_MS, () => {
      setStep(3);
      setStatus("done");
    });
  }, []);
  useEffect(() => {
    // The simulation starts on mount, like a live product.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    run();
    return clear;
  }, [run]);

  const stop = () => {
    clear();
    setStep(3);
    setStatus("stopped");
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[640px]">
        <AiAnswer
          question="Which tracker should we pick for the team?"
          sources={SOURCES}
          steps={stepsAt(step)}
          text={text}
          status={status}
          wordsPerSecond={WPS}
          card={card}
          suggestions={SUGGESTIONS}
          onSuggestion={run}
          onRegenerate={run}
          onStop={stop}
          meta={status === "done" ? "Answered in 4.9s" : undefined}
        />
      </div>
      <ExamplePanel>
        <div className="flex items-center justify-between gap-2">
          <Button variant="secondary" size="sm" aria-pressed={card} icon={card ? <Check /> : undefined} className={card ? PRESSED : UNPRESSED} onClick={() => setCard((c) => !c)}>
            Card
          </Button>
          <Button variant="secondary" size="sm" onClick={run}>
            Ask again
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
