"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ShareAccess, type ShareAccessMember } from "@/components/ui/some-uiux/share-access/share-access";

export const title = "From a Share button";

const MEMBERS: ShareAccessMember[] = [
  { id: "a", name: "Rafael Costa", email: "rafael@kiln.example", role: "owner" },
  { id: "b", name: "Hana Kobayashi", email: "hana@kiln.example", role: "editor", pending: true },
];

const DocGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true" className="size-4 flex-none text-muted-foreground">
    <path d="M4 1.75h5.25L12.5 5v9.25H4zM9 1.75V5.25h3.5M6 8.25h4.5M6 10.75h3" />
  </svg>
);
const ShareGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <circle cx="11.5" cy="3.75" r="1.75" />
    <circle cx="4.5" cy="8" r="1.75" />
    <circle cx="11.5" cy="12.25" r="1.75" />
    <path d="M6 7.1 10 4.7M6 8.9l4 2.4" />
  </svg>
);

/** The panel opens under the document bar; Done or Escape closes it and focus goes back to Share. */
export default function FromAShareButtonExample() {
  const [open, setOpen] = useState(true);
  const [members, setMembers] = useState(MEMBERS);
  const shareBtn = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const close = () => {
    setOpen(false);
    shareBtn.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  return (
    <div className="mx-auto flex min-h-[520px] w-full max-w-[460px] flex-col gap-2 p-4 sm:p-6">
      <div className="flex min-w-0 items-center gap-2.5 rounded-full bg-card py-1.5 pr-1.5 pl-4 shadow-[0_0_0_1px_var(--border)]">
        <DocGlyph />
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">Kiln onboarding checklist</span>
        <Button ref={shareBtn} size="sm" icon={<ShareGlyph />} aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen((o) => !o)} className="rounded-full">
          Share
        </Button>
      </div>
      {open && (
        <div id={panelId} className="flex justify-end sm:pl-8">
          <ShareAccess
            title="Kiln onboarding checklist"
            members={members}
            onMembersChange={setMembers}
            selfId="a"
            defaultAccess="link"
            defaultLinkRole="commenter"
            directory={[
              { name: "Omar Siddiqui", email: "omar@kiln.example" },
              { name: "Olivia Brandt", email: "olivia.brandt@kiln.example" },
              { name: "Iris Novak", email: "iris@kiln.example" },
            ]}
            link="https://kiln.example/share/onboarding"
            onInvite={() => undefined}
            onDone={close}
          />
        </div>
      )}
    </div>
  );
}
