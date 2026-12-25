"use client";

import { useRef, useState } from "react";
import { CommandMenu, CommandMenuTrigger, type CommandAsk, type CommandItem } from "@/components/ui/some-uiux/command-menu/command-menu";

export const title = "Ask and answer";

const noop = () => undefined;
const ITEMS: CommandItem[] = [
  { id: "roast", label: "Log a roast", group: "Roastery", shortcut: ["R"], onSelect: noop },
  { id: "batches", label: "Batches on the shelf", group: "Roastery", meta: "/batches", onSelect: noop },
  { id: "green", label: "Green coffee stock", group: "Roastery", meta: "/green", onSelect: noop },
  { id: "orders", label: "Café orders", group: "Roastery", meta: "/orders", onSelect: noop },
  { id: "handbook", label: "Handbook", group: "Roastery", meta: "/handbook", onSelect: noop },
];

/** Resolves after `ms`, or rejects at once when the reader leaves. */
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(signal.reason);
    });
  });

export default function AskAndAnswerExample() {
  const [open, setOpen] = useState(false);
  const labelTries = useRef(0);

  // A stand-in for your model: it reads two pages of the handbook, then writes. Swap in a fetch with `signal`.
  const ask: CommandAsk = {
    questions: ["Which batch should go out first?", "How long does a dark roast keep?"],
    onAsk: async (question, { signal, write, cite }) => {
      const stream = async (text: string) => {
        for (const word of text.match(/\S+\s*/g) ?? []) {
          await wait(28, signal);
          write(word);
        }
      };
      await wait(500, signal);
      if (/first|shelf|batch|ship/i.test(question)) {
        const log = cite({ title: "Roast log, week 51", site: "Roastery", url: "https://example.com/roast-log" });
        const guide = cite({ title: "Resting and shelf life", site: "Handbook", url: "https://example.com/handbook/shelf-life" });
        await wait(700, signal);
        await stream(
          `**Batch 118**, the washed Huila. It was roasted on December 14 [${log}], and a light roast is at its best from day 7 to day 21 [${guide}], so it has until January 4.\n\nBatch 121 is darker and newer. It can rest until Monday.`,
        );
        return {
          steps: [
            { id: "shelf", label: "Move batch 118 to the front of the shelf", run: async (s) => (await wait(700, s), "Batch 118 is at the front of the shelf") },
            {
              id: "label",
              label: "Print its best-before labels",
              description: "24 bags, January 4",
              run: async (s) => {
                await wait(700, s);
                if (labelTries.current++ === 0) throw new Error("The label printer is out of paper.");
                return "24 labels printed";
              },
            },
          ],
        };
      }
      if (/long|keep|dark|fresh/i.test(question)) {
        const guide = cite({ title: "Resting and shelf life", site: "Handbook", url: "https://example.com/handbook/shelf-life" });
        await wait(700, signal);
        await stream(`A dark roast is best between **day 4 and day 14** and should not be sold after day 30 [${guide}]. Opened bags keep a week:\n\n- press the air out and close the clip\n- keep them away from the grinder's warmth\n- never put them in the fridge`);
        return;
      }
      await wait(500, signal);
      await stream("The handbook and the roast log say nothing about that. Try asking about a batch, or how long a roast keeps.");
    },
  };

  return (
    <div className="flex flex-col items-center gap-3 py-10">
      <CommandMenuTrigger className="w-[290px] text-[12.5px]" label="Search or ask the handbook…" hotkey="mod+j" onClick={() => setOpen(true)} />
      <p className="max-w-[36ch] text-center text-[12.5px] text-muted-foreground">Type a question and press Tab. Escape goes back to the search.</p>
      <CommandMenu items={ITEMS} open={open} onOpenChange={setOpen} hotkey="mod+j" placeholder="Search or ask…" ask={ask} />
    </div>
  );
}
