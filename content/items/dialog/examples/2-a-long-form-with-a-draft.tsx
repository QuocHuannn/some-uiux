"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Field, Input, Textarea } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";

export const title = "A long form with a draft";
export const flush = true;

const SAVED = {
  name: "Bowl turning for beginners",
  teacher: "Imogen Hale",
  room: "Bench room",
  places: "8",
  price: "65",
  bring: "An apron and shoes that cover your toes. We have the tools, and tea.",
  access: "Step-free from the yard. The lathes can be lowered for a seated turner.",
  after: "Your bowl needs a week to dry. Collect it, or we post it for £4.",
};
type Workshop = typeof SAVED;

export default function ALongFormWithADraftExample() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<Workshop>(SAVED);
  const [draft, setDraft] = useState<Workshop>(SAVED);
  const [tried, setTried] = useState(false);
  const [said, setSaid] = useState("");
  const changed = (Object.keys(saved) as (keyof Workshop)[]).filter((k) => saved[k] !== draft[k]).length;
  const errors: Partial<Workshop> = {
    ...(draft.name.trim() ? {} : { name: "Give the workshop a name." }),
    ...(/^([1-9]|1[0-2])$/.test(draft.places.trim()) ? {} : { places: "Between 1 and 12: there are 12 benches." }),
    ...(/^\d+(\.\d{2})?$/.test(draft.price.trim()) ? {} : { price: "A number, such as 65 or 65.50." }),
  };
  const bind = (key: keyof Workshop) => ({
    id: `workshop-${key}`,
    value: draft[key],
    onChange: (e: { target: { value: string } }) => setDraft((d) => ({ ...d, [key]: e.target.value })),
  });
  const error = (key: keyof Workshop) => (tried ? errors[key] : undefined);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    const first = Object.keys(errors)[0];
    if (first) {
      document.getElementById(`workshop-${first}`)?.focus();
      return;
    }
    setSaved(draft);
    setTried(false);
    setSaid("Workshop saved.");
    setOpen(false);
  };

  return (
    <div className="mx-auto w-full max-w-md p-3 sm:py-8">
      <div className="rounded-2xl border bg-card p-4">
        <h3 className="text-[15px] font-semibold tracking-tight">{saved.name}</h3>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          {saved.teacher}, {saved.room.toLowerCase()}, {saved.places} {saved.places.trim() === "1" ? "place" : "places"}, £{saved.price}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSaid("");
              setOpen(true);
            }}
          >
            {changed ? "Continue editing" : "Edit workshop"}
          </Button>
          <p role="status" className="text-[13px] text-muted-foreground">
            {open ? "" : changed ? `${changed} unsaved ${changed === 1 ? "change" : "changes"}` : said}
          </p>
        </div>
      </div>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        sheet
        size="lg"
        title="Edit workshop"
        description="Close this whenever you like: your changes wait here until you save or drop them."
        footer={
          <>
            <Button
              variant="ghost"
              aria-disabled={!changed || undefined}
              className="mr-auto aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
              onClick={() => {
                setDraft(saved);
                setTried(false);
              }}
            >
              Drop changes
            </Button>
            <Button type="submit" form="workshop-form">
              Save workshop
            </Button>
          </>
        }
      >
        <form id="workshop-form" noValidate onSubmit={submit} className="grid gap-4 pb-3 sm:grid-cols-2">
          <Field id="workshop-name" label="Name" required error={error("name")} className="sm:col-span-2">
            <Input data-autofocus {...bind("name")} />
          </Field>
          <Field id="workshop-teacher" label="Teacher">
            <Select options={["Imogen Hale", "Tomasz Wrona", "Adaeze Obi"]} {...bind("teacher")} />
          </Field>
          <Field id="workshop-room" label="Room">
            <Select options={["Bench room", "Loft", "Yard, under cover"]} {...bind("room")} />
          </Field>
          <Field id="workshop-places" label="Places" required error={error("places")}>
            <Input inputMode="numeric" {...bind("places")} />
          </Field>
          <Field id="workshop-price" label="Price per person" required error={error("price")}>
            <Input inputMode="decimal" prefix="£" {...bind("price")} />
          </Field>
          <Field id="workshop-bring" label="What to bring" className="sm:col-span-2">
            <Textarea rows={3} {...bind("bring")} />
          </Field>
          <Field id="workshop-access" label="Access" hint="Shown on the booking page, above the price." className="sm:col-span-2">
            <Textarea rows={3} {...bind("access")} />
          </Field>
          <Field id="workshop-after" label="Afterwards" className="sm:col-span-2">
            <Textarea rows={3} {...bind("after")} />
          </Field>
        </form>
      </Dialog>
    </div>
  );
}
