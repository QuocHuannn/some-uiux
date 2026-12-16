"use client";

import { useRef, useState } from "react";
import { CodeReview, type ReviewFile, type ReviewThread } from "@/components/ui/some-uiux/code-review/code-review";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your git provider";

/** A two-file theme change, mapped from your provider's hunks: one CSS file and one JSON file. */
const FILES: ReviewFile[] = [
  {
    id: "tokens",
    path: "packages/theme/src/tokens/very/deeply/nested/folder/structure/colors.css",
    status: "modified",
    language: "css",
    lines: [
      { id: "a0", kind: "hunk", text: ":root {", oldStart: 8, newStart: 8 },
      { id: "a1", kind: "ctx", text: "  --surface: #ffffff;" },
      { id: "a2", kind: "del", text: "  --accent: #2f6fdb;" },
      { id: "a3", kind: "add", text: "  --accent: #2563c9;" },
      { id: "a4", kind: "add", text: "  --accent-hover: #1d4fa3;" },
      { id: "a5", kind: "ctx", text: "  --radius: 10px;" },
      { id: "a6", kind: "ctx", text: "}" },
    ],
  },
  {
    id: "pkg",
    path: "packages/theme/package.json",
    status: "modified",
    language: "json",
    lines: [
      { id: "b0", kind: "hunk", text: "", oldStart: 2, newStart: 2 },
      { id: "b1", kind: "ctx", text: '  "name": "@acme-kit/theme",' },
      { id: "b2", kind: "del", text: '  "version": "4.1.0",' },
      { id: "b3", kind: "add", text: '  "version": "4.2.0",' },
      { id: "b4", kind: "ctx", text: '  "type": "module",' },
    ],
  },
];

const THREADS: ReviewThread[] = [
  {
    id: "x1",
    fileId: "tokens",
    lineId: "a4",
    label: "Line 10",
    comments: [{ id: "k1", author: { name: "Yusuf Demir" }, at: "yesterday", body: "Pressed states use this too. Add an active token while we are here?" }],
    suggestion: { replaces: ["a4"], lines: ["  --accent-hover: #1d4fa3;", "  --accent-active: #173f82;"] },
  },
];

function later(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

export default function YourGitProviderExample() {
  const [result, setResult] = useState("fails");
  const resultRef = useRef(result);
  const [log, setLog] = useState("Nothing sent yet");
  return (
    <>
      <CodeReview
        className="mx-auto"
        pullRequest={{ title: "Darken the accent for contrast on white", number: 88, author: { name: "Mei-Ling Arcturus-Valdés" }, head: "mei/accent-contrast-pass-for-buttons-and-links", base: "release/4.x", commits: 1, opened: "yesterday" }}
        files={FILES}
        threads={THREADS}
        reviewer={{ name: "Ravi Iyer" }}
        onCommentAdd={(t) => setLog(`onCommentAdd: ${t.label}`)}
        onSuggestionApply={(t, lines) => setLog(`onSuggestionApply: ${t.id}, ${lines.length} lines`)}
        onResolvedChange={(id, on) => setLog(`onResolvedChange: ${id} ${on}`)}
        onViewedChange={(id, on) => setLog(`onViewedChange: ${id} ${on}`)}
        onSubmit={async ({ verdict, comments }, signal) => {
          setLog(`onSubmit: ${verdict}, ${comments.length} comments`);
          await later(900, signal);
          if (resultRef.current === "fails") throw new Error("The provider rejected the review: the branch was pushed to after you started. Reload the diff and try again.");
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Submit">
            <SegmentedControl
              size="sm"
              aria-label="Submit"
              value={result}
              onValueChange={(v) => {
                resultRef.current = v;
                setResult(v);
              }}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Callbacks">
            <span className="truncate font-mono text-xs text-muted-foreground">{log}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
