"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Select } from "@/components/ui/some-uiux/select";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { useToast } from "@/components/ui/some-uiux/toast";
import { adminAction, type AdminActionName } from "@/lib/auth/client";
import type { AdminUser } from "./types";

export type QuickAction = "promote" | "demote" | "unban" | "revoke";

const DAY = 86_400;
/** Ban lengths: the value is Better Auth's `banExpiresIn` in seconds, "" for a ban with no end. */
const DURATIONS = [
  { value: String(DAY), label: "1 day" },
  { value: String(7 * DAY), label: "7 days" },
  { value: String(30 * DAY), label: "30 days" },
  { value: "", label: "Permanent" },
];

export interface UserActions {
  busy: boolean;
  run: (user: AdminUser, action: QuickAction) => Promise<void>;
  askBan: (user: AdminUser) => void;
  askDelete: (user: AdminUser) => void;
  /** The ban and delete dialogs: render once. */
  dialogs: ReactNode;
}

/**
 * The admin actions on a user, shared by the table's row menu and the details drawer. Ban asks for a reason and a
 * length; delete asks to confirm. `onDone` runs after each success with the action and its user, to refresh views.
 */
export function useUserActions(onDone: (action: AdminActionName, user: AdminUser) => void): UserActions {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [banning, setBanning] = useState<AdminUser | null>(null);
  const [reason, setReason] = useState("");
  const [duration, setDuration] = useState(DURATIONS[1].value);
  const [deleting, setDeleting] = useState<AdminUser | null>(null);

  const call = async (user: AdminUser, action: AdminActionName, body: Parameters<typeof adminAction>[1], message: string) => {
    setBusy(true);
    try {
      await adminAction(action, body);
      toast({ title: message, tone: "success" });
      onDone(action, user);
      return true;
    } catch (e) {
      toast({ title: "That didn't work", description: (e as Error).message, tone: "danger" });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const run = async (user: AdminUser, action: QuickAction) => {
    const userId = user.id;
    if (action === "promote") await call(user, "set-role", { userId, role: "admin" }, `${user.email} is now an admin`);
    else if (action === "demote") await call(user, "set-role", { userId, role: "user" }, `${user.email} is no longer an admin`);
    else if (action === "unban") await call(user, "unban-user", { userId }, `${user.email} is unbanned`);
    else await call(user, "revoke-user-sessions", { userId }, `${user.email} is signed out everywhere`);
  };

  const ban = async () => {
    if (!banning) return;
    const banReason = reason.trim();
    const length = DURATIONS.find((d) => d.value === duration)?.label.toLowerCase() ?? "";
    const ok = await call(
      banning,
      "ban-user",
      { userId: banning.id, ...(banReason ? { banReason } : {}), ...(duration ? { banExpiresIn: Number(duration) } : {}) },
      duration ? `${banning.email} is banned for ${length} and signed out` : `${banning.email} is banned and signed out`,
    );
    if (ok) setBanning(null);
  };

  const remove = async () => {
    if (!deleting) return;
    if (await call(deleting, "remove-user", { userId: deleting.id }, `${deleting.email} was deleted`)) setDeleting(null);
  };

  const dialogs = (
    <>
      <Dialog
        open={banning !== null}
        onOpenChange={(open) => !open && setBanning(null)}
        size="sm"
        title="Ban this user?"
        description={banning ? `${banning.email} is signed out and can't sign in until the ban ends.` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setBanning(null)}>
              Cancel
            </Button>
            <Button variant="destructive" loading={busy} onClick={() => void ban()}>
              Ban user
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4 py-2">
          <label className="flex flex-col gap-1.5 text-[13px]">
            <span className="font-medium">Reason</span>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Shown to the user when they try to sign in" rows={3} maxLength={300} data-autofocus="" />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px]">
            <span className="font-medium">Length</span>
            <Select value={duration} onChange={(e) => setDuration(e.target.value)} options={DURATIONS} />
          </label>
        </div>
      </Dialog>
      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        size="sm"
        title="Delete this user?"
        description={deleting ? `${deleting.email}, their sessions, linked sign-ins and events are removed for good.` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)} data-autofocus="">
              Cancel
            </Button>
            <Button variant="destructive" loading={busy} onClick={() => void remove()}>
              Delete user
            </Button>
          </>
        }
      />
    </>
  );

  return {
    busy,
    run,
    askBan: (user) => {
      setReason("");
      setDuration(DURATIONS[1].value);
      setBanning(user);
    },
    askDelete: setDeleting,
    dialogs,
  };
}
