"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { starPromptDue } from "@/lib/auth/star";
import { useAuth } from "@/lib/auth/store";
import { SignInDialog, type SignInReason } from "./sign-in-dialog";
import { StarPrompt } from "./star-prompt";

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
 * Mount once around the site (root layout). Holds the sign-in dialog and the star prompt, and reads the session on
 * the client after hydration. With NEXT_PUBLIC_AUTH_URL unset it renders only its children.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  // A page layout may mount one for its own route before the root layout does: the outer one wins.
  return useContext(AuthUiContext) ? children : <AuthUiRoot>{children}</AuthUiRoot>;
}

function AuthUiRoot({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const [signIn, setSignIn] = useState<{ open: boolean; reason: SignInReason }>({ open: false, reason: "default" });
  const [star, setStar] = useState(false);

  const openSignIn = useCallback((reason: SignInReason = "default") => setSignIn({ open: true, reason }), []);
  const afterCopy = useCallback(() => {
    if (starPromptDue()) setStar(true);
  }, []);
  const ui = useMemo<AuthUi>(() => ({ openSignIn, afterCopy }), [openSignIn, afterCopy]);
  const live = status !== "idle" && status !== "disabled";

  return (
    <AuthUiContext.Provider value={ui}>
      {children}
      {live && <SignInDialog open={signIn.open} reason={signIn.reason} onOpenChange={(open) => setSignIn((s) => ({ ...s, open }))} />}
      {live && star && <StarPrompt onClose={() => setStar(false)} />}
    </AuthUiContext.Provider>
  );
}
