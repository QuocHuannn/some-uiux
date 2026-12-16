import type { SunburstNode } from "@/components/ui/some-uiux/sunburst/sunburst";

type Leaf = [id: string, label: string, oct: number, nov: number];
type Branch = [id: string, label: string, children: (Leaf | Branch)[]];

/** Support tickets by product area, topic and detail, for two months. */
const TREE: Branch = ["all", "All tickets", [
  ["billing", "Billing", [
    ["billing/refunds", "Refunds", [["ref-dup", "Double charge", 412, 365], ["ref-cancel", "After cancel", 288, 341], ["ref-partial", "Partial month", 133, 120]]],
    ["billing/invoices", "Invoices", [["inv-tax", "Tax details", 246, 310], ["inv-po", "PO numbers", 97, 104]]],
    ["billing/plans", "Plan changes", [["plan-up", "Upgrade", 182, 236], ["plan-down", "Downgrade", 151, 128]]],
  ]],
  ["account", "Account", [
    ["account/login", "Sign-in", [["login-sso", "SSO setup", 324, 402], ["login-2fa", "Lost 2FA device", 210, 187], ["login-reset", "Password reset", 166, 149]]],
    ["account/seats", "Seats", [["seat-invite", "Invites", 141, 172], ["seat-remove", "Removals", 88, 93]]],
  ]],
  ["agents", "Agents", [
    ["agents/runs", "Failed runs", [["run-timeout", "Timeouts", 377, 298], ["run-tool", "Tool errors", 264, 352], ["run-quota", "Quota hit", 119, 171]]],
    ["agents/quality", "Answer quality", [["q-wrong", "Wrong answer", 205, 226], ["q-tone", "Tone", 64, 58]]],
    ["agents/setup", "Setup help", 238, 262],
  ]],
  ["integrations", "Integrations", [
    ["int/webhooks", "Webhooks", 173, 214],
    ["int/sync", "Calendar sync", 142, 96],
    ["int/import", "Imports", 108, 131],
  ]],
  ["other", "Other", [
    ["other/feature", "Feature requests", 156, 171],
    ["other/misc", "Uncategorised", 74, 61],
  ]],
]];

const build = (node: Leaf | Branch, month: 0 | 1): SunburstNode =>
  typeof node[2] === "number" ? { id: node[0], label: node[1], value: month ? (node as Leaf)[3] : (node as Leaf)[2] } : { id: node[0], label: node[1], children: (node as Branch)[2].map((k) => build(k, month)) };

export const OCTOBER = build(TREE, 0);
export const NOVEMBER = build(TREE, 1);

export const tickets = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(2)}k` : String(Math.round(v)));
