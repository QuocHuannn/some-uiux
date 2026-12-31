import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "receipt-printer",
  title: "Receipt Printer",
  description: "A pay button that prints the receipt. Paper waits in the slot along its top edge with the shop's name showing; once the payment is through, the receipt feeds up line by line over the order it replaces. Pull it and it tears off along the teeth, then copy, print or download it.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["The last step of a small checkout", "Paying a bill at a table or a counter", "A ticket, a donation or a tip that deserves a moment"],
  examples: [
    { title: "Receipt Printer", controls: ["The bank", "New order"], registry: ["receipt-printer"] },
    { title: "The table pays", controls: [], registry: ["receipt-printer"] },
    { title: "Your own payment and keeping", controls: ["Start again"], registry: ["receipt-printer", "button"] },
  ],
  registry: ["receipt-printer"],
  props: [
    {
      rows: [
        { name: "merchant", type: "string", description: "At the head of the paper. It already shows while the paper waits in the slot." },
        { name: "lines", type: "ReceiptLine[]", description: "What is paid for: `{ id, name, detail?, quantity?, amount }`. `amount` is the price of one in the smallest unit of the currency (cents; whole yen or dong); `quantity` may be a fraction, and each line is rounded to that unit. With no lines the button is off." },
        { name: "adjustments", type: "ReceiptAdjustment[]", default: "none", description: "Delivery, tax, a tip or a discount, `{ id, label, amount }`; a negative amount takes off. The subtotal and the total are worked out here." },
        { name: "details", type: "{ label, value }[]", default: "none", description: "Rows under the merchant: order number, date, table. Write dates as text, in the time zone you want." },
        { name: "note / code", type: "string", description: "The last line, and a code under a row of bars. The bars are decoration and do not scan." },
        { name: "currency / locale", type: "string", default: '"USD" / "en-US"', description: "How money is written, by `Intl.NumberFormat`." },
        { name: "onPay", type: "() => unknown", description: "Takes the payment. A promise keeps the button waiting. Return false or a reason to refuse; throwing refuses too." },
        { name: "status / error", type: '"idle" | "paying" | "paid" | "failed" / string', description: "Controlled state. `onPay` is then only told about the press (return its promise, and no second press counts until it settles), and `error` is the reason shown with \"failed\". Back to \"idle\" takes the receipt away and loads fresh paper." },
        { name: "defaultStatus", type: "same", default: '"idle"', description: 'First state when not controlled. "paid" shows the receipt printed, without playing it.' },
        { name: "onStatusChange", type: "(status) => void", description: "Each state the button goes through by itself." },
        { name: "onTear", type: "(receipt: ReceiptData) => void", description: "It was torn off, by hand or with the button. `receipt` has the lines, the total and the whole receipt as plain text, 36 characters wide." },
        { name: "keep", type: '("copy" | "print" | "download")[]', default: "all three", description: "Which buttons the torn receipt gets, in order." },
        { name: "onKeep", type: "(how, receipt) => unknown", description: "Keeps it your way: a PDF, an email. Without it, copy goes to the clipboard, print opens the print dialog with the receipt alone, and download saves a text file. Throw an Error to say it failed." },
        { name: "children", type: "ReactNode", description: "The order the receipt comes to lie over. It is inert while paying, and fades once paid." },
        { name: "footer", type: "ReactNode", description: "Under the button before paying: the card in use, the terms." },
        { name: "reserve", type: "boolean", default: "true", description: "Keeps room for the whole receipt from the start, so nothing moves. False keeps only the edge of the paper and grows when it prints." },
        { name: "labels", type: "Partial<ReceiptPrinterLabels>", description: "Every word of it; `pay`, `paid` and `retry` get the total as printed." },
        { name: "disabled / className / style", type: "boolean / string / CSSProperties", description: "`--su-paper` and `--su-paper-ink` in style change the paper." },
      ],
    },
  ],
  handles: [
    "The paper stops at every printed line, with a longer breath before the total. A long receipt feeds faster, so it never takes more than 2.6 s",
    "What was paid stays on the receipt, also when the basket is emptied right after. The bill is fixed when paying starts: a booking number that only exists after the payment cannot be printed on it",
    "The corner you take lifts first and the tear runs to the other one. Pull 84 px and it is off; let go earlier and it falls back",
    "Taking the paper, or pressing the button, while it still prints finishes the feed at once",
    "On touch it tears sideways, so the page still scrolls up and down over it",
    "Escape, a cancelled touch or a lost window puts a half-torn receipt back",
    "A refused payment jerks the paper, says why under the button and offers another go. A second press while it is paying does nothing, and a key held down counts once",
  ],
  states: [
    { state: "Ready", moves: "Nothing. The head of the paper shows in the slot", timing: "-" },
    { state: "Paying", moves: "A spinner on the button; the order cannot be changed", timing: "Until onPay settles" },
    { state: "Refused", moves: "The paper jerks in the slot", timing: "300 ms" },
    { state: "Paid", moves: "The receipt feeds up line by line, the order fades", timing: "Up to 2.6 s" },
    { state: "Pulling", moves: "One corner lifts, up to 7°", timing: "1:1" },
    { state: "Torn", moves: "It comes free and settles askew over the teeth", timing: "Spring, about 500 ms" },
    { state: "Reduced motion", moves: "The receipt fades in whole; tearing puts it aside at once", timing: "160 ms" },
  ],
  worksWith: [
    { slug: "receipt-card", title: "Receipt Card", note: "The plain bill, for billing history and emails." },
    { slug: "payment-form", title: "Payment Form", note: "The card details before it." },
    { slug: "ticket-tear", title: "Ticket Tear", note: "A ticket that is used up by tearing it." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The total is announced the moment the payment is through, not after the printing, and the whole receipt can be read from then on: a list of lines and a description list of sums.",
        "Tearing has a button under the paper. When it is pressed, the focus moves on to the first way of keeping the receipt, or to the pay button if there is none.",
        "Before it is paid the paper is hidden from assistive tech, so nobody hears a receipt that does not exist yet. The order is inert from the press on.",
        "The pay button keeps the focus while it waits and afterwards; it says busy, then paid.",
      ],
    },
  ],
  whenToUse: ["A payment that ends on the same screen, for a handful of lines."],
  whenNotToUse: ["A legal invoice: link the PDF, for example with [Receipt Card](/docs/receipt-card).", "Dozens of lines: the paper gets longer than the screen.", "Money already taken elsewhere, seen again later: show a still receipt."],
};

export default meta;
