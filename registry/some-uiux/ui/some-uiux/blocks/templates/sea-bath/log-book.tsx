"use client";
/** @registry part-of="template-sea-bath" */
/* The book by the door: what people wrote after they came out, and a line of your own. */
import { useRef, useState, type FormEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { MoodSlider } from "@/components/ui/some-uiux/mood-slider/mood-slider";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { H2 } from "./booking";
import type { LogEntry } from "./sea-bath-data";

export interface LogBookProps {
  moods: string[];
  entries: LogEntry[];
  /** "Fri 1 Jan", for a new line. */
  today: string;
  /** Reject to keep what was typed. */
  onWrite: (e: LogEntry) => Promise<void>;
}

export function LogBook({ moods, entries, today, onWrite }: LogBookProps) {
  const [mine, setMine] = useState<LogEntry[]>([]);
  const [mood, setMood] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "short" | "busy" | "failed" | "done">("idle");
  const form = useRef<HTMLFormElement>(null);
  // One that has come back from the server with the others is not there twice.
  const all = [...mine.filter((m) => !entries.some((e) => e.id === m.id)), ...entries];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state === "busy") return;
    if (mood === null || !name.trim()) {
      setState("short");
      form.current?.querySelector<HTMLElement>(mood === null ? 'input[type="range"]' : '[name="swimmer"]')?.focus();
      return;
    }
    const entry: LogEntry = { id: `own-${Date.now().toString(36)}`, name: name.trim(), when: today, mood, text: text.trim() };
    setState("busy");
    try {
      await onWrite(entry);
      setMine((m) => [entry, ...m]);
      setMood(null);
      setText("");
      setState("done");
    } catch {
      setState("failed");
    }
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-12 @min-[60rem]/bath:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="min-w-0">
        <h2 className={H2}>The book by the door</h2>
        {all.length ? (
          <ul className="mt-7 border-b border-border">
            {all.map((e) => (
              <li key={e.id} className={cn("grid gap-x-8 gap-y-1 border-t border-border py-5 @min-[44rem]/bath:grid-cols-[11rem_minmax(0,1fr)]", mine.includes(e) && "su-bath-in")}>
                <p className="text-[15px] leading-snug">
                  <span className="font-semibold wrap-anywhere">{e.name}</span>
                  <span className="block text-muted-foreground">{e.when}</span>
                </p>
                <p className="text-[18px] leading-relaxed wrap-anywhere">
                  <span className="font-semibold">{moods[e.mood]}.</span> {e.text}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-7 border-y border-border py-8 text-[18px]">A new book, and nobody has been brave enough to go first.</p>
        )}
      </div>
      <form ref={form} noValidate onSubmit={submit} className="h-fit w-full max-w-[25rem] min-w-0">
        <MoodSlider
          label="Been in? How was the water?"
          moods={moods}
          value={mood}
          onValueChange={(m) => {
            setMood(m);
            setState((x) => (x === "busy" ? x : "idle"));
          }}
        />
        <div className="mt-5 grid gap-2">
          <FormField label="Your name" error={state === "short" && !name.trim() && mood !== null ? "Any name will do." : undefined} reserve>
            <Input size="lg" name="swimmer" autoComplete="given-name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField label="A line for the book" optional maxLength={160}>
            <Textarea minRows={2} autosize value={text} onChange={(e) => setText(e.target.value.slice(0, 160))} />
          </FormField>
        </div>
        <Button type="submit" size="lg" loading={state === "busy"} className="mt-3 w-full">
          Write it in
        </Button>
        <p role="status" className={cn("mt-3 min-h-6 text-[15px] leading-6", state === "failed" || state === "short" ? "font-medium text-destructive" : "text-muted-foreground")}>
          {state === "done" ? "It’s in the book." : state === "failed" ? "The ink didn’t take. Your words are still here: try again." : state === "short" && mood === null ? "Pull the smile first." : ""}
        </p>
      </form>
    </div>
  );
}
