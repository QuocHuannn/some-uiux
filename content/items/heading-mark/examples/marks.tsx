import type { InlineMark } from "@/components/ui/some-uiux/heading-mark";

// Invented marks for the demo apps (no real logos): each a bare, filled shape that reads at cap height.
const svg = { viewBox: "0 0 24 24", "aria-hidden": true } as const;

export const CANVASLY: InlineMark = {
  label: "Canvasly",
  icon: (
    <svg {...svg}>
      <path d="M12 1.5c.6 5.6 4.9 9.9 10.5 10.5-5.6.6-9.9 4.9-10.5 10.5-.6-5.6-4.9-9.9-10.5-10.5C7.1 11.4 11.4 7.1 12 1.5Z" fill="#7c6cf2" />
    </svg>
  ),
};

export const PAGEBOOK: InlineMark = {
  label: "Pagebook",
  icon: (
    <svg {...svg}>
      <circle cx="12" cy="12" r="10.5" fill="#86efac" />
      <path d="M12 1.5a10.5 10.5 0 0 0 0 21Z" fill="#16a34a" />
    </svg>
  ),
};

export const TICKETRY: InlineMark = {
  label: "Ticketry",
  icon: (
    <svg {...svg}>
      <path d="M12 2.5 22.5 21h-21Z" fill="#f97316" />
      <path d="M12 10 16.6 18H7.4Z" fill="#fed7aa" />
    </svg>
  ),
};

export const HUDDLE: InlineMark = {
  label: "Huddle",
  icon: (
    <svg {...svg}>
      <path d="M12 2 22 10.5V22H2V10.5Z" fill="#0ea5e9" />
      <rect x="9.5" y="14" width="5" height="8" rx="1" fill="#e0f2fe" />
    </svg>
  ),
};

export const PAYLANE: InlineMark = {
  label: "Paylane",
  icon: (
    <svg {...svg}>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="#e11d48" />
      <path d="M7 15.5 12 8.5l5 7" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

export const MARKS: InlineMark[] = [CANVASLY, PAGEBOOK, TICKETRY, HUDDLE, PAYLANE];
