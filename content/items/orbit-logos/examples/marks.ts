// Invented marks for the demos: plain geometry on a 24 × 24 grid (even-odd fill), no real brands.
export const MARKS = {
  feed: "M4 18a2 2 0 1 1 4 0a2 2 0 1 1-4 0ZM4 10a10 10 0 0 1 10 10h-2.5A7.5 7.5 0 0 0 4 12.5ZM4 4a16 16 0 0 1 16 16h-2.5A13.5 13.5 0 0 0 4 6.5Z",
  bowtie: "M4 5l8 7-8 7ZM20 5l-8 7 8 7Z",
  lines: "M4 6h16v2.5H4ZM4 11h12v2.5H4ZM4 16h8v2.5H4Z",
  bell: "M12 3a6 6 0 0 1 6 6v5l2 3H4l2-3V9a6 6 0 0 1 6-6Zm-2 15h4a2 2 0 0 1-4 0Z",
  wing: "M2 8l10 6 10-6v3.5l-10 6-10-6Z",
  crescent: "M15 3a9 9 0 1 0 6 15.5A8 8 0 0 1 15 3Z",
  sail: "M11 3v14H4ZM13 6l7 11h-7ZM3 19h18v2H3Z",
  jar: "M8 3h8v3l2 3v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9l2-3Zm2 10a2 2 0 1 0 4 0a2 2 0 1 0-4 0Z",
  diamond: "M4 4h16v16H4ZM12 7l5 5-5 5-5-5Z",
  horn: "M3 10h4l9-5v14l-9-5H3ZM18 9.5a3 3 0 0 1 0 5Z",
  grid: "M4 4h7v7H4ZM13 4h7v7h-7ZM4 13h7v7H4ZM13 13h7v7h-7Z",
  ring: "M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18Zm0 4a5 5 0 1 0 0 10a5 5 0 1 0 0-10Z",
  bolt: "M13 2L5 14h6l-1 8 8-12h-6Z",
  drop: "M12 3c4 5 6 8.5 6 11a6 6 0 0 1-12 0c0-2.5 2-6 6-11Z",
  leaf: "M20 4C9 4 4 9 4 16v4h2v-3c4 0 12-2 14-13Z",
  star: "M12 3l2.6 6.2 6.4.5-4.9 4.2 1.5 6.3L12 16.8 6.4 20.2l1.5-6.3L3 9.7l6.4-.5Z",
} as const;
