"use client";

import { useEffect, useRef, useState } from "react";
import { ContextTreemap, type ContextSegment, type ContextTile } from "@/components/ui/some-uiux/context-treemap/context-treemap";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Context Treemap";

const k = (n: number) => Math.round(n * 1000);

const TURNS = [
  { id: "turn-1", label: "Turn 1", tokens: k(4.2) },
  { id: "turn-2", label: "Turn 2", tokens: k(9.6), detail: "Read the session code" },
  { id: "turn-3", label: "Turn 3", tokens: k(7.1) },
  { id: "turn-4", label: "Turn 4", tokens: k(12.4), detail: "First fix, two tests failed" },
  { id: "turn-5", label: "Turn 5", tokens: k(8.3), detail: "Second fix" },
  { id: "turn-6", label: "Turn 6", tokens: k(5.8) },
];
const START: ContextSegment[] = [
  { id: "system", label: "System prompt", tokens: k(4.2), kind: "system" },
  { id: "tools", label: "Tools", tokens: k(9.8), kind: "tools", detail: "read_file, edit_file, run_tests, search_code, web_search" },
  { id: "memory", label: "Memory", tokens: k(2), kind: "other" },
  { id: "history", label: "Conversation", tokens: 0, kind: "history", parts: TURNS },
  {
    id: "files",
    label: "Files",
    tokens: 0,
    kind: "files",
    parts: [
      { id: "f-session", label: "session.ts", tokens: k(11.8), detail: "src/auth/session.ts" },
      { id: "f-token", label: "token.ts", tokens: k(7.4), detail: "src/auth/token.ts" },
      { id: "f-test", label: "session.test.ts", tokens: k(6.9), detail: "tests/auth/session.test.ts" },
      { id: "f-readme", label: "README.md", tokens: k(3.2) },
      { id: "f-config", label: "config.ts", tokens: k(2.2) },
    ],
  },
  {
    id: "results",
    label: "Tool results",
    tokens: 0,
    kind: "other",
    parts: [
      { id: "r-tests", label: "run_tests", tokens: k(13.2), detail: "142 passed, 2 failed" },
      { id: "r-search", label: "search_code", tokens: k(4.6), detail: "18 matches for refreshToken" },
    ],
  },
  { id: "reserve", label: "Output reserve", tokens: k(16), kind: "output" },
];

const NEW_TURNS = [11.1, 8.7, 13.4, 6.2, 9.9];
const NEW_FILES: [string, number, string][] = [
  ["refresh.ts", 8.2, "src/auth/refresh.ts"],
  ["retry.ts", 5.1, "src/net/retry.ts"],
  ["types.ts", 6.4, "src/types.ts"],
  ["db.ts", 7.7, "src/db.ts"],
];

export default function ContextTreemapExample() {
  const [segments, setSegments] = useState(START);
  const [before, setBefore] = useState<ContextSegment[] | undefined>();
  const [compacting, setCompacting] = useState(false);
  const [opened, setOpened] = useState<ContextTile | null>(null);
  const turns = useRef(0);
  const files = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const edit = (id: string, f: (s: ContextSegment) => ContextSegment) => setSegments((all) => all.map((s) => (s.id === id ? f(s) : s)));
  const addTurn = () => {
    setBefore(undefined);
    edit("history", (s) => {
      const n = (s.parts?.length ?? 0) + 1;
      return { ...s, parts: [...(s.parts ?? []), { id: `turn-${n}`, label: `Turn ${n}`, tokens: k(NEW_TURNS[turns.current++ % NEW_TURNS.length]!) }] };
    });
  };
  const readFile = () => {
    setBefore(undefined);
    const [label, t, detail] = NEW_FILES[files.current++ % NEW_FILES.length]!;
    edit("files", (s) => ({ ...s, parts: [...(s.parts ?? []), { id: `f-${label}-${files.current}`, label, tokens: k(t), detail }] }));
  };
  const compact = () => {
    setCompacting(true);
    timer.current = setTimeout(() => {
      setBefore(segments);
      setSegments((all) =>
        all.map((s) => {
          if (s.id !== "history" || !s.parts || s.parts.length <= 2) return s;
          const old = s.parts.slice(0, -2);
          const sum = old.reduce((n, p) => n + p.tokens, 0);
          return { ...s, parts: [{ id: "summary", label: "Summary", tokens: Math.round(sum * 0.16), summaryOf: old.map((p) => p.id) }, ...s.parts.slice(-2)] };
        }),
      );
      setCompacting(false);
    }, 1200);
  };
  const reset = () => {
    if (timer.current) clearTimeout(timer.current);
    turns.current = 0;
    files.current = 0;
    setCompacting(false);
    setBefore(undefined);
    setSegments(START);
    setOpened(null);
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[860px] flex-col gap-3 py-2">
        <ContextTreemap segments={segments} before={before} limit={200_000} model="Atlas 5" compacting={compacting} onCompact={compact} onOpen={setOpened} />
        <p className="text-[12.5px] text-muted-foreground" aria-live="polite">
          {opened ? `Opened ${opened.label}${opened.detail ? `: ${opened.detail}` : ""}.` : "Click a tile to open it. Compact keeps the last two turns and folds the rest into a summary."}
        </p>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={addTurn}>
              Add a turn
            </Button>
            <Button variant="secondary" size="sm" onClick={readFile}>
              Read a file
            </Button>
            <Button variant="secondary" size="sm" onClick={reset}>
              Reset
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
