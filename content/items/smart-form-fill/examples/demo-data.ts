import type { SmartFormFillField, SmartFormFillResult } from "@/components/ui/some-uiux/smart-form-fill/smart-form-fill";

/** A furniture shop's delivery desk. Phone numbers are in the 07700 900xxx range set aside for fiction; emails use example.net. */
export const DELIVERY_FIELDS: SmartFormFillField[] = [
  { id: "recipient", label: "Recipient", autoComplete: "name", placeholder: "Who signs for it", required: true },
  { id: "phone", label: "Phone", kind: "tel", autoComplete: "tel", placeholder: "07700 900000", required: true },
  { id: "email", label: "Email", kind: "email", autoComplete: "email", placeholder: "name@example.net" },
  { id: "order", label: "Order number", placeholder: "SR-00000", required: true },
  { id: "address", label: "Delivery address", kind: "multiline", autoComplete: "street-address", placeholder: "Flat, street, town, postcode", required: true },
  { id: "day", label: "Preferred day", placeholder: "Day and part of the day" },
  { id: "access", label: "Access notes", kind: "multiline", placeholder: "Stairs, lifts, parking, gates" },
];

const EMAIL_TEXT = `Hello, this is about order SR-20417 (the oak bookcase).

Could it come on Thursday morning? I'm Hannah Ilves, flat 3 on the second floor, 18 Wren Hollow Road, Elmsbury EB4 2QT. There's no lift and the stairs are narrow, so two people please.

Best number is 07700 900412, or the landline 01632 960021 after six.
hannah.ilves@example.net`;

const NOTES_TEXT = `call w/ Mr Okonkwo-Reyes re return pickup, order SR-19982
3 seat sofa, collect from 7 Lantern Yard, Elmsbury EB1 5NW
home Mon or Tue afternoons
side entrance, ring the bell twice
mob 07700 900877`;

export const DELIVERY_SAMPLES = [
  { label: "A customer email", text: EMAIL_TEXT },
  { label: "Phone call notes", text: NOTES_TEXT },
];

const ANSWERS: Record<string, SmartFormFillResult> = {
  [EMAIL_TEXT]: {
    recipient: { value: "Hannah Ilves", confidence: 0.95, source: "Hannah Ilves" },
    phone: { value: "07700 900412", confidence: 0.73, source: "07700 900412", note: "Two numbers in the text; took the one called best." },
    email: { value: "hannah.ilves@example.net", confidence: 0.93, source: "hannah.ilves@example.net" },
    order: { value: "SR-20417", confidence: 0.91, source: "SR-20417" },
    address: { value: "Flat 3, 18 Wren Hollow Road, Elmsbury EB4 2QT", confidence: 0.87, source: "18 Wren Hollow Road, Elmsbury EB4 2QT" },
    day: { value: "Thursday, morning", confidence: 0.62, source: "Thursday morning", note: "No date given, so this is the coming Thursday." },
    access: { value: "Second floor, no lift, narrow stairs: send two people", confidence: 0.84, source: "no lift and the stairs are narrow" },
  },
  [NOTES_TEXT]: {
    recipient: { value: "Okonkwo-Reyes", confidence: 0.58, source: "Mr Okonkwo-Reyes", note: "Only a surname in the notes." },
    phone: { value: "07700 900877", confidence: 0.95, source: "07700 900877" },
    order: { value: "SR-19982", confidence: 0.92, source: "SR-19982" },
    address: { value: "7 Lantern Yard, Elmsbury EB1 5NW", confidence: 0.89, source: "7 Lantern Yard, Elmsbury EB1 5NW" },
    day: { value: "Monday or Tuesday, afternoon", confidence: 0.74, source: "Mon or Tue afternoons", note: "Two days offered." },
    access: { value: "Use the side entrance and ring twice", confidence: 0.86, source: "side entrance, ring the bell twice" },
  },
};

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

/**
 * A stand-in reader for the demo. The two samples get hand-checked answers; any other text gets a few patterns
 * (order number, phone, email). Nothing is sent anywhere.
 */
export async function demoExtract(text: string, { signal }: { signal: AbortSignal }, fail = false): Promise<SmartFormFillResult> {
  await wait(900, signal);
  if (fail) throw new Error("The reader is busy. Try again in a moment.");
  const known = ANSWERS[text.trim()];
  if (known) return known;
  const pick = (re: RegExp, confidence: number) => {
    const m = text.match(re);
    return m ? { value: m[0].trim(), confidence, source: m[0].trim() } : undefined;
  };
  return {
    order: pick(/\b[A-Z]{2}-\d{4,6}\b/, 0.9),
    phone: pick(/(?:\+?\d[\d ]{8,14}\d)/, 0.75),
    email: pick(/[^\s@]+@[^\s@]+\.[a-z]{2,}/i, 0.95),
  };
}
