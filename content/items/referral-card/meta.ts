import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "referral-card",
  title: "Referral Card",
  description:
    "A refer-a-friend program in one card: the person's invite link with Copy (and the device's share sheet where there is one), a field that turns typed or pasted addresses into chips and sends them, the credit earned so far rolling up as friends pay, a row of dots toward a bonus that lights up when it unlocks, and everyone invited with the step they reached. It is all worked out from the list you pass, so it follows your own records.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["A refer-a-friend page in account or billing settings", "Credit for each paying friend plus a bonus at a milestone", "Inviting friends by email from inside the product"],
  examples: [{ title: "Referral Card", controls: ["Next step for a friend", "The mail server is down", "Start over"], registry: ["referral-card", "button", "switch"] }],
  registry: ["referral-card"],
  props: [
    {
      rows: [
        { name: "link", type: "string", description: "The person's invite link. The part after the last slash is drawn in full colour; Copy link copies all of it." },
        { name: "reward / currency / locale", type: "number / string / string", default: '– / "USD" / "en-US"', description: "The amount both sides receive (whole units) and how money is written. The title, the line under it, the credit total and paid rows use it." },
        { name: "title / description", type: "string", description: "Replace \"Invite friends, both get $15\" and the line on what each side gets." },
        {
          name: "referrals",
          type: "Referral[]",
          description: "{ id, email, name?, stage: \"invited\" | \"joined\" | \"paid\", invitedAt }, newest first. Credit is paid × reward; the counts, the goal and the list come from it, and stage changes are announced.",
        },
        { name: "goal", type: "{ count, reward, note? }", description: "A bonus at a number of paying friends (one dot each, up to 12). Once reached it turns green, shows note and calls onGoal once." },
        {
          name: "onInvite",
          type: "(emails: string[], signal: AbortSignal) => Promise<unknown> | void",
          description: "Sends the chips. Resolve when they went out and add them to referrals; reject and the chips stay with your error's message. Aborted on unmount. Without it the field is hidden.",
        },
        { name: "sendLimit", type: "number", default: "10", description: "Most addresses in one send; the field turns down any past that and says why. Addresses already invited are refused too." },
        { name: "shareText / onShare", type: "string / (link) => void", description: "Text for the share sheet, and a call after a share. The Share button shows only where the device has a share sheet." },
        { name: "onCopy / onGoal", type: "(link) => void / (goal) => void", description: "Copy link succeeded, and the goal was reached (called once)." },
      ],
    },
    {
      title: "Helpers",
      rows: [{ name: "referralCounts(referrals)", type: "{ invited, joined, paid }", description: "The same counts the card shows. Joined in the card counts everyone who signed up, paid or not." }],
    },
  ],
  handles: [
    "Shows the link with its code picked out, copies it with a check, and offers the share sheet on devices that have one",
    "Turns addresses into chips on Enter, comma, space or paste, refuses bad, repeated or already-invited ones with a reason, and sends with Enter on an empty field or Send",
    "On a failed send the chips stay, with the reason under the field; a good send clears them and confirms",
    "Rolls the credit total and the counts to their new values, fills a dot for each paying friend, and marks the bonus unlocked",
    "Lists everyone invited with the step they reached as a word and three small bars; new invites slide in at the top",
  ],
  states: [
    { state: "Credit and counts", moves: "Digits roll to the new value, one place after another", timing: "420ms" },
    { state: "Friend moves on", moves: "The stage word settles in with a 4px rise and the next bar fills", timing: "180ms / 280ms" },
    { state: "Goal", moves: "Dots fill left to right, then the box and dots turn green with the unlocked line", timing: "280ms, 40ms apart" },
    { state: "New invite", moves: "The row grows in at the top of the list", timing: "410ms" },
    { state: "Reduced motion", moves: "Numbers, words and colours change in place; every state stays", timing: "instant" },
  ],
  worksWith: [
    { slug: "credits-wallet", title: "Credits Wallet", note: "Where the earned credit is spent." },
    { slug: "invite-members", title: "Invite Members", note: "For teammates who join the same workspace with a role." },
    { slug: "waitlist", title: "Waitlist", note: "For moving up a launch line by sharing, before there is a product to pay for." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a section named by its title. The link is plain text with a hidden \"Your invite link\" label; Copy link and Share are named buttons and Copy confirms itself.",
        "The email field has a visible label, and the line under it is its description: what to type, how many are in, and why an address was refused (with an alert glyph, not only red). Send keeps focus while it works.",
        "Counts are a description list; the bonus is a progress bar read as \"2 of 3 paying friends\"; each friend's step is a word, with the bars hidden from screen readers. A polite status announces sends, failures, friends who joined or paid and the unlock.",
      ],
    },
  ],
  whenToUse: ["A program where both sides get credit and the person wants to see what their invites earned.", "A bonus for reaching a number of paying friends."],
  whenNotToUse: ["Adding teammates with roles: use [Invite Members](/docs/invite-members).", "Partner payout reports across months and programs belong in a table."],
};

export default meta;
