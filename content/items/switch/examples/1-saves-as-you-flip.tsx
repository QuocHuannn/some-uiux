"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Switch } from "@/components/ui/some-uiux/switch";

export const title = "Saves as you flip";
export const flush = true;

const SETTINGS = [
  { id: "timetable", name: "New timetable", note: "An email when next month’s classes open." },
  { id: "reminders", name: "Class reminders", note: "A text two hours before a class you booked." },
  { id: "waiting", name: "Waiting list", note: "Take a free place for me as soon as one opens." },
];
type Row = { on: boolean; state: "idle" | "saving" | "saved" | "failed" };
const START: Record<string, boolean> = { timetable: true, reminders: true, waiting: false };

export default function SavesAsYouFlipExample() {
  const [rows, setRows] = useState<Record<string, Row>>(() => Object.fromEntries(SETTINGS.map((s) => [s.id, { on: START[s.id]!, state: "idle" }])));
  const [said, setSaid] = useState("");
  const wanted = useRef({ ...START });
  const saved = useRef({ ...START });
  const busy = useRef(new Set<string>());
  const refused = useRef(false);

  // Stands in for your API. The waiting list is refused once, so you can see the way back.
  const save = async (id: string) => {
    await new Promise((r) => setTimeout(r, 1100));
    if (id === "waiting" && !refused.current) {
      refused.current = true;
      throw new Error("refused");
    }
  };

  // The switch moves at once and stays usable. One request per setting runs at a time, and the last flip wins.
  const flip = async (id: string, on: boolean) => {
    wanted.current[id] = on;
    setRows((r) => ({ ...r, [id]: { on, state: "saving" } }));
    setSaid("");
    if (busy.current.has(id)) return;
    busy.current.add(id);
    let failed = false;
    while (wanted.current[id] !== saved.current[id]) {
      const next = wanted.current[id]!;
      try {
        await save(id);
        saved.current[id] = next;
      } catch {
        // Flipped again while this was in flight: that newer wish decides, so there is nothing to report.
        if (wanted.current[id] === next) {
          wanted.current[id] = saved.current[id]!;
          failed = true;
        }
      }
    }
    busy.current.delete(id);
    const now = saved.current[id]!;
    setRows((r) => ({ ...r, [id]: { on: now, state: failed ? "failed" : "saved" } }));
    const name = SETTINGS.find((s) => s.id === id)!.name;
    setSaid(failed ? `${name} could not be saved. It is still ${now ? "on" : "off"}.` : `${name} saved.`);
  };

  return (
    <div className="mx-auto w-full max-w-lg p-3 sm:py-8">
      <h3 className="text-[15px] font-semibold tracking-tight">What the studio may send you</h3>
      <ul className="mt-3 divide-y rounded-2xl border bg-card">
        {SETTINGS.map((s) => {
          const row = rows[s.id]!;
          return (
            <li key={s.id} className="px-4 py-3.5">
              <div className="flex items-start gap-4">
                {/* The label is the name alone; the note is read after it, as the description. */}
                <div className="min-w-0 flex-1 text-[13.5px]">
                  <label htmlFor={`studio-${s.id}`} className="block cursor-pointer">
                    <span className="font-medium">{s.name}</span>
                    <span aria-hidden="true" className="ml-2 text-[12px] text-muted-foreground">
                      {row.state === "saving" ? "Saving…" : row.state === "saved" ? "Saved" : ""}
                    </span>
                  </label>
                  <p id={`studio-${s.id}-note`} className="mt-0.5 text-[13px] text-muted-foreground">
                    {s.note}
                  </p>
                </div>
                <Switch id={`studio-${s.id}`} aria-describedby={`studio-${s.id}-note`} checked={row.on} onCheckedChange={(on) => void flip(s.id, on)} />
              </div>
              {row.state === "failed" && (
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px]">
                  <p className="text-red-700 dark:text-red-300">We could not save this, so it is still {row.on ? "on" : "off"}.</p>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      // This button goes away with the message: hand focus back to the switch it speaks for.
                      document.getElementById(`studio-${s.id}`)?.focus();
                      void flip(s.id, !row.on);
                    }}
                  >
                    Try again
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}
