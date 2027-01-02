"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { LayoutDashboard, LogOut } from "lucide-react";
import { useAuthUi } from "@/components/auth/auth-provider";
import { SITE_FONT } from "@/components/site/font";
import { usePicks } from "@/components/site/picks";
import { useSite } from "@/components/site/site-shell";
import { Alert } from "@/components/ui/some-uiux/alert";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { AuthRequestError, deleteAccount, signOut } from "@/lib/auth/client";
import { isAdmin, refreshSession, useAuth } from "@/lib/auth/store";

/** Sign-in errors arrive here as ?error=CODE (the Worker's errorCallbackURL). */
const ERRORS: Record<string, string> = {
  INVALID_TOKEN: "That sign-in link is not valid any more: it expired or was already used. Ask for a new one.",
  EXPIRED_TOKEN: "That sign-in link has expired. Ask for a new one.",
  ATTEMPTS_EXCEEDED: "That sign-in link was already used. Ask for a new one.",
  banned: "This account has been suspended.",
  access_denied: "Sign-in was cancelled.",
};

function errorMessage(search: string): string | null {
  const code = new URLSearchParams(search).get("error");
  if (!code) return null;
  return ERRORS[code] ?? "Sign-in didn't finish. Try again, or pick another sign-in method.";
}

const noSubscribe = () => () => {};

/** What the account is right now, in words, with what can be done about it; below it the picks, which need no account. */
function State({ title, children, actions }: { /** Unset while the session is being read: the same card, empty. */ title?: string; children?: ReactNode; actions?: ReactNode }) {
  const picks = usePicks().length;
  const { openPicks } = useSite();
  return (
    <div className="site-account">
      <section>
        {title ? (
          <>
            <h2 className="site-h3">{title}</h2>
            <p>{children}</p>
            {actions && <div>{actions}</div>}
          </>
        ) : (
          <div role="status" aria-label="Checking your session" className="site-kit mt-0! w-full flex-col">
            <Skeleton className="h-8 w-56 max-w-full rounded-[7px]" />
            <Skeleton className="h-5 w-80 max-w-full rounded-[6px]" />
          </div>
        )}
      </section>
      <section>
        <h2 className="site-h3">{picks ? `${picks} ${picks === 1 ? "pick" : "picks"}` : "Your picks"}</h2>
        <p>Things you picked are kept in this browser, with or without an account.</p>
        <div>
          <button type="button" className="site-btn" onClick={openPicks}>
            Open your picks
          </button>
        </div>
      </section>
    </div>
  );
}

/** The signed-in account (sign out, delete), or a way to sign in. */
export function AccountPanel() {
  const { status, user, gate } = useAuth();
  const ui = useAuthUi();
  // The query string is only known in the browser; server render and hydration see none.
  const search = useSyncExternalStore(noSubscribe, () => window.location.search, () => "");
  const [dismissed, setDismissed] = useState(false);
  const error = dismissed ? null : errorMessage(search);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState<"out" | "delete" | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const banner = error && (
    <Alert tone="danger" title="Couldn't sign you in" onDismiss={() => setDismissed(true)} className="site-kit mb-6 max-w-[40.5rem]">
      {error}
    </Alert>
  );

  if (status === "idle" || status === "loading") {
    return <State />;
  }
  if (status === "disabled") {
    return <State title="Accounts are off in this build">Copying code works without signing in here.</State>;
  }
  if (status === "unavailable") {
    return (
      <State
        title="Can't reach the sign-in service"
        actions={
          <button type="button" className="site-btn" data-fill="" onClick={() => void refreshSession()}>
            Try again
          </button>
        }
      >
        Copying still works while it&apos;s down. Try again in a moment.
      </State>
    );
  }
  if (status === "signed-out" || !user) {
    return (
      <>
        {banner}
        {gate ? (
          <State
            title="You're not signed in"
            actions={
              ui && (
                <button type="button" className="site-btn" data-fill="" onClick={() => ui.openSignIn()}>
                  Sign in
                </button>
              )
            }
          >
            Sign in to view and copy code on the site. Previews, docs, prompts and commands need no account.
          </State>
        ) : (
          <State
            title="Accounts aren't open yet"
            actions={
              <a href="/admin" className="site-btn">
                Admin sign-in
              </a>
            }
          >
            Copying code works without an account for now.
          </State>
        )}
      </>
    );
  }

  const name = user.name || user.email.split("@")[0];
  return (
    <>
      {banner}
      <State
        title={name}
        actions={
          <>
            {isAdmin(user) && (
              <a href="/admin" className="site-btn">
                <LayoutDashboard aria-hidden="true" className="site-ic" />
                Admin
              </a>
            )}
            <button
              type="button"
              className="site-btn"
              disabled={busy === "out"}
              onClick={async () => {
                setBusy("out");
                await signOut().catch(() => {});
                await refreshSession();
                setBusy(null);
              }}
            >
              <LogOut aria-hidden="true" className="site-ic" />
              Sign out
            </button>
            <button type="button" className="site-btn" onClick={() => setConfirm(true)}>
              Delete account
            </button>
          </>
        }
      >
        <span className="flex items-center gap-3">
          <Avatar label={name} src={user.image ?? undefined} size="lg" shape="circle" decorative />
          <span className="min-w-0 break-words">{user.email}</span>
        </span>
      </State>
      <Dialog
        open={confirm}
        onOpenChange={(open) => {
          setConfirm(open);
          if (!open) setDeleteError(null);
        }}
        size="sm"
        className={`site site-g site-plain site-kit site-ask-in ${SITE_FONT}`}
        title="Delete your account?"
        description="This removes your account, sessions, linked sign-ins and every recorded copy. It can't be undone."
        footer={
          <>
            <Button variant="secondary" data-autofocus="" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={busy === "delete"}
              onClick={async () => {
                setBusy("delete");
                setDeleteError(null);
                try {
                  await deleteAccount();
                  setConfirm(false);
                  await refreshSession();
                } catch (e) {
                  setDeleteError(
                    e instanceof AuthRequestError && (e.status === 400 || e.status === 401 || e.status === 403)
                      ? "For your safety this needs a recent sign-in. Sign out, sign in again, then delete."
                      : "Couldn't delete the account. Try again in a moment.",
                  );
                } finally {
                  setBusy(null);
                }
              }}
            >
              Delete account
            </Button>
          </>
        }
      >
        {deleteError && <Alert tone="danger">{deleteError}</Alert>}
      </Dialog>
    </>
  );
}
