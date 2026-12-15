/** Closed outline glyphs for the Liquid Tab Bar demos (20px grid): inside the lens they fill in. */

const svg = { viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const TabGlyphs = {
  home: (
    <svg {...svg}>
      <path d="M3.75 8.6 10 3.75l6.25 4.85v6.9a1.25 1.25 0 0 1-1.25 1.25h-2.5V12.5h-5v4.25H5a1.25 1.25 0 0 1-1.25-1.25z" />
    </svg>
  ),
  bookmark: (
    <svg {...svg}>
      <path d="M5.5 4.25c0-.7.55-1.25 1.25-1.25h6.5c.7 0 1.25.55 1.25 1.25V16.5L10 13.25 5.5 16.5z" />
    </svg>
  ),
  chat: (
    <svg {...svg}>
      <path d="M3.75 9.5c0-3 2.8-5.5 6.25-5.5s6.25 2.5 6.25 5.5S13.45 15 10 15c-.85 0-1.65-.15-2.4-.4L3.75 16l1-3.1a5.1 5.1 0 0 1-1-3.4z" />
    </svg>
  ),
  user: (
    <svg {...svg}>
      <circle cx="10" cy="6.75" r="3" />
      <path d="M4.25 16.25c.5-3 2.85-4.75 5.75-4.75s5.25 1.75 5.75 4.75z" />
    </svg>
  ),
  bell: (
    <svg {...svg}>
      <path d="M5.25 8.5a4.75 4.75 0 0 1 9.5 0v3.25l1.5 2.5H3.75l1.5-2.5z" />
      <path d="M8.25 16.5a1.9 1.9 0 0 0 3.5 0" />
    </svg>
  ),
  folder: (
    <svg {...svg}>
      <path d="M3.25 6c0-.7.55-1.25 1.25-1.25h3.6l1.65 1.75h5.75c.7 0 1.25.55 1.25 1.25v6.75c0 .7-.55 1.25-1.25 1.25h-11c-.7 0-1.25-.55-1.25-1.25z" />
    </svg>
  ),
  spark: (
    <svg {...svg}>
      <path d="M10 3.25c.5 3.4 1.9 4.85 5.25 5.25-3.35.5-4.75 1.9-5.25 5.25-.5-3.35-1.9-4.75-5.25-5.25 3.35-.4 4.75-1.85 5.25-5.25z" />
      <path d="M15 13.25c.2 1.3.75 1.85 2 2-1.25.2-1.8.75-2 2-.2-1.25-.75-1.8-2-2 1.25-.15 1.8-.7 2-2z" />
    </svg>
  ),
  chart: (
    <svg {...svg}>
      <rect x="3.5" y="10" width="3" height="6.25" rx="1" />
      <rect x="8.5" y="6.5" width="3" height="9.75" rx="1" />
      <rect x="13.5" y="3.75" width="3" height="12.5" rx="1" />
    </svg>
  ),
};
