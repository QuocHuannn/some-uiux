/** @registry part-of="ai-workflow" */
/**
 * Neutral app glyphs for AI Workflow steps: line icons on a 16px grid in the text colour, no third-party marks.
 * Pass { name, icon } on a step for anything else.
 */
import type { ReactNode } from "react";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const AI_WORKFLOW_APPS = {
  form: {
    name: "Form",
    icon: (
      <svg {...S}>
        <rect x="3" y="2" width="10" height="12" rx="1.6" />
        <path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" />
      </svg>
    ),
  },
  mail: {
    name: "Email",
    icon: (
      <svg {...S}>
        <rect x="2" y="3.5" width="12" height="9" rx="1.6" />
        <path d="m2.5 4.5 5.5 4 5.5-4" />
      </svg>
    ),
  },
  ai: {
    name: "AI",
    icon: (
      <svg {...S}>
        <path d="M8 2.2c.4 2.6 1.2 3.4 3.8 3.8-2.6.4-3.4 1.2-3.8 3.8-.4-2.6-1.2-3.4-3.8-3.8 2.6-.4 3.4-1.2 3.8-3.8Z" />
        <path d="M12 10.2c.2 1.1.6 1.5 1.7 1.7-1.1.2-1.5.6-1.7 1.7-.2-1.1-.6-1.5-1.7-1.7 1.1-.2 1.5-.6 1.7-1.7Z" />
      </svg>
    ),
  },
  sheet: {
    name: "Spreadsheet",
    icon: (
      <svg {...S}>
        <rect x="2.5" y="2.5" width="11" height="11" rx="1.6" />
        <path d="M2.5 6.2h11M2.5 9.8h11M6.5 2.5v11" />
      </svg>
    ),
  },
  chat: {
    name: "Team chat",
    icon: (
      <svg {...S}>
        <path d="M3 3h10a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H7.2L4.5 13.4V11H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
        <path d="M5.5 6.2h5M5.5 8.2h3" />
      </svg>
    ),
  },
  phone: {
    name: "Text message",
    icon: (
      <svg {...S}>
        <rect x="4.5" y="1.8" width="7" height="12.4" rx="1.6" />
        <path d="M7.2 11.8h1.6" />
      </svg>
    ),
  },
  calendar: {
    name: "Calendar",
    icon: (
      <svg {...S}>
        <rect x="2.5" y="3.5" width="11" height="10" rx="1.6" />
        <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
      </svg>
    ),
  },
  webhook: {
    name: "Webhook",
    icon: (
      <svg {...S}>
        <circle cx="4.5" cy="11" r="1.8" />
        <circle cx="11.5" cy="11" r="1.8" />
        <circle cx="8" cy="4.5" r="1.8" />
        <path d="M7.1 6.1 5.3 9.4M8.9 6.1l1.8 3.3M6.3 11h3.4" />
      </svg>
    ),
  },
  doc: {
    name: "Document",
    icon: (
      <svg {...S}>
        <path d="M4 2h5l3 3v8.4a.6.6 0 0 1-.6.6H4.6a.6.6 0 0 1-.6-.6V2.6A.6.6 0 0 1 4.6 2Z" />
        <path d="M9 2v3h3M6 8.5h4M6 11h3" />
      </svg>
    ),
  },
  branch: {
    name: "Branch",
    icon: (
      <svg {...S}>
        <circle cx="4.5" cy="3.5" r="1.5" />
        <circle cx="4.5" cy="12.5" r="1.5" />
        <circle cx="11.5" cy="6.5" r="1.5" />
        <path d="M4.5 5v6M11.5 8c0 2.2-3 2-6.4 3.6" />
      </svg>
    ),
  },
} satisfies Record<string, { name: string; icon: ReactNode }>;

export type AiWorkflowAppId = keyof typeof AI_WORKFLOW_APPS;

const P = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
export const Play = () => (
  <svg {...P} strokeWidth={1.6} className="size-3.5">
    <path d="M5 3.6v8.8a.5.5 0 0 0 .76.43l7-4.4a.5.5 0 0 0 0-.86l-7-4.4A.5.5 0 0 0 5 3.6Z" fill="currentColor" stroke="none" />
  </svg>
);
export const StopGlyph = () => (
  <svg {...P} className="size-3.5">
    <rect x="4" y="4" width="8" height="8" rx="1.5" fill="currentColor" />
  </svg>
);
export const Check = () => (
  <svg {...P} strokeWidth={1.9} className="size-3.5">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
export const Alert = () => (
  <svg {...P} strokeWidth={1.6} className="size-3.5">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 5v3.4M8 10.8v.1" />
  </svg>
);
export const Plus = () => (
  <svg {...P} strokeWidth={1.6} className="size-3.5">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
export const Cross = () => (
  <svg {...P} strokeWidth={1.6} className="size-3.5">
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);
export const Retry = () => (
  <svg {...P} strokeWidth={1.6} className="size-3.5">
    <path d="M3 8a5 5 0 1 0 1.5-3.6M3 2.5v2.2h2.2" />
  </svg>
);
export const Search = () => (
  <svg {...P} strokeWidth={1.6} className="size-3.5">
    <circle cx="7" cy="7" r="4.2" />
    <path d="m10.2 10.2 3.3 3.3" />
  </svg>
);
export const Dot = () => (
  <svg {...P} className="size-3.5">
    <circle cx="8" cy="8" r="5.2" strokeWidth={1.4} strokeDasharray="2 2.2" />
  </svg>
);
