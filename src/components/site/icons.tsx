/** The frame's icons: one stroke, one size (`.site-ic`). */
const PATHS = {
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  menu: <path d="M4 8h16M4 16h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  copy: <><rect x="8.5" y="8.5" width="12" height="12" rx="2.5" /><path d="M5 15.5A1.5 1.5 0 0 1 3.5 14V5A1.5 1.5 0 0 1 5 3.5h9A1.5 1.5 0 0 1 15.5 5" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  left: <path d="M19 12H5m6-6-6 6 6 6" />,
  right: <path d="M5 12h14m-6-6 6 6-6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  again: <><path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5" /><path d="M4 4v4.5h4.5" /></>,
  phone: <><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></>,
  out: <path d="M7 17 17 7m-8 0h8v8" />,
  pointer: <path d="m5 4 5.5 15 2.2-6.3L19 10.5Z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />,
  save: <path d="M6.5 4h11A1.5 1.5 0 0 1 19 5.5V20l-7-4.6L5 20V5.5A1.5 1.5 0 0 1 6.5 4Z" />,
} as const;
export type IconName = keyof typeof PATHS;

export const Icon = ({ name }: { name: IconName }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="site-ic">
    {PATHS[name]}
  </svg>
);

/** The bookmark, full when it is saved (site.css). */
export const SaveIcon = () => <Icon name="save" />;
