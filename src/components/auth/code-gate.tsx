"use client";

import { useCallback, type MouseEvent, type ReactNode } from "react";
import { track, type CopyKind } from "@/lib/auth/client";
import { getAuthState, sessionReady, useAuth, type AuthStatus } from "@/lib/auth/store";
import { hit } from "@/lib/hits";
import { useAuthUi, type AuthUi } from "./auth-provider";

export type { CopyKind } from "@/lib/auth/client";

/** What was copied, for the copy count: the item's slug and the kind of copy. */
export interface CopyMeta {
  item: string;
  kind: CopyKind;
}

/** A prompt is free, like a command: it only tells an agent which command to run. Code, its Markdown included, needs the account. */
const needsAccount = (meta: CopyMeta | undefined) => meta?.kind !== "prompt" && meta?.kind !== "kit_prompt";

export interface CodeGate {
  /**
   * Runs a copy when the reader may: a prompt always; code when signed in, or when the gate is off (no sign-in method open to
   * everyone yet) or unreachable. Signed out, it
   * opens the sign-in dialog instead and returns undefined. Before the session is known it waits for it. Call it
   * straight from the click handler: when the session is known the action runs in the same task, as the clipboard
   * needs. A signed-in action that succeeds is counted and may bring up the star prompt; a prompt copied without an
   * account is counted without a name.
   */
  run: <T>(action: () => T | Promise<T>, meta?: CopyMeta) => Promise<T | undefined>;
  /**
   * Reveals code (the Code tab, "View code") on the same terms as `run`: signed out with the gate on, the sign-in
   * dialog opens instead. A reveal is not a copy: it is never counted and never brings up the star prompt.
   */
  view: (reveal: () => void) => Promise<void>;
  /**
   * The same decision, synchronously, for handlers that cannot wait (a link, a menu row, a getText callback): false
   * means "stop, the sign-in dialog is open"; true means go ahead (counted when signed in). Before the session is
   * known it answers true, uncounted, rather than swallow the click.
   */
  allow: (meta?: CopyMeta) => boolean;
  /** Signed out with the gate on: a copy or a reveal would ask to sign in (for a lock icon or a "Sign in" label). */
  locked: boolean;
  status: AuthStatus;
  /** Opens the sign-in dialog explaining that the code needs an account. */
  signIn: () => void;
}

/** Stops a copy at the sign-in dialog, counted without a name (a reveal has no `meta` and is not counted). */
function stop(ui: AuthUi, meta: CopyMeta | undefined) {
  if (meta) hit({ type: "gate_shown", key: meta.item, detail: meta.kind });
  ui.openSignIn("copy");
}

/** A prompt copied without an account: counted without a name, like a command. */
function countPrompt(meta: CopyMeta | undefined) {
  if (meta && !needsAccount(meta)) hit({ type: "item_prompt", key: meta.item });
}

/** The synchronous gate decision shared by the hook and <CodeGate>. */
function decide(ui: AuthUi | null, meta: CopyMeta | undefined): boolean {
  if (!ui) return true;
  const { status, gate } = getAuthState();
  if (status === "signed-out" && gate && needsAccount(meta)) {
    stop(ui, meta);
    return false;
  }
  if (status === "signed-in") {
    if (meta) track({ type: "copy_code", item: meta.item, kind: meta.kind });
    ui.afterCopy();
  } else countPrompt(meta);
  return true;
}

/**
 * The sign-in gate for code: copying it and revealing it. Prompts pass. `meta` names what is copied (override it per call), so a signed-in copy is
 * counted (POST /api/events) and may bring up the star prompt. Without an <AuthProvider> above, or with
 * NEXT_PUBLIC_AUTH_URL unset, every action runs as if there were no gate.
 */
export function useCodeGate(meta?: CopyMeta): CodeGate {
  const ui = useAuthUi();
  const { status, gate } = useAuth();
  const item = meta?.item;
  const kind = meta?.kind;

  const run = useCallback(
    async <T,>(action: () => T | Promise<T>, override?: CopyMeta): Promise<T | undefined> => {
      if (!ui) return action();
      const m = override ?? (item && kind ? { item, kind } : undefined);
      let state = getAuthState();
      // What is free does not wait for the session.
      if (needsAccount(m) && (state.status === "idle" || state.status === "loading")) state = await sessionReady();
      if (state.status === "signed-out" && state.gate && needsAccount(m)) {
        stop(ui, m);
        return undefined;
      }
      const result = await action();
      if (state.status === "idle" || state.status === "loading") state = await sessionReady();
      if (state.status === "signed-in") {
        if (m) track({ type: "copy_code", item: m.item, kind: m.kind });
        ui.afterCopy();
      } else countPrompt(m);
      return result;
    },
    [ui, item, kind],
  );

  const view = useCallback(
    async (reveal: () => void): Promise<void> => {
      if (ui) {
        let state = getAuthState();
        if (state.status === "idle" || state.status === "loading") state = await sessionReady();
        if (state.status === "signed-out" && state.gate) {
          ui.openSignIn("copy");
          return;
        }
      }
      reveal();
    },
    [ui],
  );

  const allow = useCallback((override?: CopyMeta) => decide(ui, override ?? (item && kind ? { item, kind } : undefined)), [ui, item, kind]);
  const signIn = useCallback(() => ui?.openSignIn("copy"), [ui]);

  return { run, view, allow, locked: !!ui && gate && status === "signed-out", status, signIn };
}

const AUTH_IN_BUILD = !!process.env.NEXT_PUBLIC_AUTH_URL;

/**
 * Whether a card opens on its command: signed out with the gate on, and until that is known in a site built with sign-in
 * (most visitors are signed out). Signed in, or without a gate, the prompt comes first. Both are free.
 */
export function useCommandFirst(): boolean {
  const { status, gate } = useAuth();
  const ui = useAuthUi();
  return !!ui && (status === "idle" || status === "loading" ? AUTH_IN_BUILD : gate && status === "signed-out");
}

/**
 * Gates clicks inside it (buttons, links, keyboard activation) without touching the wrapped component's code, so it
 * fits copy buttons whose handler lives inside them. Signed out: the click is stopped before it reaches the button (a
 * link does not navigate) and the sign-in dialog opens. Signed in: the click goes through and is counted. `match`
 * limits the gate to clicks on elements matching a selector (only the Copy button of a card with tabs, say).
 * It renders a `display: contents` span, so layout is unchanged.
 *
 *   <CodeGate item="dot-ripple" kind="example" match="[data-copy]"><DocsPreview … /></CodeGate>
 *   <CodeGate item="dot-ripple" kind="markdown"><a href="/docs/md/dot-ripple.md">View as Markdown</a></CodeGate>
 */
export function CodeGate({ item, kind, match, children }: CopyMeta & { match?: string; children: ReactNode }) {
  const ui = useAuthUi();
  return (
    <span
      className="contents"
      onClickCapture={(e: MouseEvent) => {
        if (match && !(e.target instanceof Element && e.target.closest(match) && e.currentTarget.contains(e.target.closest(match)))) return;
        if (!decide(ui, { item, kind })) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      {children}
    </span>
  );
}
