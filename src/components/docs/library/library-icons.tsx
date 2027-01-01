/** The library's own icons, drawn like the frame's (src/components/site/icons.tsx). */
const PATHS = {
  wall: <><rect x="4" y="4" width="9" height="9" rx="1.5" /><path d="M17 4h3v3h-3zM17 10h3v3h-3zM4 17h3v3H4zM10.5 17h3v3h-3zM17 17h3v3h-3z" /></>,
  names: <path d="M4 6h10M4 10.5h16M4 15h8M4 19.5h13" />,
  list: <path d="M4 7h16M4 12h11M4 17h7" />,
  filter: <><path d="M4 8h9m6 0h1M4 16h1m6 0h9" /><circle cx="16" cy="8" r="2.5" /><circle cx="8" cy="16" r="2.5" /></>,
  link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  theme: <><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.5 0 2-1 1.6-2.1-.5-1.6.4-2.9 2-2.9h2.2a2.7 2.7 0 0 0 2.7-2.8C20.3 7.5 16.7 3.5 12 3.5Z" /><path d="M7.7 12h.01M9.7 8h.01M14.3 7.7h.01" strokeWidth="2.4" /></>,
} as const;
export const LibraryIcon = ({ name }: { name: keyof typeof PATHS }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="site-ic">
    {PATHS[name]}
  </svg>
);
