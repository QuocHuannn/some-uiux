import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "settings-layout",
  title: "Settings",
  description: "A settings layout with a grouped nav and seven ready pages: Profile, Security, Notifications, Billing, License key, API keys and Team members. Drafts with Save and Discard, confirmations for anything destructive, and the team rules that keep the last owner in place. Every action is a callback to your backend.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: [
    "Workspace settings page",
    "Account preferences",
    "Agent configuration",
    "Billing and team",
    "Danger zone"
  ],
  examples: [
    {
      title: "Settings",
      controls: [],
      registry: ["settings-layout"],
    },
    {
      title: "API keys",
      controls: ["Loading", "Reveal again"],
      registry: ["settings-layout"],
    },
    {
      title: "License key: featured",
      controls: [],
      registry: ["settings-layout"],
    }
  ],
  registry: [
    "settings-layout"
  ],
  props: [
    {
      rows: [
        {
          name: "SettingsLayout",
          type: "{ title?, description?, actions?, sections, active, onActiveChange?, hrefFor?, linkAs?, children }",
          description: "A sidebar nav from lg up, a scrolling tab row below (the active tab stays in view). With hrefFor the nav renders links with aria-current=\"page\"; linkAs swaps in your router's Link."
        },
        {
          name: "sections",
          type: "{ id, label, icon?, badge?, group? }[]",
          description: "badge shows a count after the label, e.g. pending invites. Items sharing a group sit under its heading in the sidebar and after a divider in the tab row."
        },
        {
          name: "SettingsSection",
          type: "{ title, description?, actions?, footer?, tone?, id? }",
          description: "A titled panel: actions sit right of the title, footer is a muted bar (put a SaveBar there). tone=\"danger\" tints it."
        },
        {
          name: "SettingsRow",
          type: "{ label, description?, htmlFor?, children }",
          description: "Label and help on the left, the control on the right; stacked on phones."
        },
        {
          name: "SaveBar",
          type: "{ dirty, saving?, result?, onSave, onDiscard?, hint? }",
          description: "Says \"You have unsaved changes\" while dirty, then \"Saved.\" or the error. While dirty, leaving the page asks first (useUnsavedWarning)."
        },
        {
          name: "DangerZone",
          type: "{ title?, description?, children }",
          description: "A danger-toned section; one SettingsRow per destructive action."
        }
      ]
    }
  ],
  handles: [
    "Lays out a page title, a section nav and the content, with the nav as a sticky sidebar from lg up and a scrolling tab row below.",
    "Builds the nav from a sections array of id, label, icon, badge and group, and draws a heading or a divider wherever the group changes.",
    "Renders nav items as buttons that call onActiveChange, or as links through hrefFor and linkAs for routed settings.",
    "Keeps the active tab visible in the mobile row by scrolling that row sideways only, never the page.",
    "Provides SettingsSection, SettingsRow and DangerZone: a titled panel with a footer, a label-and-control row, and a red-bordered panel with one action per row.",
    "Ships SaveBar with useUnsavedWarning, which shows the unsaved-change line, enables Save only when dirty and asks the browser to confirm before a reload."
  ],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "API keys: rotate and loading",
      paragraphs: [
        "With `onRotate`, each key's menu offers Rotate secret: one confirm under the row, then the new secret once, the same way a new key shows it. Every callback gets an AbortSignal as its last argument; cancelling, closing the panel or leaving the page aborts it, and a late answer is dropped. Handlers that ignore it keep working.",
        "![Settings preview]",
        "Loading",
        "### License key: featured",
        "![Settings preview]",
        "### Layout and sections",
        "SettingsLayout",
        "`{ title?, description?, actions?, sections, active, onActiveChange?, hrefFor?, linkAs?, children }`",
        "A sidebar nav from lg up, a scrolling tab row below (the active tab stays in view). With hrefFor the nav renders links with aria-current=\"page\"; linkAs swaps in your router's Link.",
        "sections",
        "`{ id, label, icon?, badge?, group? }[]`",
        "badge shows a count after the label, e.g. pending invites. Items sharing a group sit under its heading in the sidebar and after a divider in the tab row.",
        "SettingsSection",
        "`{ title, description?, actions?, footer?, tone?, id? }`",
        "A titled panel: actions sit right of the title, footer is a muted bar (put a SaveBar there). tone=\"danger\" tints it.",
        "SettingsRow",
        "`{ label, description?, htmlFor?, children }`",
        "Label and help on the left, the control on the right; stacked on phones.",
        "SaveBar",
        "`{ dirty, saving?, result?, onSave, onDiscard?, hint? }`",
        "Says \"You have unsaved changes\" while dirty, then \"Saved.\" or the error. While dirty, leaving the page asks first (useUnsavedWarning).",
        "DangerZone",
        "`{ title?, description?, children }`",
        "A danger-toned section; one SettingsRow per destructive action.",
        "### Pages",
        "ProfileSettings",
        "`value { name, username?, email, bio?, avatarUrl? }, usernamePrefix?, description?, deleteDescription?`",
        "Callbacks`onSave, onAvatarUpload?, onAvatarRemove?, onChangeEmail? or onRequestEmailChange + onConfirmEmailChange, onDeleteAccount?`",
        "Draft with Save/Discard, username rules (username and bio show only when given), avatar preview while uploading, a built-in email change (address, then the code sent to it), delete behind typing the email.",
        "BillingSettings",
        "`plan, usage?, paymentMethod?, invoices?, changePlanHref?, changePlanLabel?, planNote?, showPaymentMethod?, badge?, price?, planBody?, planActions?, planActionsAt?, aside?, invoiceActionLabel?, invoicesEmpty?`",
        "Callbacks`onChangePlan?, onManageBilling?, onUpdatePayment?, onCancel?, onResume?, onOpenInvoice?, canOpenInvoice?`",
        "Status badge and renew/cancel/trial line, usage meters that warn at 80%, an expired-card warning, invoices with status and download, cancel at period end with confirm. onManageBilling opens your provider's portal and spins until it resolves. For plans your provider does not bill (a one-time order, a grant, a bank transfer), badge, price, planBody, planActions and aside replace parts of the plan card; invoices with a description show as a table, each row with its own action label.",
        "ApiKeysSettings",
        "`keys, scopes, defaultScopes?, expiryOptions?, environments?, idleAfterDays? (30), usageLabel?, holdMs? (1200), limit?, loading?, rotateNote?`",
        "Callbacks`onCreate, onRevoke, onRename?, onRotate? (each gets an AbortSignal last), revealKey?, onKeyRevealed?`",
        "Masked keys with scopes, last used and expiry badges. loading shows skeleton rows and holds Create. onRotate adds Rotate secret to the row menu (not for expired keys): a confirm that says what happens to the old secret (rotateNote), then the new secret once. A key's optional env (live or test) adds a badge and, with both in the list, a filter; the create form offers environments. Keys unused for idleAfterDays are marked Idle with a hint to revoke. Create unfolds inline and shows the secret once in a Secret Field (masked until revealed, Copy without showing it). Keys are listed with the same mask; for keys you store encrypted, revealKey(id, signal) turns each row into a Secret Field with hold to reveal and Copy, and onKeyRevealed(id, cause) hears every reveal and copy for an audit log. Each row expands to created by, last used from and an optional usage sparkline. Revoke is hold to revoke (mouse, touch or Space/Enter), release cancels; reduced motion gets a confirm step.",
        "TeamSettings",
        "`members, invites?, currentUserId, roles?, seats?`",
        "Callbacks`onInvite?, onRoleChange?, onRemove?, onResendInvite?, onCancelInvite?`",
        "Invite several addresses at once, role pickers limited by your role, no self role change, the last owner is protected, leave team, seat count.",
        "NotificationSettings",
        "`events, channels?, value { matrix, digest?, quietHours? }, title?, description?`",
        "Callbacks`onSave`",
        "Grouped event x channel switches, a row \"all\" box and per-channel header toggles, required events stay on, digest and quiet hours, Save/Discard. One channel renders a plain list with a switch per event.",
        "SecuritySettings",
        "`logins?, sessions?, loginsDescription?, sessionsDescription?`",
        "Callbacks`onConnect?, onDisconnect?, onSignOut?, onSignOutOthers?`",
        "Connected logins with Connect/Disconnect, active sessions with this device marked, sign out one or every other session.",
        "LicenseKeySettings",
        "`keys, usage? (with stats?), empty?, notice?, layout? (\"list\" | \"featured\"), plan?, hint?`",
        "Callbacks`onReveal?, onRegenerate?, onVisibleChange?, onKeyRevealed?`",
        "Each key in a Secret Field that can be shown again (unlike API keys): reveal, Copy without showing it, the mask back after 10 seconds, a copy or a blur, onKeyRevealed for an audit log, Regenerate behind a confirm, status and dates, a usage meter that resets on a new key. layout=\"featured\" shows the first key large with Copy key as the main action, the plan beside the status and the meter in a side panel with a few stats; other keys follow as rows.",
        "Every callback resolves to `{ ok: true, message? }` or `{ ok: false, error }`, and a thrown error is shown as a message instead of leaving a button spinning. The role and seat rules are UI guards only: enforce them on your server too."
      ]
    }
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
