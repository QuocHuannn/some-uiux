"use client";
/** @registry part-of="template-forum" */
/* Asking: while the title is typed, the machine shows what it was for the people who asked the same before. */
import { useDeferredValue, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { newId, readQuery, search, tally, type Thread } from "./forum-utils";
import { Machine } from "./machine";
import { DISPLAY, LINK, ON_WALL, PartLabel, verdict, WRAP, type Ctx } from "./shared";
import { useFocusAfter } from "./use-kept";

export interface AskDraft {
  title: string;
  when: string;
  tried: string;
  /** null until it is changed: then the reader's own machine is filled in. */
  machine: string | null;
  guess: string;
}
export const EMPTY_ASK: AskDraft = { title: "", when: "", tried: "", machine: null, guess: "" };

export function AskPage({ ctx, header, draft, kept, onDraft, onAsked }: { ctx: Ctx; header: ReactNode; draft: AskDraft; kept: boolean; onDraft: (next: AskDraft | ((old: AskDraft) => AskDraft)) => void; onAsked: (t: Thread) => void }) {
  const { forum, me } = ctx;
  const form = useRef<HTMLFormElement>(null);
  const focusAfter = useFocusAfter();
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const [cleared, setCleared] = useState<AskDraft | null>(null);
  const title = useDeferredValue(draft.title);
  const { found, some } = useMemo(() => search(forum.threads, readQuery(title, forum.words)), [title, forum]);
  const same = title.trim().length > 2 ? found.filter((f) => f.asked) : [];
  const counts = new Map(tally(same.map((f) => f.thread), forum.parts).map((x) => [x.part.id, x.count]));
  const machine = draft.machine ?? me.machine ?? "";
  const wrong = {
    title: draft.title.trim().length < 10 ? "Say what it does, in a few words somebody else would search for" : undefined,
    when: draft.when.trim().length < 15 ? "When does it happen? Cold, hot, uphill, always?" : undefined,
  };
  const errors: Partial<typeof wrong> = tried ? wrong : {};
  const set = (part: Partial<AskDraft>) => {
    onDraft((d) => ({ ...d, ...part }));
    setCleared(null);
  };
  const dirty = !!(draft.title || draft.when || draft.tried || draft.guess);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setRefused(null);
    const field = wrong.title ? "title" : wrong.when ? "when" : null;
    if (field) return form.current?.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();
    const at = new Date(ctx.now ?? Date.now()).toISOString();
    const body = [draft.when.trim(), draft.tried.trim() && `Already tried: ${draft.tried.trim()}`, machine.trim() && `Mine: ${machine.trim()}.`.replace(/\.\.$/, ".")].filter(Boolean).join("\n\n");
    const thread: Thread = { id: newId("q"), title: draft.title.trim(), guess: draft.guess || undefined, followers: [me.id], posts: [{ id: newId("p"), by: me.id, at, body }] };
    setBusy(true);
    try {
      await ctx.save({ kind: "ask", thread });
      onAsked(thread);
    } catch (err) {
      setRefused(err instanceof Error && err.message ? err.message : "It didn’t send. Everything you wrote is still here.");
      setBusy(false);
    }
  };

  return (
    <>
      <div className="bg-(--wall) text-(--wall-ink)">
        {header}
        <div className={cn(WRAP, "pt-3 pb-8")}>
          <a href="#" className={cn(LINK, ON_WALL, "text-[15px]")}>
            Back to the search
          </a>
          <h1 tabIndex={-1} className={cn(DISPLAY, "mt-3 text-[36px] leading-[1.02] outline-none @min-[44rem]/forum:text-[52px]")}>
            Ask a question
          </h1>
          <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed">{forum.askHint}</p>
        </div>
      </div>
      <main className={cn(WRAP, "pt-8 pb-16")}>
        <form ref={form} noValidate onSubmit={submit} className="grid gap-x-14 gap-y-4 @min-[60rem]/forum:grid-cols-[minmax(0,1fr)_27rem] @min-[60rem]/forum:grid-rows-[auto_1fr]">
          <FormField label="What is it doing?" required error={errors.title} hint="This is the title. What it does, not what you think it is.">
            <Input size="lg" name="title" autoComplete="off" value={draft.title} onChange={(e) => set({ title: e.target.value })} />
          </FormField>
          <section aria-label="Asked before" className="h-fit overflow-hidden rounded-[min(12px,calc(var(--radius,1rem)*99))] bg-(--wall) text-(--wall-ink) @min-[60rem]/forum:col-start-2 @min-[60rem]/forum:row-span-2 @min-[60rem]/forum:row-start-1">
            <Machine drawing={ctx.drawing} parts={forum.parts} counts={counts} lit={same.length ? [...counts.keys()] : []} className={cn("mx-3 mt-3", !same.length && "hidden @min-[60rem]/forum:block")} />
            <div className="px-4 pt-3 pb-4">
              <p role="status" className="text-[16px] leading-relaxed">
                {same.length ? <>{some && "Something like it: "}{verdict(same, ctx)}</> : title.trim().length > 9 ? "Nobody has asked this before. Good that you do." : "Type what it does, and this shows what it was for the others."}
              </p>
              {same.length > 0 && (
                <ul className="mt-2">
                  {same.slice(0, 4).map((f) => (
                    <li key={f.thread.id} className="border-t border-(--ghost-soft) py-2.5 text-[15.500px] leading-snug">
                      <a href={`#${f.thread.id}`} className={cn(LINK, ON_WALL)}>
                        {f.thread.title}
                      </a>{" "}
                      {f.thread.answer ? <PartLabel ctx={ctx} part={f.thread.answer.part} className="ms-1 text-[13px]" /> : "Still open."}
                    </li>
                  ))}
                </ul>
              )}
              {same.length > 0 && <p className="mt-1 text-[14.500px] text-(--wall-soft)">Go and look: what you’ve written stays here.</p>}
            </div>
          </section>
          <div className="grid content-start gap-4">
            <FormField label="When does it do that?" required error={errors.when} hint="After how long, on which road, in what weather, and what makes it better or worse.">
              <Textarea name="when" autosize minRows={4} maxRows={12} value={draft.when} onChange={(e) => set({ when: e.target.value })} className="text-[16px]" />
            </FormField>
            <FormField label="What have you tried?" optional hint="So that nobody tells you to do it again.">
              <Textarea name="tried" autosize minRows={2} maxRows={8} value={draft.tried} onChange={(e) => set({ tried: e.target.value })} className="text-[16px]" />
            </FormField>
            <div className="grid gap-4 @min-[36rem]/forum:grid-cols-2">
              <FormField label="Yours" hint={forum.machineHint}>
                <Input size="lg" name="machine" value={machine} onChange={(e) => set({ machine: e.target.value })} />
              </FormField>
              <FormField label="What do you suspect?" optional>
                <Select size="lg" name="guess" value={draft.guess} options={[{ value: "", label: "No idea" }, ...forum.parts.map((p) => ({ value: p.id, label: p.name }))]} onChange={(e) => set({ guess: e.target.value })} />
              </FormField>
            </div>
            {refused && (
              <p role="alert" className="text-[15px] font-medium text-(--alarm)">
                {refused}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Button type="submit" size="lg" loading={busy}>
                Post the question
              </Button>
              {dirty && !busy && (
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => {
                    setCleared(draft);
                    onDraft(EMPTY_ASK);
                    setTried(false);
                    focusAfter(() => form.current?.querySelector<HTMLElement>("[data-back]"));
                  }}
                >
                  Clear it all
                </Button>
              )}
              {cleared && !dirty && (
                <Button
                  size="lg"
                  variant="secondary"
                  data-back=""
                  onClick={() => {
                    onDraft(cleared);
                    setCleared(null);
                    focusAfter(() => form.current?.querySelector<HTMLElement>('[name="title"]'));
                  }}
                >
                  Put it back
                </Button>
              )}
              <p role="status" className="text-[14.500px] text-muted-foreground">
                {cleared && !dirty ? "Cleared." : dirty ? (kept ? "Kept in this browser until you post it." : "This browser won’t keep it. Post it before you leave.") : ""}
              </p>
            </div>
          </div>
        </form>
      </main>
    </>
  );
}
