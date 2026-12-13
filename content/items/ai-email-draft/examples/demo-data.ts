import { demoAvatar } from "@/components/ui/some-uiux/blocks/crm/template-crm/demo-avatars";
import type { DraftRequest, DraftResult, EmailFact, EmailMessage, EmailRecipient } from "@/components/ui/some-uiux/blocks/crm/ai-email-draft/ai-email-draft";

export const TO: EmailRecipient = { name: "Ivo Brandt", email: "ivo@quillmill.example.com", avatar: demoAvatar("Ivo Brandt") };
export const SUBJECT = "Re: Renewal terms for next year";

export const THREAD: EmailMessage[] = [
  {
    from: "Sana Whitfield",
    at: "2026-11-17T15:40:00Z",
    body: "Hi Ivo, attached is the revised quote for the renewal: Team plan, 24 seats, with the annual prepay option.",
  },
  {
    from: "Ivo Brandt",
    at: "2026-11-19T09:10:00Z",
    body: "Thanks for the revised quote. Finance would like to move from monthly to annual billing and asks whether the discount we discussed still applies if we add six more seats in January. They also need the security questionnaire answered before the 28th, so please send it over when you can.",
  },
];

export const FACTS: EmailFact[] = [
  { id: "plan", label: "Plan", value: "Team, 24 seats", source: "Billing" },
  { id: "renewal", label: "Renewal date", value: "Jan 31", source: "Contract" },
  { id: "discount", label: "Annual prepay discount", value: "12%", source: "Quote Q-2031" },
  { id: "seats", label: "Seats requested", value: "6 more in January", source: "Email thread" },
  { id: "security", label: "Security questionnaire", value: "due Nov 28", source: "Email thread" },
  { id: "call", label: "Last call", value: "Nov 12, pricing walkthrough", source: "Calls" },
];

const GREETING = { warm: "Hi Ivo,", direct: "Ivo,", formal: "Dear Ivo," } as const;
const SIGN_OFF = { warm: "Warmly,\nSana", direct: "Best,\nSana", formal: "Kind regards,\nSana Whitfield" } as const;
const OPENING = {
  warm: "Thanks for the quick reply, and for the clear note from your finance team.",
  direct: "Short answers to your three points.",
  formal: "Thank you for your reply and for passing on your finance team's questions.",
} as const;

/** A canned reply for the demo, shaped by tone, length and the instruction. */
export function demoDraft(req: DraftRequest): DraftResult {
  const t = req.tone;
  const paragraphs: string[] = [GREETING[t]];
  if (req.length !== "short") paragraphs.push(OPENING[t]);
  paragraphs.push(
    t === "direct"
      ? "The 12% annual prepay discount still applies with six more seats in January, which takes the quote to 30 seats on the Team plan."
      : "Yes, the 12% annual prepay discount still applies if you add six seats in January. The quote would then cover 30 seats on the Team plan.",
  );
  paragraphs.push(t === "formal" ? "We will return the completed security questionnaire before November 28." : "I will send the answers to the security questionnaire before November 28.");
  if (req.length !== "short") paragraphs.push("Your renewal is on January 31, so moving to annual billing from then keeps everything on a single invoice.");
  if (req.length === "long") {
    paragraphs.push(
      "If it helps your finance team, I can also send a side-by-side of monthly and annual billing for the 30 seats, with the discount applied, so they can see the total for the year before they sign. Nothing else in the contract changes: the same plan, the same support terms and the same renewal date.",
    );
  }
  if (req.instruction) paragraphs.push(`${req.instruction.replace(/[.\s]+$/, "")}.`);
  paragraphs.push(SIGN_OFF[t]);
  const factIds = ["discount", "plan", "seats", "security"];
  if (req.length !== "short") factIds.push("renewal");
  // The model cites an id the record does not have: the block drops it.
  factIds.push("budget-owner");
  return { body: paragraphs.join("\n\n"), factIds };
}

export const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
