"use client";

import { useEffect, useState } from "react";
import { NotaryOfficeTemplate } from "@/components/ui/some-uiux/blocks/templates/notary-office/notary-office";
import { CONSENT, COPY, OATH, OFFICE, WILL, type Act, type Busy, type BookingRequest, type Office, type Slot } from "@/components/ui/some-uiux/blocks/templates/notary-office/notary-office-data";
import { demoDiary } from "@/components/ui/some-uiux/blocks/templates/notary-office/notary-office-utils";

export const title = "Saturdays in Dawson Creek";
export const flush = true;

/** Another office under the same law: one person, two short openings a week, no second witness in the house. */
const OWN_WITNESS: Act = {
  ...WILL,
  fee: 29000,
  lead: 2,
  questions: WILL.questions.map((q) => (q.id === "witness" ? { ...q, ask: "Who comes along as second witness?", options: q.options.filter((o) => o.id === "own").map((o) => ({ ...o, label: "Somebody I know" })) } : q)),
};
const SATURDAYS: Office = {
  ...OFFICE,
  name: "Sanjit Rowan-Leclair",
  what: "Notary public in Dawson Creek, British Columbia",
  headline: "Come on Saturday. Bring the right people.",
  lead: "I work alone, so nobody here can be your second witness. Say what it’s about, and you’ll see who has to come along.",
  timeZone: "America/Dawson_Creek",
  dated: "Dawson Creek, British Columbia",
  contact: { phone: "250-555-0118", href: "tel:+12505550118", email: "sanjit@rowan-leclair.example", country: "CA" },
  address: { lines: ["Above the old seed store, 3 Elevator Row", "Dawson Creek, British Columbia"], how: "Outside stairs at the back, 14 steps. If you can’t climb them, ring, and I’ll come down: there’s a table in the store." },
  notary: { name: "Sanjit Rowan-Leclair", role: "Notary public, who watches you sign" },
  staff: undefined,
  hours: [
    { day: "wed", start: "16:00", end: "19:00" },
    { day: "sat", start: "09:00", end: "13:00" },
  ],
  acts: [{ ...OATH, fee: 4000 }, { ...COPY, fee: 3000 }, { ...CONSENT, fee: 4500 }, OWN_WITNESS],
  people: [{ name: "Sanjit Rowan-Leclair", line: "Drove the school bus for eleven years, and still says “everybody sitting?” before we start." }],
  seal: { top: "S. ROWAN-LECLAIR", bottom: "NOTARY PUBLIC" },
  small: "Sanjit Rowan-Leclair, his office and its fees are made up, and so is the phone number. The laws, taxes and public fees are real, and linked.",
};

/** It shows what a quiet demo would hide: the diary can’t be read at first, and the first time somebody books has just gone. */
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
let asked = false;
let lost: Slot | null = null;
const getDiary = async (from: string, to: string): Promise<Busy[]> => {
  const again = asked;
  await pause(600);
  if (!again) {
    asked = true;
    throw new Error("No connection");
  }
  return [...demoDiary(from, to), ...(lost ? [{ day: lost.day, from: lost.from, to: `${lost.from.slice(0, 3)}${lost.from.endsWith("00") ? "30" : "59"}` }] : [])];
};
const onBook = async (request: BookingRequest) => {
  await pause(900);
  if (!lost) {
    lost = request.slot;
    throw new Error("Somebody took that time a moment ago. What you typed is still here.");
  }
  return "RL-318";
};

export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    // Framed by the docs card, or opened on its own: either way the window is the page.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads where it runs on mount
    setWhere(window.self !== window.top || location.pathname.startsWith("/preview/") ? "frame" : "page");
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  if (where === "frame") return <NotaryOfficeTemplate office={SATURDAYS} getDiary={getDiary} onBook={onBook} storageKey="su:notary-office:saturdays" />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Saturdays in Dawson Creek preview" src={`/preview/template-notary-office/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
