import type { RouterLane, RouterTicket, TicketVerdict } from "@/components/ui/some-uiux/ticket-router/ticket-router";

/** A small hotel's guest messages. Names and rooms are invented. */
export const HOTEL_LANES: RouterLane[] = [
  { id: "desk", label: "Front desk", people: ["Ines", "Marco"], count: 11 },
  { id: "house", label: "Housekeeping", people: ["Ade", "Suki"], count: 7 },
  { id: "maint", label: "Maintenance", people: ["Tomasz"], count: 4 },
  { id: "food", label: "Restaurant", people: ["Lou"], count: 3 },
];

type Sample = RouterTicket & { verdict: TicketVerdict };

const SAMPLES: Sample[] = [
  { id: "t1", channel: "chat", from: "Room 412 · Okafor", at: "08:02", subject: "Can we check out at 2 instead of 11?", preview: "Our flight is late in the evening. Happy to pay if there is a fee.", verdict: { intent: "Late checkout", mood: "calm", confidence: 0.91, lane: "desk" } },
  { id: "t2", channel: "sms", from: "Room 208", at: "08:05", subject: "No hot water in the shower", preview: "Ran it for ten minutes and it is still cold. The kids need a bath before bed.", verdict: { intent: "Plumbing fault", mood: "upset", confidence: 0.98, lane: "maint" } },
  { id: "t3", channel: "email", from: "Priya Natarajan", at: "08:11", subject: "Gluten-free breakfast?", preview: "We arrive Friday for three nights. Is there a gluten-free option at breakfast, or should we bring our own?", verdict: { intent: "Dietary question", mood: "neutral", confidence: 0.88, lane: "food" } },
  { id: "t4", channel: "voicemail", from: "Room 117", at: "08:14", subject: "Extra pillows and a kettle", preview: "Could someone bring two more pillows and a kettle when you have a moment? Thanks.", verdict: { intent: "Room supplies", mood: "calm", confidence: 0.92, lane: "house" } },
  { id: "t5", channel: "chat", from: "Jonas Weber", at: "08:20", subject: "Charged for the minibar twice", preview: "My card shows the same amount twice from Tuesday. We only took two waters.", verdict: { intent: "Billing dispute", mood: "upset", confidence: 0.62, lane: "desk" } },
  { id: "t6", channel: "email", from: "Room 305 · Haddad", at: "08:26", subject: "Window will not close all the way", preview: "It is stuck about two fingers open and the room gets cold at night.", verdict: { intent: "Window repair", mood: "neutral", confidence: 0.87, lane: "maint" } },
  { id: "t7", channel: "sms", from: "Room 412 · Okafor", at: "08:31", subject: "Taxi at 6 tomorrow", preview: "Could the desk book a taxi to the airport for 6 am? Two bags.", verdict: { intent: "Transport booking", mood: "calm", confidence: 0.89, lane: "desk" } },
  { id: "t8", channel: "chat", from: "Mei Lin", at: "08:37", subject: "Something about last night", preview: "Not sure who to ask. There was a lot going on around the third floor after midnight.", verdict: { intent: "Noise complaint", mood: "upset", confidence: 0.41, lane: "desk" } },
  { id: "t9", channel: "email", from: "Room 221", at: "08:42", subject: "Room not made up today", preview: "We were out from 9 to 4 and the room still was not done when we got back.", verdict: { intent: "Missed cleaning", mood: "upset", confidence: 0.95, lane: "house" } },
  { id: "t10", channel: "voicemail", from: "Carlos Ruiz", at: "08:49", subject: "Table for six on Saturday", preview: "Hoping to book dinner for six at eight on Saturday, with one high chair.", verdict: { intent: "Dinner booking", mood: "calm", confidence: 0.96, lane: "food" } },
];

export const HOTEL_TICKETS: RouterTicket[] = SAMPLES.map(({ verdict: _v, ...t }) => (void _v, t));

/** A stand-in classifier: written answers for the samples after a short think. Nothing is sent. */
export function demoClassify(ticket: RouterTicket, { signal }: { signal: AbortSignal }, fail = false): Promise<TicketVerdict> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      if (fail) return reject(new Error("The classifier timed out."));
      const known = SAMPLES.find((s) => s.id === ticket.id)?.verdict;
      resolve(known ?? { intent: "General question", mood: "neutral", confidence: 0.55, lane: "desk" });
    }, 520 + ((ticket.subject.length * 37) % 300));
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });
}
