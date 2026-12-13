"use client";

import { PiiRedaction } from "@/components/ui/some-uiux/pii-redaction/pii-redaction";

export const title = "PII Redaction";

const TEXT =
  "Draft a reply to Dana Whitfield (dana.whitfield@harbor.example, +1 415 555 0132) confirming the refund to card 4242 4242 4242 4242. The charge failed with key sk_test_51Hx9aQ2vT8eLm, what does that error mean?";

const NAMES = ["Dana Whitfield"];

/** A stand-in for your model call: it only ever sees placeholders and writes them back. */
function respond(masked: string) {
  const person = masked.match(/PERSON_\d+/)?.[0] ?? "there";
  const card = masked.match(/CARD_\d+/)?.[0] ?? "your card";
  const phone = masked.match(/PHONE_\d+/)?.[0];
  const secret = masked.match(/SECRET_\d+/)?.[0];
  const callBack = phone ? `, or call us back on ${phone}` : "";
  const keyNote = secret ? ` On the error: I only saw ${secret}, not the key itself, so I can’t tell which account it belongs to. A failed charge usually means the card was declined, not that the key is wrong.` : "";
  return `Hi ${person}, thanks for bearing with us. Your refund to ${card} is confirmed and should land within 5 to 10 business days. If anything looks off, just reply here${callBack}.${keyNote}`;
}

export default function Example() {
  return (
    <div className="mx-auto flex w-full justify-center px-0 py-6 sm:py-8">
      <PiiRedaction title="Support assistant" defaultValue={TEXT} names={NAMES} respond={respond} />
    </div>
  );
}
