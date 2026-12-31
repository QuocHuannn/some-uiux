"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { NotchFrame, NotchItem } from "@/components/ui/some-uiux/notch-frame/notch-frame";

export const title = "Opens when there is something to say";

const START = { name: "Harbour Print Club", about: "Monthly linocut evenings in the old net loft. Beginners welcome, ink provided." };
const field = "w-full rounded-lg border border-input bg-background px-3 py-2 text-[14px] text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40";

export default function OpensWhenNeededExample() {
  const [kept, setKept] = useState(START);
  const [draft, setDraft] = useState(START);
  const [saved, setSaved] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  const dirty = draft.name !== kept.name || draft.about !== kept.about;

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2600);
    return () => clearTimeout(t);
  }, [saved]);

  const close = (keep: boolean) => {
    first.current?.focus();
    if (keep) {
      setKept(draft);
      setSaved(true);
    } else setDraft(kept);
  };

  return (
    <div className="-m-3 grid place-items-center bg-muted/50 px-4 py-10 dark:bg-muted/25 [--su-notch-page:color-mix(in_oklab,var(--muted)_50%,var(--background))] sm:-m-4 sm:py-14">
      <NotchFrame radius={20} gap={8} fillet={14} className="w-full max-w-lg p-5 sm:p-7">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (dirty) close(true);
          }}
          className="grid gap-4"
        >
          <h3 className="pr-24 text-[16px] font-semibold">Group page</h3>
          <label className="grid gap-1.5 text-[13px] font-medium">
            Name
            <input ref={first} className={field} value={draft.name} onChange={(e) => (setSaved(false), setDraft({ ...draft, name: e.target.value }))} />
          </label>
          <label className="grid gap-1.5 text-[13px] font-medium">
            About
            <textarea rows={3} className={`${field} resize-none`} value={draft.about} onChange={(e) => (setSaved(false), setDraft({ ...draft, about: e.target.value }))} />
          </label>
          <p className={`flex h-8 items-center text-[13px] text-muted-foreground ${dirty ? "max-sm:invisible" : ""}`}>Shown on the club’s public page</p>
          <NotchItem side="bottom" align="end" open={dirty}>
            <div className="flex items-center gap-1.5 rounded-full border border-border bg-card p-1 pl-4 shadow-sm">
              <span className="mr-1 text-[13px] text-muted-foreground">
                Unsaved<span className="max-sm:hidden"> changes</span>
              </span>
              <Button type="button" variant="quiet" onClick={() => close(false)}>
                Discard
              </Button>
              <Button type="submit" className="rounded-full">
                Save
              </Button>
            </div>
          </NotchItem>
          <NotchItem side="top" align="end" open={saved}>
            <span className="flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-foreground">
              <Check aria-hidden="true" className="size-4 text-emerald-600 dark:text-emerald-400" />
              Saved
            </span>
          </NotchItem>
          <p role="status" className="sr-only">
            {saved ? "Saved" : dirty ? "Unsaved changes" : ""}
          </p>
        </form>
      </NotchFrame>
    </div>
  );
}
