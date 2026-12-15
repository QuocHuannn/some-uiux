"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { ConfirmMorph } from "@/components/ui/some-uiux/confirm-morph/confirm-morph";

export const title = "In a list";

interface Member {
  id: string;
  name: string;
  role: string;
  owner?: boolean;
}

const MEMBERS: Member[] = [
  { id: "m1", name: "Noor Haddad", role: "Owner", owner: true },
  { id: "m2", name: "Tomás Ferreira", role: "Editor" },
  { id: "m3", name: "Priya Raman", role: "Viewer, invited from the evaluation workspace" },
];

export default function InAListExample() {
  const [removed, setRemoved] = useState<string[]>([]);
  return (
    <div className="mx-auto w-full max-w-lg p-4 sm:p-6">
      <ul className="divide-y divide-border rounded-[14px] bg-card shadow-[0_0_0_1px_var(--border)]">
        {MEMBERS.map((m) => {
          const gone = removed.includes(m.id);
          return (
            <li key={m.id} className="flex min-w-0 items-center gap-3 px-3 py-2.5">
              <Avatar label={m.name} size="sm" />
              <div className="min-w-0 flex-1">
                <p className={gone ? "truncate text-[13.5px] font-medium text-muted-foreground line-through" : "truncate text-[13.5px] font-medium"}>{m.name}</p>
                <p className="truncate text-[12px] text-muted-foreground">{gone ? "Removed" : m.role}</p>
              </div>
              <ConfirmMorph
                size="sm"
                tone="neutral"
                confirmMode="countdown"
                countdownLabel="Removing in"
                label="Remove"
                prompt={`Remove ${m.name} from the workspace?`}
                confirmLabel="Remove"
                pendingLabel="Removing"
                doneLabel="Removed"
                errorLabel="Couldn’t remove"
                disabled={m.owner}
                resultTimeout={4000}
                onConfirm={() => setRemoved((r) => [...r, m.id])}
                onUndo={() => setRemoved((r) => r.filter((x) => x !== m.id))}
              />
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[12.5px] text-muted-foreground">Removing waits three seconds, so Cancel still works. The owner cannot be removed, and long questions are cut short to fit the row.</p>
    </div>
  );
}
