"use client";

import { useRef, useState } from "react";
import { SwipeBack, SwipeBackButton } from "@/components/ui/some-uiux/swipe-back/swipe-back";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Button } from "@/components/ui/some-uiux/button";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Holding back for unsaved changes";
export const flush = true;

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function UnsavedChangesExample() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState({ on: true, days: ["Mon", "Tue", "Wed", "Thu", "Fri"] });
  const [draft, setDraft] = useState(saved);
  const [asking, setAsking] = useState(false);
  const keepRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dirty = draft.on !== saved.on || draft.days.join() !== saved.days.join();

  const close = () => {
    setAsking(false);
    setOpen(false);
  };

  return (
    <div className="flex justify-center px-4 py-8">
      <SwipeBack
        open={open}
        onBack={() => {
          if (!dirty) return close();
          // Refuse: the screen springs home and asks first.
          setAsking(true);
          requestAnimationFrame(() => keepRef.current?.focus());
        }}
        className="h-[460px] w-full max-w-[360px] shadow-lg"
        behind={
          <div className="p-4">
            <h3 className="px-1 pt-2 pb-3 text-2xl font-semibold tracking-tight">Notifications</h3>
            <button
              type="button"
              onClick={() => {
                setDraft(saved);
                setOpen(true);
              }}
              className={cn("flex w-full items-center justify-between rounded-xl border border-border px-3 py-3 text-left hover:bg-muted", focusRing)}
            >
              <span>
                <span className="block text-[15px] font-medium">Quiet hours</span>
                <span className="block text-[12px] text-muted-foreground">{saved.on ? `22:00 – 07:00 · ${saved.days.length} days` : "Off"}</span>
              </span>
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 text-muted-foreground rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 3.5 10.5 8 6 12.5" />
              </svg>
            </button>
          </div>
        }
      >
        <div className="flex min-h-full flex-col gap-4 p-4">
          <div className="flex items-center justify-between">
            <SwipeBackButton>Notifications</SwipeBackButton>
            <Button
              size="sm"
              disabled={!dirty}
              onClick={() => {
                setSaved(draft);
                close();
              }}
            >
              Save
            </Button>
          </div>
          <h3 ref={headingRef} tabIndex={-1} className="text-xl font-semibold tracking-tight outline-none">
            Quiet hours
          </h3>
          <Switch checked={draft.on} onCheckedChange={(on) => setDraft((d) => ({ ...d, on }))} label="Hold alerts from 22:00 to 07:00" />
          <fieldset className="flex flex-col gap-2" disabled={!draft.on}>
            <legend className="mb-2 text-[13px] text-muted-foreground">On these days</legend>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((d) => {
                const on = draft.days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setDraft((x) => ({ ...x, days: on ? x.days.filter((y) => y !== d) : DAYS.filter((y) => y === d || x.days.includes(y)) }))}
                    className={cn("h-9 min-w-11 rounded-full border px-2.5 text-[13px] font-medium disabled:opacity-50", on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted", focusRing)}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </fieldset>
          {asking ? (
            <div role="alertdialog" aria-labelledby="unsaved-title" className="mt-auto rounded-2xl border border-border bg-muted/60 p-3">
              <p id="unsaved-title" className="text-sm font-medium">
                Leave without saving?
              </p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">Your changes to quiet hours will be lost.</p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="destructive" onClick={close}>
                  Discard
                </Button>
                <Button ref={keepRef} size="sm" variant="secondary" onClick={() => {
                    setAsking(false);
                    requestAnimationFrame(() => headingRef.current?.focus());
                  }}
                >
                  Keep editing
                </Button>
              </div>
            </div>
          ) : (
            <p className="mt-auto text-[12px] text-muted-foreground">{dirty ? "Unsaved changes: going back will ask first." : "Drag from the left edge to go back."}</p>
          )}
        </div>
      </SwipeBack>
    </div>
  );
}
