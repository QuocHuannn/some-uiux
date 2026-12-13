import type { Logo } from "@/components/ui/some-uiux/blocks/marketing/logo-cloud";

// Neutral glyphs, one per tool: no third-party marks.
const g = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const MARKS: Record<string, React.ReactNode> = {
  Huddle: <svg {...g}><path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16h-8l-4.5 3.5V16H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 5z" /></svg>,
  Mail: <svg {...g}><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3.5 7l8.5 6 8.5-6" /></svg>,
  Drive: <svg {...g}><path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4.5l2 2.5H19a1.5 1.5 0 0 1 1.5 1.5v7.5A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z" /></svg>,
  Calendar: <svg {...g}><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>,
  Pagebook: <svg {...g}><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13" /></svg>,
  Tables: <svg {...g}><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><path d="M3.5 9.5h17M3.5 14.5h17M10 4.5v15" /></svg>,
  Ticketry: <svg {...g}><path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5V14a2 2 0 0 0 0-4z" /><path d="M14 6v12" strokeDasharray="2 2" /></svg>,
  "Main DB": <svg {...g}><ellipse cx="12" cy="6" rx="7" ry="2.5" /><path d="M5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5" /></svg>,
  Helpdesk: <svg {...g}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="3.5" /><path d="M6 6l3.5 3.5M14.5 14.5 18 18M18 6l-3.5 3.5M9.5 14.5 6 18" /></svg>,
  Trackline: <svg {...g}><path d="M12 3l9 9-9 9-9-9z" /><path d="M12 8.5 15.5 12 12 15.5 8.5 12z" /></svg>,
  Ledgerly: <svg {...g}><rect x="5" y="3.5" width="14" height="17" rx="2.5" /><path d="M5 15h14" /></svg>,
  Fieldnote: <svg {...g}><path d="M15.5 4.5l4 4L9 19l-5 1 1-5z" /></svg>,
};

export const LOGOS: Logo[] = Object.entries(MARKS).map(([name, mark]) => ({ name, mark }));
