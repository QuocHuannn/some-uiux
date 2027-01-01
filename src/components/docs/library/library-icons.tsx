/** The library's own icons, drawn like the frame's (src/components/site/icons.tsx). */
const PATHS = {
  grid: <><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>,
  list: <path d="M4 6h16M4 12h16M4 18h16" />,
  tree: <path d="M4 7h16M4 12h11M4 17h7" />,
  filter: <><path d="M4 8h9m6 0h1M4 16h1m6 0h9" /><circle cx="16" cy="8" r="2.5" /><circle cx="8" cy="16" r="2.5" /></>,
} as const;
export const LibraryIcon = ({ name }: { name: keyof typeof PATHS }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="site-ic">
    {PATHS[name]}
  </svg>
);
