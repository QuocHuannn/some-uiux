import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "seat-manager",
  title: "Seat Manager",
  description:
    "The seats section of a per-seat billing page in one card. Avatars and a meter of seat cells show who holds a seat, people and pending invites, against the seats you pay for, with the free ones outlined. A stepper sets the new count while two rolling amounts show what is charged today for the days left in the period and what the next invoice will be, and nothing is charged until a confirm step names the amount. Pending invites can be sent again or withdrawn with an undo window, and when every seat is taken a one-press Add a seat appears.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["The seats panel on a team billing page", "Adding a seat at the moment an admin runs out", "Cleaning up stale invites that hold paid seats", "Showing the price of a seat change before paying"],
  examples: [
    { title: "Seat Manager", controls: ["Demo", "Start over"], registry: ["seat-manager", "button"] },
    { title: "Your billing API", controls: ["Next payment", "Succeeds Declined", "onQuoteChange"], registry: ["seat-manager", "segmented-control"] },
  ],
  registry: ["seat-manager"],
  props: [
    {
      rows: [
        { name: "plan", type: "{ name, seatPrice, interval?, currency?, seatLimit? }", default: "Team, $24 a seat a month, up to 20", description: "seatPrice is in cents for one interval (month or year). seatLimit caps the stepper (default 50); pressing past it explains the cap instead of going silent." },
        { name: "purchased", type: "number", default: "8", description: "Seats on the subscription now. A successful change becomes the new count inside the card." },
        { name: "members / memberCount", type: "{ id, name, avatar? }[] / number", default: "seven people", description: "Who holds a seat. Four show as avatars and the rest as +N; pass memberCount if you list only a handful of people for the avatar stack." },
        { name: "invites", type: "{ id, email, invitedBy?, sent? }[]", default: "one invite", description: "Pending invites. Each holds a seat, so the fewest seats allowed is people plus invites. sent is a short note like \"3 days ago\"." },
        { name: "period / today", type: "{ start, end } / string | Date", default: "Dec 4 to Jan 4, Dec 16", description: "The current billing period and the day proration counts from. Pass today from the server so both renders print the same amounts." },
        { name: "card / receiptEmail", type: "{ label?, last4 } | null / string", description: "Named in the footer and the done line. card null hides it." },
        { name: "onUpdateSeats", type: "(quote: SeatQuote, signal) => Promise<void>", description: "Called from Pay in the confirm step. SeatQuote is { from, to, change, chargeToday, nextInvoice, daysLeft, periodDays, renewsOn }, amounts in cents. A rejected Error puts its message in the footer, beside Try again." },
        { name: "onResendInvite", type: "(invite, signal) => Promise<void>", description: "Send again. The button spins, then reads Sent for a moment." },
        { name: "onRevokeInvite / undoSeconds", type: "(invite, signal) => Promise<void> / number", default: "4", description: "Withdraw frees the seat at once and shows Undo; the callback fires after Undo expires, or at once when the card goes away meanwhile, and a rejected promise restores the row. Leaving does not abort its signal: the person was told the invite is withdrawn." },
        { name: "onQuoteChange / onSeatsChange / onPhaseChange", type: "functions", description: "The quote on every stepper change (swap in your processor's own preview here), the new count after a change lands, and every footer phase: idle, confirm, saving, done or error." },
        { name: "autoPlay", type: "boolean", default: "true for the sample with no handlers", description: "A loop that adds a seat, pays, sends the invite again and starts over, while the card is on screen. Any press, key or focus inside the card stops it. Never under reduced motion." },
        { name: "quoteSeats", type: "(from, to, plan, period, today) => SeatQuote", description: "The math the card shows, exported for your server: added seats cost change × seatPrice × daysLeft / periodDays, rounded to the cent; removed seats cost nothing now and leave the next invoice." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of workspace, plan, purchased, members, memberCount, invites, period, card or receiptEmail is given. Pass one, and what is missing is left out. Prices need plan, and what is due today needs period." },
      ],
    },
  ],
  handles: [
    "Seat cells for people, invites, free seats, seats being added (a light tint inside a ring, growing in from the left) and seats leaving at renewal (hatched); past 40 seats the cells merge into one segment per kind",
    "Both amounts and the count roll digit by digit; the notes beside them say how many days are left or that a removal waits for renewal",
    "Hold plus or minus to keep stepping: it repeats after 380ms, then every 70ms",
    "One line under the meter always says where things stand: free seats, a full workspace with Add a seat, the plan cap, or why the count cannot go lower",
    "Withdraw strikes the address through and swaps in Undo; when the window closes the row folds away",
    "Emails and notes truncate, amounts never wrap; under 460px of card width the notes beside the amounts hide",
  ],
  states: [
    { state: "Full", moves: "Amber line with Add a seat; pressing it moves focus to the count", timing: "160ms swap" },
    { state: "Changing", moves: "Cells grow in or hatch; amounts roll", timing: "240ms grow, 420ms roll" },
    { state: "Confirm", moves: "Footer names today's charge and the new total; focus on Pay", timing: "instant" },
    { state: "Saving", moves: "Shimmering status; Pay spins and keeps focus", timing: "until the promise settles" },
    { state: "Done / Error", moves: "Green line with the receipt address, or the error with Try again on the same button", timing: "instant" },
    { state: "Withdrawn invite", moves: "Struck through with Undo, then folds away", timing: "4s window, 240ms fold" },
    { state: "Reduced motion", moves: "No rolls, cell growth or folds and no demo loop; every state and focus move stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "invite-members", title: "Invite Members", note: "Where the invites come from once a seat is free." },
    { slug: "member-roles-table", title: "Member Roles Table", note: "Roles and permissions for the same people." },
    { slug: "template-billing", title: "Billing", note: "The full billing pages this card can sit in." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a section named by its heading. The count is a spinbutton with its bounds and a spoken value like 9 seats: arrows step by one, Page Up and Page Down by five, Home and End jump to the fewest allowed and the plan cap. At a bound the buttons stay focusable (aria-disabled) and the line under the meter says why.",
        "The meter is one image with a full sentence (taken, people, invites, free, being added); the legend repeats it in text, so colour is never the only cue. Rolling numbers give screen readers the plain value.",
        "Focus follows the flow: Review change to Pay, Back to Review change, a landed change back to Review change, Add a seat to the count, Withdraw to Undo, Undo to Withdraw, and to the Waiting to join heading when an undo window closes while Undo has focus. Pay, its spinner and Try again are one button, so focus never drops.",
        "One polite region speaks what the reader does, with a note when nothing was charged or sent because no handler is wired. The demo loop says nothing.",
      ],
    },
    {
      title: "Proration",
      paragraphs: [
        "quoteSeats is a daily estimate. If your processor prices the change itself, call its preview from onQuoteChange and charge the processor's number on the server; treat the card's amounts as a preview.",
      ],
    },
  ],
  whenToUse: ["Per-seat plans where an admin adds or removes seats and should see the cost first.", "Showing that pending invites hold paid seats, and freeing them."],
  whenNotToUse: [
    "Roles and permissions across many members: use [Member Roles Table](/docs/member-roles-table).",
    "Usage or credit billing: use [Credits Wallet](/docs/credits-wallet) or [Usage Meter](/docs/usage-meter).",
    "Choosing between plans: use [Pricing Plans](/docs/pricing-plans).",
  ],
};

export default meta;
