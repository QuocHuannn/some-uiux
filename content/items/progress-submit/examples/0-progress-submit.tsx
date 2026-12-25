"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { ProgressSubmit } from "@/components/ui/some-uiux/progress-submit/progress-submit";
import { Textarea } from "@/components/ui/some-uiux/textarea";

export const title = "Progress Submit";
export const flush = true;

export default function ProgressSubmitExample() {
  const [form, setForm] = useState({ name: "Biscuit", looks: "", seen: "", phone: "" });
  const put = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));
  return (
    <div className="mx-auto w-full max-w-md px-3 py-6 sm:py-10">
      <form className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
        <h3 className="text-[16px] font-semibold tracking-[-0.01em]">Lost cat</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">We send this to every household within a kilometre, tonight.</p>
        <div className="mt-4 grid gap-3.5">
          <FormField label="Name of the cat" id="cat-name">
            <Input value={form.name} onChange={put("name")} autoComplete="off" />
          </FormField>
          <FormField label="What does it look like?" id="cat-looks">
            <Textarea minRows={2} value={form.looks} onChange={put("looks")} placeholder="Ginger, white feet, a blue collar" />
          </FormField>
          <FormField label="Where was it last seen?" id="cat-seen">
            <Input value={form.seen} onChange={put("seen")} autoComplete="off" placeholder="Behind the bakery on Elm Road" />
          </FormField>
          <FormField label="Your phone" id="cat-phone">
            <Input type="tel" value={form.phone} onChange={put("phone")} autoComplete="tel" />
          </FormField>
        </div>
        <ProgressSubmit
          className="mt-5"
          steps={[
            { done: !!form.name.trim(), reason: "Add the cat’s name", target: "cat-name" },
            { done: form.looks.trim().length > 5, reason: "Say what it looks like", target: "cat-looks" },
            { done: !!form.seen.trim(), reason: "Say where it was last seen", target: "cat-seen" },
            { done: form.phone.replace(/\D/g, "").length >= 7, reason: "Add a phone number", target: "cat-phone" },
          ]}
          workingLabel="Sending…"
          doneLabel="Sent to 312 neighbours"
          onAction={() => new Promise((r) => setTimeout(r, 1200))}
        >
          Tell the neighbours
        </ProgressSubmit>
      </form>
    </div>
  );
}
