"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { Alert } from "@/components/ui/some-uiux/alert";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { SITE_FONT } from "@/components/site/font";
import { SocialButton } from "@/components/ui/some-uiux/social-button/social-button";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { AuthRequestError, sendMagicLink, signInSocial } from "@/lib/auth/client";
import { notePlace } from "@/lib/auth/return";
import { loadProviders, useAuth } from "@/lib/auth/store";
import "@/components/docs/kit.css";

/** copy: seeing or copying code needs an account. admin: the email form for the admins' own addresses, even before email sign-in is public. */
export type SignInReason = "default" | "copy" | "admin";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LINK_MINUTES = 10;

/** A message for a failed request that says what the reader can do next. */
function explain(err: unknown): string {
  if (err instanceof AuthRequestError) {
    if (err.status === 429) return "Too many sign-in attempts from here. Wait a minute, then try again.";
    if (err.code === "EMAIL_SEND_FAILED" || err.code === "EMAIL_SIGN_IN_UNAVAILABLE") return err.message;
    if (err.status >= 500) return "The sign-in service had a problem. Try again in a moment.";
    return err.message;
  }
  return "Couldn't reach the sign-in service. Check your connection and try again.";
}

/**
 * Sign in with Google or GitHub (each shown once the auth Worker has its credentials) or with a one-time link by
 * email. Every route comes back to the page the reader is on.
 */
export function SignInDialog({ open, onOpenChange, reason = "default" }: { open: boolean; onOpenChange: (open: boolean) => void; reason?: SignInReason }) {
  const { providers } = useAuth();
  const id = useId();
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"email" | "github" | "google" | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const sentRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (open) void loadProviders();
  }, [open]);

  useEffect(() => {
    if (sentTo) sentRef.current?.focus();
  }, [sentTo]);

  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      // Start fresh next time, after the closing fade.
      window.setTimeout(() => {
        setSentTo(null);
        setError(null);
        setFieldError(null);
        setBusy(null);
      }, 200);
    }
  };

  const social = providers?.social ?? [];
  const emailOn = reason === "admin" || !!providers?.magicLink;
  const socialNames = social.map((p) => (p === "github" ? "GitHub" : "Google")).sort().join(" or ");
  const how = [social.length ? `one click with ${socialNames}` : "", emailOn ? "a one-time link by email" : ""].filter(Boolean).join(", or ");

  const onSocial = async (provider: "github" | "google") => {
    setError(null);
    setBusy(provider);
    try {
      notePlace(reason === "copy");
      await signInSocial(provider);
    } catch (err) {
      setError(explain(err));
      setBusy(null);
    }
  };

  const onEmail = async (e: FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL.test(value)) {
      setFieldError("Enter an email address like you@example.com.");
      return;
    }
    setFieldError(null);
    setError(null);
    setBusy("email");
    try {
      await sendMagicLink(value);
      setSentTo(value);
    } catch (err) {
      setError(explain(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={close}
      size="sm"
      sheet
      title={reason === "copy" ? "Sign in free for the code" : reason === "admin" ? "Admin sign-in" : "Sign in to some-uiux"}
      description={
        reason === "copy"
          ? `The code needs a free account: ${how}. Prompts and commands need none.`
          : reason === "admin"
            ? `For the site's admins: ${how}. Email links only go to admin addresses for now.`
            : how
              ? `${how[0].toUpperCase()}${how.slice(1)}.`
              : "Sign-in isn't open yet."
      }
      className={`site site-g site-plain site-kit site-ask-in ${SITE_FONT} backdrop:backdrop-blur-none`}
      bodyClassName="px-5 pt-2 pb-5"
    >
      {sentTo ? (
        <div className="flex flex-col items-start gap-3 pt-2" aria-live="polite">
          <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-muted text-foreground">
            <Mail className="size-5" />
          </span>
          <h3 ref={sentRef} tabIndex={-1} className="text-[1.25rem] font-[620] tracking-tight outline-none!">
            Check your inbox
          </h3>
          <p className="leading-relaxed text-muted-foreground">
            {providers?.magicLink ? "We sent a sign-in link to " : "If "}
            <span className="font-medium break-all text-foreground">{sentTo}</span>
            {providers?.magicLink ? ". " : " can sign in here, a link is on its way. "}
            It works once and expires in {LINK_MINUTES} minutes, and it brings you back to this page. Nothing there? Check spam, or try again in a minute.
          </p>
          <Button variant="secondary" onClick={() => setSentTo(null)}>
            Use a different email
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4 pt-2">
          {providers === null ? (
            <p className="flex h-9 items-center gap-2 text-muted-foreground" role="status">
              <Spinner className="size-4" label="" />
              Loading sign-in options…
            </p>
          ) : (
            social.length > 0 && (
              <div className="flex flex-col gap-2">
                {social.map((p) => (
                  <SocialButton
                    key={p}
                    provider={p}
                    size="lg"
                    showVerb
                    className="w-full"
                    loading={busy === p}
                    disabled={busy !== null && busy !== p}
                    onClick={() => void onSocial(p)}
                  />
                ))}
              </div>
            )
          )}
          {social.length > 0 && emailOn && (
            <div className="flex items-center gap-3 text-[0.84375rem] text-muted-foreground" aria-hidden="true">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>
          )}
          {emailOn && (
          <form noValidate onSubmit={onEmail} className="flex flex-col gap-3">
            <Field id={`${id}-email`} label="Email" error={fieldError ?? undefined}>
              <Input
                id={`${id}-email`}
                type="email"
                name="email"
                size="lg"
                autoComplete="email"
                inputMode="email"
                spellCheck={false}
                placeholder="you@example.com"
                value={email}
                invalid={!!fieldError}
                data-autofocus={social.length === 0 ? "" : undefined}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Button type="submit" size="lg" className="w-full" loading={busy === "email"} disabled={busy !== null && busy !== "email"}>
              Email me a sign-in link
            </Button>
          </form>
          )}
          {error && <Alert tone="danger">{error}</Alert>}
          <p className="text-[0.84375rem] leading-relaxed text-muted-foreground">
            We keep your sign-in details and what you copy. The whole list is under{" "}
            <a href="/privacy" className="font-medium text-foreground underline decoration-foreground/25 underline-offset-[3px] hover:decoration-foreground">
              Privacy
            </a>
            .
          </p>
        </div>
      )}
    </Dialog>
  );
}
