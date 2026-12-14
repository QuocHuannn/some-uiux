import type { NotificationItem } from "@/components/ui/some-uiux/blocks/application/notification-center";

const MIN = 60_000;
const HOUR = 60 * MIN;

/** A fixed "now" for the demo: 13:00 local today, so "5h ago" is still today and "1d" is yesterday. Read it after mount. */
export function demoNow() {
  const d = new Date();
  d.setHours(13, 0, 0, 0);
  return d.getTime();
}

export const LOCAL_TZ = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

const mara = { name: "Mara Lindqvist", src: "/demo/content/avatars/mara-lindqvist.svg" };
const tomas = { name: "Tomás Ortega", src: "/demo/content/avatars/tomas-ortega.svg" };

export function seedItems(now: number): NotificationItem[] {
  return [
    {
      id: "deploy",
      type: "agent",
      at: now - 4 * MIN,
      read: false,
      title: "Deploy v2.14 to production",
      body: "Release agent: 4 checks passed, 0 failed.",
      actor: { name: "Release agent", agent: true },
      state: "needs-approval",
      actions: [
        { id: "approve", label: "Approve", variant: "primary" },
        { id: "open", label: "Open run" },
      ],
    },
    { id: "mention", type: "mention", at: now - 38 * MIN, read: false, title: "Mara mentioned you in Export to CSV", body: "Can you check the column order before we merge?", actor: mara },
    {
      id: "tests",
      type: "agent",
      at: now - 2 * HOUR,
      read: true,
      title: "Tests on feat/export-csv",
      body: "Test agent: 212 passed in 3m 12s.",
      actor: { name: "Test agent", agent: true },
      state: "finished",
      actions: [{ id: "open", label: "Open run" }],
    },
    { id: "billing", type: "update", at: now - 5 * HOUR, read: true, title: "Billing settings changed", body: "Tomás turned on invoice emails for the workspace.", actor: tomas },
    {
      id: "migration",
      type: "agent",
      at: now - 24 * HOUR - 10 * MIN,
      read: false,
      title: "Database migration",
      body: 'Migration agent, step 3 of 5: column "owner_id" already exists.',
      actor: { name: "Migration agent", agent: true },
      state: "failed",
      actions: [{ id: "open", label: "Open run" }],
    },
  ];
}

export const OLDER = (now: number): NotificationItem[] => [
  { id: "older-1", type: "update", at: now - 26 * HOUR, read: true, title: "Weekly usage report is ready", body: "Your workspace used 41% of its monthly budget.", actor: tomas },
  { id: "older-2", type: "mention", at: now - 30 * HOUR, read: true, title: "Mara mentioned you in Plan view", body: "Looks good to me. Shipping Friday.", actor: mara },
];
