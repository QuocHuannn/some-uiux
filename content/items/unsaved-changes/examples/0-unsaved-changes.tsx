"use client";

import { useState } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { UnsavedBar, useUnsavedChanges } from "@/components/ui/some-uiux/unsaved-changes/unsaved-changes";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Unsaved Changes";
export const flush = true;

const RESULTS = [
  { value: "ok", label: "Succeeds" },
  { value: "fail", label: "Fails" },
];
const TABS = ["Profile", "Notifications", "Billing"];
const INITIAL = { name: "Noor Haddad", bio: "Product designer on the payments team. Ask me about checkout flows.", digest: true };
type Form = typeof INITIAL;

export default function UnsavedChangesExample() {
  const [result, setResult] = useState("ok");
  const [tab, setTab] = useState("Profile");
  const [saved, setSaved] = useState<Form>(INITIAL);
  const [form, setForm] = useState<Form>(INITIAL);
  const [nudge, setNudge] = useState(0);
  const dirty = form.name !== saved.name || form.bio !== saved.bio || form.digest !== saved.digest;

  const save = () => {
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    window.setTimeout(() => {
      if (result === "fail") return reject(new Error("The server is not answering. Your changes are still here."));
      setSaved(form);
      resolve();
    }, 900);
    return promise;
  };
  const discard = () => setForm(saved);

  const { confirmLeave, dialog } = useUnsavedChanges({ when: dirty, onSave: save, onDiscard: discard });

  // Every navigation the app starts asks first; a "no" points the eye at the save bar.
  const go = async (next: string) => {
    if (next === tab) return;
    if (await confirmLeave()) setTab(next);
    else setNudge((n) => n + 1);
  };

  return (
    <div className="mx-auto grid w-full max-w-[520px] gap-4 px-4 py-10">
      <nav aria-label="Settings" className="flex gap-1 border-b border-border">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            aria-current={tab === name ? "page" : undefined}
            onClick={() => void go(name)}
            className={cn(
              "-mb-px cursor-pointer rounded-t-[8px] border-b-2 px-3 py-2 text-[13px] font-medium transition-colors duration-(--su-dur-fast)",
              tab === name ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              focusRing,
            )}
          >
            {name}
          </button>
        ))}
      </nav>
      {tab === "Profile" ? (
        <form className="grid gap-4" onSubmit={(e) => e.preventDefault()}>
          <Field label="Display name" id="uc-name">
            <Input id="uc-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Bio" id="uc-bio">
            <Textarea id="uc-bio" rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          </Field>
          <Checkbox label="Weekly digest" description="A Monday email with what changed in your projects." checked={form.digest} onChange={(e) => setForm({ ...form, digest: e.target.checked })} />
          <UnsavedBar dirty={dirty} onSave={save} onDiscard={discard} nudge={nudge} />
        </form>
      ) : (
        <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-[13px] text-muted-foreground">
          {tab} settings would load here. Go back to Profile and change something, then try to leave.
        </p>
      )}
      {dialog}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Save">
            <SegmentedControl aria-label="Save result" size="sm" options={RESULTS} value={result} onValueChange={setResult} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
