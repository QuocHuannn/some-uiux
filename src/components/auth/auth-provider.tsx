"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SITE_FONT } from "@/components/site/font";
import { explainFailure, retryable, useLazyPart, type Failure } from "@/components/site/lazy-part";
import { Button } from "@/components/ui/some-uiux/button";
import { starPromptDue } from "@/lib/auth/star";
import { useAuth } from "@/lib/auth/store";
import type { SignInReason } from "./sign-in-dialog";
import "@/components/docs/kit.css";

// Chunks of their own: every page mounts this provider, and few visits ever open either.
const loadSignIn = retryable(() => import("./sign-in-dialog").then((m) => m.SignInDialog));
const loadStar = retryable(() => import("./star-prompt").then((m) => m.StarPrompt));

/** What the gate and the header ask of the auth UI mounted once per page. */
export interface AuthUi {
  /** Opens the sign-in dialog; "copy" explains that copying code needs an account. */
  openSignIn: (reason?: SignInReason) => void;
  /** Call after a signed-in copy went through: may bring up the star prompt. */
  afterCopy: () => void;
}

const AuthUiContext = createContext<AuthUi | null>(null);

/** The auth UI, or null outside an <AuthProvider> (the gate then lets every copy through). */
export function useAuthUi(): AuthUi | null {
  return useContext(AuthUiContext);
}

/**
 * Mount once around the site (root layout). Holds the sign-in dialog and the star prompt (each loaded on first use), and reads the session on
 * the client after hydration. With NEXT_PUBLIC_AUTH_URL unset it renders only its children.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  // A page layout may mount one for its own route before the root layout does: the outer one wins.
  return useContext(AuthUiContext) ? children : <AuthUiRoot>{children}</AuthUiRoot>;
}

function AuthUiRoot({ children }: { children: ReactNode }) {
  const { status, gate } = useAuth();
  const [signIn, setSignIn] = useState<{ open: boolean; reason: SignInReason }>({ open: false, reason: "default" });
  // The dialog mounts the first time it is asked for, already open, and stays for its closing fade and the next time.
  // Focus is still on the button that asked when it opens, so closing it returns there.
  const [asked, setAsked] = useState(false);
  const [star, setStar] = useState(false);
  const setOpen = (open: boolean) => setSignIn((s) => ({ ...s, open }));

  const openSignIn = useCallback((reason: SignInReason = "default") => {
    setAsked(true);
    setSignIn({ open: true, reason });
  }, []);
  const live = status !== "idle" && status !== "disabled";
  const dialog = useLazyPart(loadSignIn, live && asked && signIn.open);
  // A star prompt that cannot load is no loss to the reader: nothing shows, and the next copy asks for it again.
  const prompt = useLazyPart(loadStar, live && star);
  const retryPrompt = prompt.retry;
  const afterCopy = useCallback(() => {
    if (!starPromptDue()) return;
    retryPrompt();
    setStar(true);
  }, [retryPrompt]);
  const ui = useMemo<AuthUi>(() => ({ openSignIn, afterCopy }), [openSignIn, afterCopy]);

  // Signed out with the gate on, the first press of a pointer or a key fetches the dialog, so the click that needs it
  // rarely waits. Reading and scrolling fetch nothing.
  const mayAsk = status === "signed-out" && gate;
  useEffect(() => {
    if (!mayAsk) return;
    const warm = () => {
      off();
      // A failed fetch is tried again when the dialog is asked for.
      loadSignIn().catch(() => {});
    };
    const off = () => {
      window.removeEventListener("pointerdown", warm);
      window.removeEventListener("keydown", warm);
    };
    window.addEventListener("pointerdown", warm);
    window.addEventListener("keydown", warm);
    return off;
  }, [mayAsk]);

  return (
    <AuthUiContext.Provider value={ui}>
      {children}
      {live && asked && dialog.View && <dialog.View open={signIn.open} reason={signIn.reason} onOpenChange={setOpen} />}
      {live && signIn.open && !dialog.View && (
        <SignInWaiting
          failed={dialog.failed}
          onRetry={dialog.retry}
          onClose={() => {
            dialog.retry();
            setOpen(false);
          }}
        />
      )}
      {live && star && prompt.View && <prompt.View onClose={() => setStar(false)} />}
    </AuthUiContext.Provider>
  );
}

/** How long the sign-in dialog may take to arrive before the page says it is on its way, ms. */
const SLOW = 250;

/** In place of the sign-in dialog while its code is slow to come or cannot be fetched, so the button that asked never seems dead. */
function SignInWaiting({ failed, onRetry, onClose }: { failed: Failure | null; onRetry: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [slow, setSlow] = useState(false);
  const shown = slow || failed !== null;
  const why = failed && explainFailure(failed, "The sign-in form", onRetry);
  useEffect(() => {
    const t = window.setTimeout(() => setSlow(true), SLOW);
    return () => window.clearTimeout(t);
  }, []);
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d || !shown) return;
    d.showModal();
    // Closing hands focus back to the button that asked, so the real dialog returns it there too.
    return () => d.close();
  }, [shown]);
  if (!shown) return null;
  return (
    <dialog
      ref={ref}
      aria-label="Sign in"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={`site site-g site-plain site-kit ${SITE_FONT} m-auto w-[calc(100%-2rem)] max-w-[380px] rounded-2xl border bg-popover p-0 text-popover-foreground shadow-[0_24px_64px_-16px_rgb(0_0_0/0.35)] backdrop:bg-black/40`}
    >
      <div className="flex flex-col gap-4 p-5">
        <p role="status" className="text-[1rem] leading-relaxed">
          {why ? why.text : "Loading the sign-in form…"}
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="md" className="pointer-coarse:h-11" onClick={onClose}>
            Cancel
          </Button>
          {why && (
            <Button size="md" className="pointer-coarse:h-11" onClick={why.act}>
              {why.label}
            </Button>
          )}
        </div>
      </div>
    </dialog>
  );
}
