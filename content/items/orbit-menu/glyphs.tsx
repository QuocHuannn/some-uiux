/** Line glyphs for the Orbit Menu demos (20px grid). */

const svg = { viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const OrbitGlyphs = {
  pin: (
    <svg {...svg}>
      <path d="M12.5 3.5 16.5 7.5l-2.75 1-2.5 2.5.5 3.5-1.25 1.25-6.25-6.25L5.5 8.25 9 8.75l2.5-2.5zM7.5 12.5 3.5 16.5" />
    </svg>
  ),
  link: (
    <svg {...svg}>
      <path d="M8.5 11.5a3 3 0 0 0 4.25 0l2.5-2.5a3 3 0 0 0-4.25-4.25l-.75.75M11.5 8.5a3 3 0 0 0-4.25 0l-2.5 2.5a3 3 0 0 0 4.25 4.25l.75-.75" />
    </svg>
  ),
  copy: (
    <svg {...svg}>
      <rect x="7" y="7" width="9.5" height="9.5" rx="2" />
      <path d="M13 7V5.5A2 2 0 0 0 11 3.5H5.5a2 2 0 0 0-2 2V11a2 2 0 0 0 2 2H7" />
    </svg>
  ),
  download: (
    <svg {...svg}>
      <path d="M10 3.5v9m-3.5-3.5L10 12.5 13.5 9M4 13.5v1.25c0 .97.78 1.75 1.75 1.75h8.5c.97 0 1.75-.78 1.75-1.75V13.5" />
    </svg>
  ),
  trash: (
    <svg {...svg}>
      <path d="M4 6h12M8 6V4.5h4V6m-6.25 0 .6 9.1c.06.8.73 1.4 1.53 1.4h4.24c.8 0 1.47-.6 1.53-1.4L14.25 6M8.5 9v4.5m3-4.5v4.5" />
    </svg>
  ),
  heart: (
    <svg {...svg}>
      <path d="M10 16s-6-3.6-6-8a3.25 3.25 0 0 1 6-1.75A3.25 3.25 0 0 1 16 8c0 4.4-6 8-6 8z" />
    </svg>
  ),
  folder: (
    <svg {...svg}>
      <path d="M3.25 6c0-.7.55-1.25 1.25-1.25h3.6l1.65 1.75h5.75c.7 0 1.25.55 1.25 1.25v6.75c0 .7-.55 1.25-1.25 1.25h-11c-.7 0-1.25-.55-1.25-1.25z" />
    </svg>
  ),
  archive: (
    <svg {...svg}>
      <rect x="3.5" y="4" width="13" height="3.5" rx="1" />
      <path d="M4.5 7.5v7.25c0 .7.55 1.25 1.25 1.25h8.5c.7 0 1.25-.55 1.25-1.25V7.5M8.5 10.5h3" />
    </svg>
  ),
};
