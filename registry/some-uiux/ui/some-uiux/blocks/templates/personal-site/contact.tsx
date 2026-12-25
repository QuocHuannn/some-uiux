"use client";
/** @registry part-of="template-personal-site" */
import { useRef, useState, type FormEvent, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import type { Site } from "./personal-site-data";
import { LINK } from "./post";

export const H2 = "font-(family-name:--su-serif) text-[32px] leading-[1.1] font-bold tracking-[-0.015em] @min-[44rem]/site:text-[40px]";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const say = (err: unknown, or: string) => (err instanceof Error && err.message ? err.message : or);

export const Problem = ({ children }: { children: string }) => (
  <p role="alert" className="border-s-4 border-destructive ps-3 text-[15px] leading-relaxed font-medium text-destructive">
    {children}
  </p>
);

export function Follow({ site, onSubscribe }: { site: Site; onSubscribe: (email: string) => Promise<void> }) {
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLParagraphElement>(null);
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [problem, setProblem] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const good = EMAIL.test(email.trim());
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state === "busy") return;
    setTried(true);
    setProblem(null);
    if (!good) return form.current?.querySelector("input")?.focus();
    setState("busy");
    try {
      await onSubscribe(email.trim());
      setSentTo(email.trim());
      setState("done");
      requestAnimationFrame(() => done.current?.focus());
    } catch (err) {
      setProblem(say(err, "That didn’t go through. Your address is still here, so try again."));
      setState("idle");
    }
  };
  return (
    <div className="min-w-0">
      <h2 tabIndex={-1} className={cn(H2, "outline-none")}>
        Get the next one
      </h2>
      <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed">In a feed reader, everything comes as I write it, notes and all. No account, and I never know who you are.</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        {/* A browser shows a feed as bare code, so it gets a tab of its own and the page stays. */}
        <a href={site.feed} target="_blank" rel="noopener" type="application/rss+xml" className={cn(LINK, "py-1 font-mono text-[15px] break-all")}>
          {site.feed}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        <CopyButton value={site.feed} label="Copy the address" className="pointer-coarse:h-11" />
      </div>
      {site.mail && (
        <div className="mt-8 border-t border-(--line) pt-6">
          {state === "done" ? (
            <>
              <p ref={done} tabIndex={-1} role="status" className="max-w-[46ch] text-[17px] leading-relaxed font-medium outline-none">
                One more step: open the mail I’ve just sent to <span className="break-words">{sentTo}</span> and press the link in it. Until then you’re not on the list.
              </p>
              <Button size="lg" variant="secondary" className="mt-4" onClick={() => {
                setState("idle");
                requestAnimationFrame(() => form.current?.querySelector("input")?.focus());
              }}>
                That’s not my address
              </Button>
            </>
          ) : (
            <form ref={form} noValidate onSubmit={submit} aria-label="Get new pieces by mail" className="grid max-w-md gap-3">
              <EmailInput size="lg" readOnly={state === "busy"} label="Or by mail" name="email" autoComplete="email" value={email} onValueChange={setEmail} error={tried && !good ? "An address, like you@example.com" : undefined} hint={site.mail} />
              {problem && <Problem>{problem}</Problem>}
              <Button type="submit" size="lg" loading={state === "busy"} className="justify-self-start">
                Send me the next piece
              </Button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

export interface Letter {
  email: string;
  text: string;
  /** The first sentence of the entry it answers. */
  about?: string;
}

export function Write({ site, letter, onLetter, onSend, heading }: { site: Site; letter: Letter; onLetter: (next: Partial<Letter>) => void; onSend: (l: Letter) => Promise<void>; heading: Ref<HTMLHeadingElement> }) {
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLParagraphElement>(null);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [problem, setProblem] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const good = EMAIL.test(letter.email.trim());
  const written = letter.text.trim().length > 0;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state === "busy") return;
    setTried(true);
    setProblem(null);
    if (!written) return form.current?.querySelector("textarea")?.focus();
    if (!good) return form.current?.querySelector<HTMLElement>('[name="email"]')?.focus();
    setState("busy");
    try {
      await onSend({ email: letter.email.trim(), text: letter.text.trim(), about: letter.about });
      onLetter({ text: "", about: undefined });
      setTried(false);
      setState("done");
      requestAnimationFrame(() => done.current?.focus());
    } catch (err) {
      setProblem(say(err, `That didn’t go through. Your letter is still here. Try again, or send it to ${site.email}.`));
      setState("idle");
    }
  };
  return (
    <div className="min-w-0">
      <h2 ref={heading} tabIndex={-1} className={cn(H2, "outline-none")}>
        Write to me
      </h2>
      <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed">
        {site.letters} The address is{" "}
        <a href={`mailto:${site.email}`} className={cn(LINK, "break-all")}>
          {site.email}
        </a>
        .
      </p>
      {state === "done" ? (
        <div className="mt-6">
          <p ref={done} tabIndex={-1} role="status" className="max-w-[46ch] text-[17px] leading-relaxed font-medium outline-none">
            It’s on its way. If I answer, it goes to <span className="break-words">{letter.email.trim()}</span>.
          </p>
          <Button size="lg" variant="secondary" className="mt-4" onClick={() => {
            setState("idle");
            requestAnimationFrame(() => form.current?.querySelector("textarea")?.focus());
          }}>
            Write another
          </Button>
        </div>
      ) : (
        <form ref={form} noValidate onSubmit={submit} aria-label="Write a letter" className="mt-6 grid max-w-xl gap-3">
          {letter.about && (
            <div className="flex items-start justify-between gap-4 border-s-4 border-(--thread) ps-4">
              <p className="min-w-0 text-[16px] leading-relaxed">About “{letter.about}”</p>
              <Button size="sm" variant="ghost" aria-label={`Not about “${letter.about}”`} className="flex-none pointer-coarse:h-11" onClick={() => {
                onLetter({ about: undefined });
                form.current?.querySelector("textarea")?.focus();
              }}>
                Take off
              </Button>
            </div>
          )}
          <FormField label="Your letter" required error={tried && !written ? "It’s still empty" : undefined} hint="It’s kept in this browser until you send it.">
            <Textarea readOnly={state === "busy"} name="text" rows={5} value={letter.text} onChange={(e) => onLetter({ text: e.target.value })} className="text-[16px]!" />
          </FormField>
          <EmailInput size="lg" readOnly={state === "busy"} label={
              <>
                Your email <span aria-hidden="true" className="text-destructive">*</span>
              </>
            } name="email" autoComplete="email" value={letter.email} onValueChange={(email) => onLetter({ email })} error={tried && !good ? "So that I can answer" : undefined} hint="Only used to answer." aria-required />
          {problem && <Problem>{problem}</Problem>}
          <Button type="submit" size="lg" loading={state === "busy"} className="justify-self-start">
            Send it
          </Button>
        </form>
      )}
    </div>
  );
}
