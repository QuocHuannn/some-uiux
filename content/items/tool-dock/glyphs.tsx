/** Line glyphs for the Tool Dock demos (20px grid, 1.5 stroke). */

const svg = { viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const Glyphs = {
  pointer: (
    <svg {...svg}>
      <path d="M5 3.5 15.5 9l-4.6 1.3-1.6 4.7z" />
    </svg>
  ),
  hand: (
    <svg {...svg}>
      <path d="M7 10V4.75a1.25 1.25 0 0 1 2.5 0V9.5m0-.5V3.75a1.25 1.25 0 0 1 2.5 0V9.5m0-.5V5.25a1.25 1.25 0 0 1 2.5 0V11a5.5 5.5 0 0 1-5.5 5.5h-.4a5 5 0 0 1-3.9-1.9L3 11.6a1.3 1.3 0 0 1 2-1.6L7 12" />
    </svg>
  ),
  square: (
    <svg {...svg}>
      <rect x="4" y="4" width="12" height="12" rx="2" />
    </svg>
  ),
  circle: (
    <svg {...svg}>
      <circle cx="10" cy="10" r="6.25" />
    </svg>
  ),
  triangle: (
    <svg {...svg}>
      <path d="M10 4 16.5 15.5h-13z" />
    </svg>
  ),
  diamond: (
    <svg {...svg}>
      <path d="m10 3.5 6.5 6.5-6.5 6.5L3.5 10z" />
    </svg>
  ),
  line: (
    <svg {...svg}>
      <path d="M4.5 15.5 15.5 4.5" />
    </svg>
  ),
  arrow: (
    <svg {...svg}>
      <path d="M4.5 15.5 15.5 4.5M9 4.5h6.5V11" />
    </svg>
  ),
  pen: (
    <svg {...svg}>
      <path d="m12.5 4.5 3 3L7.25 15.75 3.5 16.5l.75-3.75z" />
    </svg>
  ),
  marker: (
    <svg {...svg}>
      <path d="m11 4 5 5-5.5 5.5H6.5L5 13v-4z" />
      <path d="M3.5 16.5h6" />
    </svg>
  ),
  eraser: (
    <svg {...svg}>
      <path d="m8.5 16 7.25-7.25a1.5 1.5 0 0 0 0-2.1l-2.4-2.4a1.5 1.5 0 0 0-2.1 0L3.5 12l4 4h8" />
      <path d="m7.5 8 4.5 4.5" />
    </svg>
  ),
  text: (
    <svg {...svg}>
      <path d="M4.5 5.5V4h11v1.5M10 4v12m-2.5 0h5" />
    </svg>
  ),
  note: (
    <svg {...svg}>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5V11l-5 5H5.5A1.5 1.5 0 0 1 4 14.5z" />
      <path d="M11 16v-3.5a1.5 1.5 0 0 1 1.5-1.5H16" />
    </svg>
  ),
  comment: (
    <svg {...svg}>
      <path d="M4 9.5C4 6.5 6.7 4 10 4s6 2.5 6 5.5-2.7 5.5-6 5.5c-.8 0-1.6-.1-2.3-.4L4 16l.9-3.1A5.2 5.2 0 0 1 4 9.5z" />
    </svg>
  ),
  frame: (
    <svg {...svg}>
      <path d="M6.5 3.5v13m7-13v13m-10-10h13m-13 7h13" />
    </svg>
  ),
  image: (
    <svg {...svg}>
      <rect x="3.5" y="4" width="13" height="12" rx="2" />
      <circle cx="7.5" cy="8" r="1.25" />
      <path d="m4 14 3.5-3.25 2.75 2.5L12.5 11l3.5 3" />
    </svg>
  ),
  laser: (
    <svg {...svg}>
      <circle cx="10" cy="10" r="2" />
      <path d="M10 3v2m0 10v2m7-7h-2M5 10H3m11.95-4.95-1.4 1.4m-7.1 7.1-1.4 1.4m9.9 0-1.4-1.4m-7.1-7.1-1.4-1.4" />
    </svg>
  ),
  star: (
    <svg {...svg}>
      <path d="m10 3.75 1.9 3.9 4.3.6-3.1 3 .75 4.25L10 13.5l-3.85 2 .75-4.25-3.1-3 4.3-.6z" />
    </svg>
  ),
};
