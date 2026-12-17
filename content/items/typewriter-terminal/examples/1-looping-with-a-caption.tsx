"use client";

import { TypewriterTerminal, type TerminalCommand } from "@/components/ui/some-uiux/typewriter-terminal/typewriter-terminal";

export const title = "Looping, with a caption";
export const flush = true;

// A database migration that fails on the first try, then goes through.
const SESSION: TerminalCommand[] = [
  {
    input: 'tern migrate up --env staging',
    output: [
      { task: "Locking the schema table", result: "0.2s", seconds: 0.5 },
      { text: "0007_split_address.sql: column \"zip\" already exists", tone: "danger", after: 0.3 },
      { text: "Rolled back. Nothing changed.", tone: "muted" },
    ],
    rest: 1,
  },
  {
    input: "tern migrate up --env staging --skip-existing",
    output: [
      { task: "Locking the schema table", result: "0.2s", seconds: 0.5 },
      { bar: "Applying 3 migrations", seconds: 1.5 },
      { text: "Schema at version 0009", tone: "success" },
    ],
  },
];

export default function LoopingExample() {
  return (
    <div className="mx-auto w-full max-w-[560px] px-4 py-10 sm:py-14">
      <TypewriterTerminal script={SESSION} title="staging" prompt="$" lines={7} loop speed={1.2} caption="A simulated session: tern is a made-up migration tool." />
    </div>
  );
}
