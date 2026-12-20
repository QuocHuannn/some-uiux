"use client";

import { useState } from "react";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { UnsavedBar } from "@/components/ui/some-uiux/unsaved-changes/unsaved-changes";

export const title = "Save bar";
export const flush = true;

/** The page opens with an edit already made (a restored draft), so the bar is up from the start. */
export default function SaveBarExample() {
  const [saved, setSaved] = useState({ name: "Fernhill Studio", slug: "fernhill" });
  const [form, setForm] = useState({ name: "Fernhill Studio Ltd", slug: "fernhill" });
  const dirty = form.name !== saved.name || form.slug !== saved.slug;
  return (
    <form className="mx-auto grid w-full max-w-[460px] gap-4 px-4 py-10" onSubmit={(e) => e.preventDefault()}>
      <Field label="Workspace name" id="sb-name">
        <Input id="sb-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </Field>
      <Field label="URL" id="sb-slug" hint="Changing it breaks old links to this workspace.">
        <Input id="sb-slug" prefix="app.example.com/" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
      </Field>
      <UnsavedBar
        dirty={dirty}
        message="Draft restored from your last visit"
        onSave={() => {
          const { promise, resolve } = Promise.withResolvers<void>();
          window.setTimeout(() => {
            setSaved(form);
            resolve();
          }, 700);
          return promise;
        }}
        onDiscard={() => setForm(saved)}
      />
    </form>
  );
}
