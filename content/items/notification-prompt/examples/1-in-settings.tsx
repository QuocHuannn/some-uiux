"use client";

import { useState, useSyncExternalStore } from "react";
import { MessageSquareText } from "lucide-react";
import { NotificationPrompt } from "@/components/ui/some-uiux/notification-prompt/notification-prompt";

export const title = "With the real browser prompt";

const neverChanges = () => () => {};

export default function InSettingsExample() {
  // What this browser says now; read after mount, never asked on load.
  const live = useSyncExternalStore(
    neverChanges,
    () => (window.isSecureContext && "Notification" in window ? Notification.permission : "unsupported"),
    () => null,
  );
  const [answered, setNow] = useState<string | null>(null);
  const now = answered ?? live;

  return (
    <div className="grid place-items-center px-4 py-10">
      <section aria-labelledby="np-settings" className="grid w-full max-w-md gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h3 id="np-settings" className="text-[14px] font-semibold">
            Comment threads
          </h3>
          <span className="text-[12px] text-muted-foreground">This browser: {now === null ? "…" : now === "default" ? "not asked yet" : now === "granted" ? "allowed" : now === "denied" ? "blocked" : "no notifications"}</span>
        </div>
        <NotificationPrompt
          compact
          snoozeDays={0}
          icon={<MessageSquareText />}
          labels={{ title: "Hear about replies as they land", allow: "Allow", later: "Later" }}
          onResult={(p) => setNow(p)}
        />
        {now === "granted" && <p className="text-[12.5px] text-muted-foreground">Notifications are already allowed here, so the prompt stays out of the way.</p>}
        {now === "unsupported" && <p className="text-[12.5px] text-muted-foreground">This browser has no notifications, so the prompt never shows.</p>}
      </section>
    </div>
  );
}
