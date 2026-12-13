"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ThinkingState, type ThinkingSource, type ThinkingStatus, type ThinkingStep } from "@/components/ui/some-uiux/thinking-state/thinking-state";
import { AiAnswer, type AnswerSource, type AnswerStatus } from "@/components/ui/some-uiux/ai-answer/ai-answer";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Thinking State";
export const flush = true;

const src = (title: string, host: string, icon?: ThinkingSource["icon"]): ThinkingSource => ({ title, url: `https://${host}`, icon });
const BENCH = src("SaaS churn benchmarks by segment, 2026", "saasbench.example");
const CHURNLAB = src("What is a good churn rate for B2B SaaS?", "churnlab.example");
const SEARCH_SOURCES = [BENCH, CHURNLAB, src("Subscription retention report: Q3", "subscriptionfacts.example"), src("saas-metrics/churn", "forge.example", toolIcon("Forge")), src("Churn benchmarks", "billingnotes.example")];

/** The steps as they arrive, with the second each one starts at. The run ends at END. */
const PLAN: (Omit<ThinkingStep, "status" | "startedAt" | "endedAt"> & { at: number })[] = [
  { at: 0, id: "s1", kind: "think", title: "Working out what to compare" },
  { at: 1.8, id: "s2", kind: "search", title: "Searching for B2B SaaS churn benchmarks", detail: "5 results", sources: SEARCH_SOURCES },
  { at: 4.6, id: "s3", kind: "read", title: "Reading 2 pages", detail: "SMB plans churn 2–4% a month; mid-market 1–2%.", sources: [BENCH, CHURNLAB] },
  { at: 6.4, id: "s4", kind: "tool", tool: "Main DB", title: "Querying Main DB", detail: "3 rows · 2.9% monthly logo churn in Q3" },
];
const END = 8.2;

const REASONING =
  "The user wants Q3 churn compared with benchmarks. I need two numbers: our own logo churn for Q3 from the subscriptions table, and a fair benchmark for B2B SaaS at our price point. The public reports disagree a bit, so I'll take the range from two of them and say which segment it applies to. Our query gives 2.9% monthly logo churn, which sits inside the 2–4% band for SMB plans, but above the mid-market range.";

const ANSWER_SOURCES: AnswerSource[] = [
  { title: "SaaS churn benchmarks by segment, 2026", site: "saasbench.example", excerpt: "SMB plans churn 2–4% a month." },
  { title: "What is a good churn rate for B2B SaaS?", site: "churnlab.example", excerpt: "Mid-market tools report 1–2% monthly churn." },
  { title: "Subscription retention report: Q3", site: "subscriptionfacts.example", excerpt: "Most churn happens in the first 60 days." },
  { title: "Q3 logo churn, subscriptions table", site: "Main DB", icon: toolIcon("Main DB"), excerpt: "2.9% monthly logo churn in Q3." },
  { title: "Churn benchmarks: annual vs monthly", site: "billingnotes.example", excerpt: "Annual plans churn at less than half the monthly rate." },
];

const ANSWER = `Our Q3 monthly logo churn was 2.9% [4]. For SMB plans that is inside the usual 2–4% band [1], but it is above the 1–2% that mid-market tools report [2].

- Most of the churn came in the first 60 days [3].
- Annual plans churned at less than half the monthly rate [5].`;

function useRun() {
  const [t, setT] = useState(0);
  const [start, setStart] = useState(0);
  const [stopped, setStopped] = useState(false);
  const raf = useRef(0);
  const replay = useCallback(() => {
    cancelAnimationFrame(raf.current);
    const s = Date.now();
    setStart(s);
    setStopped(false);
    setT(0);
    const tick = () => {
      const now = (Date.now() - s) / 1000;
      setT(now);
      if (now < END + 4) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, []);
  useEffect(() => {
    // The simulation starts on mount, like a live product.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    replay();
    return () => cancelAnimationFrame(raf.current);
  }, [replay]);
  const stop = () => {
    cancelAnimationFrame(raf.current);
    setStopped(true);
  };
  const status: ThinkingStatus = stopped && t < END ? "stopped" : t >= END ? "done" : "thinking";
  const end = Math.min(t, END);
  const steps: ThinkingStep[] = PLAN.filter((p) => p.at <= end).map(({ at, ...p }, i, arr) => {
    const next = arr[i + 1]?.at ?? (status === "thinking" ? undefined : end);
    const running = next === undefined;
    return { ...p, detail: running ? undefined : p.detail, sources: running ? undefined : p.sources, startedAt: start + at * 1000, endedAt: running ? undefined : start + next * 1000, status: running ? "running" : "done" };
  });
  const reasoning = REASONING.slice(0, Math.floor(Math.max(0, end - 0.3) * 70));
  return { t, start, status, steps, reasoning, replay, stop, busy: !stopped && t < END + 3 };
}

export default function ThinkingStateExample() {
  const run = useRun();
  const ended = run.status !== "thinking";
  const endedAt = ended ? run.start + Math.min(run.t, END) * 1000 : undefined;
  const answerStatus: AnswerStatus = run.status === "stopped" ? "stopped" : run.status === "thinking" ? "thinking" : run.busy ? "streaming" : "done";

  return (
    <>
      <div className="mx-auto flex w-full max-w-[608px] flex-col gap-8 px-4 py-10">
        <ThinkingState steps={run.steps} status={run.status} startedAt={run.start} endedAt={endedAt} reasoning={run.reasoning} />
        <div className="rounded-2xl border bg-card px-5 py-4">
          <ThinkingState variant="compact" steps={run.steps} status={run.status} startedAt={run.start} endedAt={endedAt} />
          <AiAnswer
            card={false}
            className="mt-3"
            question="How does our Q3 churn compare with benchmarks?"
            sources={answerStatus === "thinking" ? [] : ANSWER_SOURCES}
            text={answerStatus === "thinking" ? "" : ANSWER}
            status={answerStatus}
            onStop={run.stop}
            onRegenerate={run.replay}
          />
        </div>
      </div>
      <ExamplePanel>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={run.stop} disabled={!run.busy}>
            Stop
          </Button>
          <Button variant="secondary" size="sm" onClick={run.replay}>
            Replay
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
