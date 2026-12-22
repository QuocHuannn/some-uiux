"use client";
/** @registry part-of="template-portfolio" */

/**
 * Contact: a commission request in five fields, the second of which is how big the thing is. Fields are judged on send
 * and then as they are fixed; a failed send keeps every word and says how else to reach the maker. A sent request reads
 * back what was asked. With the books closed the same form is a waiting list.
 */
import { useRef, useState, type FormEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";
import type { Enquiry, Maker, PortfolioWords } from "./portfolio-data";
import { sizeLabel } from "./mat";

export interface ContactProps {
  maker: Maker;
  words: PortfolioWords;
  /** The chosen size, held by the page so a project can fill it in. */
  size: string;
  onSizeChange: (size: string) => void;
  onSend: (enquiry: Enquiry) => Promise<void>;
  heading: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN = 20;

export function Contact({ maker, words: w, size, onSizeChange, onSend, heading }: ContactProps) {
  const [v, setV] = useState({ name: "", email: "", start: "", message: "" });
  const [tried, setTried] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "failed" | "sent">("idle");
  const [reason, setReason] = useState("");
  /** What went out, so the read-back never follows later changes on the page. */
  const [sent, setSent] = useState<Enquiry | null>(null);
  const again = () => {
    setV((o) => ({ ...o, message: "", start: "" }));
    setTried(false);
    setState("idle");
    setSent(null);
  };
  // Asked about another piece after sending: that is a new request, so the form comes back with its size.
  if (state === "sent" && sent && size !== sent.size) again();
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const first = useRef<HTMLInputElement>(null);

  const left = MIN - v.message.trim().length;
  const now = {
    name: v.name.trim() ? undefined : w.needName,
    email: EMAIL.test(v.email.trim()) ? undefined : v.email ? w.badEmail : w.needEmail,
    size: size ? undefined : w.needSize,
    message: left <= 0 ? undefined : v.message.trim() ? w.shortMessage : w.needMessage,
  };
  const errors: Partial<typeof now> = tried ? now : {};
  const set = (key: keyof typeof v, value: string) => {
    setV((o) => ({ ...o, [key]: value }));
    if (state === "failed") setState("idle");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state === "sending") return;
    setTried(true);
    const wrong = (["name", "email", "size", "message"] as const).find((k) => now[k]);
    if (wrong) {
      form.current?.querySelector<HTMLElement>(`[data-field="${wrong}"] :is(input, select, textarea)`)?.focus();
      return;
    }
    setState("sending");
    try {
      const enquiry: Enquiry = { name: v.name.trim(), email: v.email.trim(), size, start: v.start, message: v.message.trim() };
      await onSend(enquiry);
      setSent(enquiry);
      // Changed while it was on its way: back to what was sent, or the read-back would close at once.
      onSizeChange(enquiry.size);
      setState("sent");
      requestAnimationFrame(() => done.current?.focus());
    } catch (err) {
      setReason(err instanceof Error && err.message ? err.message : w.failed);
      setState("failed");
    }
  };

  if (state === "sent" && sent) {
    const like = maker.works.find((piece) => piece.id === sent.size);
    const firstName = sent.name.split(/\s+/)[0] ?? "";
    return (
      <div>
        <h3 ref={done} tabIndex={-1} className={cn(heading, "text-[28px] leading-tight outline-none")}>
          {maker.open ? w.sentTitle(firstName) : w.listedTitle(firstName)}
        </h3>
        <p className="mt-3 max-w-[48ch] text-[16px] leading-relaxed text-pretty">{maker.contact.sent}</p>
        <dl className="mt-6 max-w-[34rem] border-t border-border text-[15px]">
          {[
            [w.answerTo, sent.email],
            [w.size, like ? w.sizeLike(like.title, sizeLabel(like.height)) : w.sizeOther],
            [w.start, sent.start || w.canWait],
            [w.youWrote, sent.message],
          ].map(([k, d]) => (
            <div key={k} className="grid gap-x-4 border-b border-border py-2.5 @min-[40rem]/pf:grid-cols-[9rem_minmax(0,1fr)]">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="min-w-0 break-words whitespace-pre-line">{d}</dd>
            </div>
          ))}
        </dl>
        <Button
          size="lg"
          variant="secondary"
          className="mt-6"
          onClick={() => {
            again();
            requestAnimationFrame(() => first.current?.focus());
          }}
        >
          {w.another}
        </Button>
      </div>
    );
  }

  const months = maker.availability.months;
  return (
    <form ref={form} noValidate onSubmit={submit} aria-label={maker.open ? w.formLabel : w.navList} className="grid gap-x-6 gap-y-3 @min-[40rem]/pf:grid-cols-2">
      <FormField label={w.name} required error={errors.name} data-field="name">
        <Input ref={first} size="lg" name="name" autoComplete="name" value={v.name} onChange={(e) => set("name", e.target.value)} />
      </FormField>
      <div data-field="email">
        <EmailInput
          label={
            <>
              {w.email}
              <span aria-hidden="true" className="ms-0.5 text-red-600 dark:text-red-400">
                *
              </span>
            </>
          } size="lg" name="email" aria-required="true" error={errors.email} value={v.email} onValueChange={(next) => set("email", next)} />
      </div>
      <FormField label={w.size} required error={errors.size} data-field="size">
        <Select
          size="lg"
          name="size"
          placeholder={w.choosePiece}
          value={size}
          onChange={(e) => onSizeChange(e.target.value)}
          options={[...maker.works.map((piece) => ({ value: piece.id, label: `${piece.title}, ${piece.kind}, ${sizeLabel(piece.height)}` })), { value: "other", label: w.otherSize }]}
        />
      </FormField>
      <FormField label={w.start} optional reserve>
        <Select
          size="lg"
          name="start"
          value={v.start}
          onChange={(e) => set("start", e.target.value)}
          options={[{ value: "", label: w.canWait }, ...months.map((m) => ({ value: m.label, label: `${m.label}, ${(m.free ? w.monthFree(m.free) : w.monthFull).toLowerCase()}`, disabled: m.free === 0 }))]}
        />
      </FormField>
      <FormField label={w.message} required error={errors.message} hint={w.messageHint} data-field="message" className="@min-[40rem]/pf:col-span-2">
        <Textarea name="message" rows={5} maxLength={1200} value={v.message} onChange={(e) => set("message", e.target.value)} />
      </FormField>

      {state === "failed" && (
        <div role="alert" className="grid gap-2 border-s-4 border-red-600 ps-4 text-[15px] leading-relaxed @min-[40rem]/pf:col-span-2 dark:border-red-400">
          <p>
            <span className="font-semibold">{reason}</span> {w.failedText}{" "}
            <a href={`mailto:${maker.contact.email}?body=${encodeURIComponent(v.message)}`} className={cn("rounded-sm underline underline-offset-4", focusRing)}>
              {maker.contact.email}
            </a>
            .
          </p>
        </div>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-3 @min-[40rem]/pf:col-span-2">
        <Button type="submit" size="lg" loading={state === "sending"}>
          {state === "failed" ? w.tryAgain : maker.contact.submit}
        </Button>
        <p className="flex items-center gap-2 text-[14px] text-muted-foreground">
          {maker.contact.email}
          <CopyButton value={maker.contact.email} label={w.copyEmail} iconOnly variant="ghost" size="sm" />
        </p>
      </div>
    </form>
  );
}
