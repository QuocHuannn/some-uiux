"use client";

import { useState } from "react";
import { SettingsLayout, type SettingsNavItem } from "@/components/ui/some-uiux/blocks/settings/settings-layout";
import { ProfileSettings, type ProfileValue } from "@/components/ui/some-uiux/blocks/settings/settings-profile";

export const title = "Settings";
export const flush = true;

const glyph = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const SECTIONS: SettingsNavItem[] = [
  { id: "profile", label: "Profile", group: "Account", icon: glyph("M8 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM3.5 14c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5") },
  { id: "security", label: "Security", group: "Account", icon: glyph("M8 2 3 4v4c0 3 2 5 5 6 3-1 5-3 5-6V4z") },
  { id: "notifications", label: "Notifications", group: "Account", icon: glyph("M4 11V7.5a4 4 0 0 1 8 0V11l1 1.5H3L4 11zM6.5 14h3") },
  { id: "billing", label: "Billing", group: "Workspace", icon: glyph("M2 4.5h12v7H2zM2 7h12") },
  { id: "license", label: "License", group: "Workspace", icon: glyph("M3 3h10v10H3zM5.5 6.5h5M5.5 9.5h3") },
  { id: "api-keys", label: "API keys", group: "Workspace", icon: glyph("m7.7 8.3 6-6M11.5 4.5l1.5 1.5M5.5 7.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z") },
  { id: "team", label: "Team", group: "Workspace", badge: 1, icon: glyph("M6 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM2 13c0-2 1.8-3.5 4-3.5s4 1.5 4 3.5M11 7a1.6 1.6 0 1 0 0-3.2M12 9.6c1.3.4 2 1.6 2 3.4") },
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function SettingsExample() {
  const [active, setActive] = useState("profile");
  const [value, setValue] = useState<ProfileValue>({ name: "Mina Okafor", username: "mina", avatarUrl: "/demo/avatars/jonas-berg.svg", email: "mina@northwind.dev", bio: "Product analytics at Northwind." });
  return (
    <div className="p-4">
    <div className="rounded-2xl border bg-background p-6">
    <SettingsLayout title="Settings" description="Northwind workspace" sections={SECTIONS} active={active} onActiveChange={setActive}>
      <ProfileSettings
        value={value}
        usernamePrefix="northwind.dev/"
        onChangeEmail={() => {}}
        onAvatarUpload={async () => ({ ok: false, error: "This is a demo: nothing is uploaded." })}
        onAvatarRemove={async () => ({ ok: true })}
        onDeleteAccount={async () => {
          await sleep(600);
          return { ok: false, error: "This is a demo: nothing is deleted." };
        }}
        onSave={async (next) => {
          await sleep(500);
          setValue((v) => ({ ...v, ...next }));
          return { ok: true, message: "Saved." };
        }}
      />
    </SettingsLayout>
    </div>
    </div>
  );
}
