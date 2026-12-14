"use client";

import { useState, useSyncExternalStore } from "react";
import { LayoutDashboard, LogOut, PlugZap } from "lucide-react";
import { useAuthUi } from "@/components/auth/auth-provider";
import { Alert } from "@/components/ui/some-uiux/alert";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Empty } from "@/components/ui/some-uiux/empty";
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
    <Alert tone="danger" title="Couldn't sign you in" onDismiss={() => setDismissed(true)} className="mb-4">
      {error}
    </Alert>
  );

  if (status === "idle" || status === "loading") {
    return (
      <div role="status" aria-label="Checking your session">
        <Skeleton className="h-[120px] rounded-2xl" />
      </div>
    );
  }
  if (status === "disabled") {
    return <Empty bordered icon={<PlugZap aria-hidden="true" />} title="Accounts are off in this build" description="Copying code works without signing in here." />;
  }
  if (status === "unavailable") {
    return (
      <Empty
        bordered
        title="Can't reach the sign-in service"
        description="Copying still works while it's down. Try again in a moment."
        actions={<Button onClick={() => void refreshSession()}>Try again</Button>}
      />
    );
  }
  if (status === "signed-out" || !user) {
    return (
      <>
        {banner}
        {gate ? (
          <Empty
            bordered
            title="You're not signed in"
            description="Sign in to view and copy code on the site. Previews and docs need no account."
            actions={ui && <Button onClick={() => ui.openSignIn()}>Sign in</Button>}
          />
        ) : (
          <Empty
            bordered
            title="Accounts aren't open yet"
            description="Copying code works without an account for now."
            actions={
              <a href="/admin" className={buttonClass("secondary", "md")}>
                Admin sign-in
              </a>
            }
          />
        )}
      </>
    );
  }

  const name = user.name || user.email.split("@")[0];
  return (
    <>
      {banner}
      <div className="flex flex-col gap-5 rounded-2xl border bg-card p-5 text-card-foreground sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <Avatar label={name} src={user.image ?? undefined} size="lg" shape="circle" decorative />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold">{name}</p>
            <p className="truncate text-[13.5px] text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin(user) && (
            <a href="/admin" className={buttonClass("secondary", "md")}>
              <LayoutDashboard aria-hidden="true" />
              Admin
            </a>
          )}
          <Button
            variant="secondary"
            icon={<LogOut aria-hidden="true" />}
            loading={busy === "out"}
            onClick={async () => {
              setBusy("out");
              await signOut().catch(() => {});
              await refreshSession();
              setBusy(null);
            }}
          >
            Sign out
          </Button>
          <Button variant="destructive" onClick={() => setConfirm(true)}>
            Delete account
          </Button>
        </div>
      </div>
      <Dialog
        open={confirm}
        onOpenChange={(open) => {
          setConfirm(open);
          if (!open) setDeleteError(null);
        }}
        size="sm"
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
