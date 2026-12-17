import type { HandoffBrief, HandoffEntry } from "@/components/ui/some-uiux/human-handoff/human-handoff";

export const AGENT = { name: "Maya Okafor", team: "Night desk", since: "21:44" };

export const BRIEF: HandoffBrief = {
  summary: "Locker B at Canal St 14 rejects the code for booking HB-20931; a remote reset did not reach the locker. The guest is outside with luggage.",
  facts: [
    { label: "Booking", value: "HB-20931, 3 nights" },
    { label: "Address", value: "Canal St 14, locker B" },
    { label: "Tried", value: "Code reset at 21:42, not applied" },
    { label: "Guest", value: "Ama Owusu" },
  ],
};

export const OPENING: HandoffEntry[] = [
  { id: "c1", author: "customer", text: "The code for locker B isn't working and I'm standing outside the building with my bags.", sentAt: "21:42" },
  { id: "a1", author: "ai", text: "That shouldn't happen. I sent a fresh code to the locker for booking HB-20931, but the locker still reports the old one, so the reset didn't reach it.", sentAt: "21:42" },
];

export const AGENT_LINES = [
  "Hi Ama, Maya from the night desk here. I've pushed a new code straight to locker B: 4179. It works for the next 30 minutes.",
  "If it still won't open, the spare key is in the key safe by the bike racks, same code.",
];
export const AGENT_CLOSE = "Glad you're in. I'll mark this solved; reply here if anything else comes up tonight.";
export const ASSISTANT_RETRY = "I can try the reset once more, or bring in someone from the night desk who can open the locker remotely.";
