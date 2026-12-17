"use client";

import { TypewriterTerminal, type TerminalCommand } from "@/components/ui/some-uiux/typewriter-terminal/typewriter-terminal";

export const title = "Typewriter Terminal";
export const flush = true;

// A made-up static site tool, from an empty folder to a preview link.
const SESSION: TerminalCommand[] = [
  {
    input: "kiln new field-notes --template journal",
    output: [
      { task: "Copying the journal template", result: "0.6s", seconds: 0.7 },
      { task: "Writing kiln.toml", result: "0.1s", seconds: 0.3 },
      { text: "14 files in ./field-notes", tone: "muted" },
    ],
  },
  {
    input: "cd field-notes && kiln add search",
    cwd: "~/field-notes",
    output: [
      { bar: "Fetching the search plugin", seconds: 1.8 },
      { text: "2 pages have no summary, so search shows their first line", tone: "warning", after: 0.25 },
    ],
  },
  {
    input: "kiln build",
    output: [
      { task: "Rendering 48 pages", result: "1.3s", seconds: 1.3 },
      { task: "Resizing 23 photos", result: "0.9s", seconds: 0.9 },
      { text: "Built ./public, 3.1 MB", tone: "muted" },
    ],
  },
  {
    input: "kiln deploy --preview",
    output: [
      { bar: "Uploading 61 files", seconds: 1.4 },
      { text: "Preview at https://field-notes-4f2a.kiln.example", tone: "success", after: 0.2 },
    ],
    rest: 0.4,
  },
];

export default function TypewriterTerminalExample() {
  return (
    <div className="mx-auto w-full max-w-[620px] px-4 py-10 sm:py-14">
      <TypewriterTerminal script={SESSION} title="field-notes" />
    </div>
  );
}
