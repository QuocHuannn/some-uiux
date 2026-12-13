/** Small flat food glyphs for the headline demos. The headline sets an SVG at 62% of its tile, on the muted fill. */

const tile = "block size-full";

export function Lemon() {
  return (
    <svg viewBox="7 7 34 34" className={tile} aria-hidden>
      <ellipse cx="24" cy="26" rx="13" ry="10.5" fill="#f5c932" transform="rotate(-24 24 26)" />
      <ellipse cx="20" cy="22" rx="4" ry="2.4" fill="#fde68a" transform="rotate(-24 20 22)" />
      <path d="M33 14c2-4 6-5 8-4-1 3-4 5-8 4z" fill="#5b8c3a" />
    </svg>
  );
}

export function Egg() {
  return (
    <svg viewBox="7 7 34 34" className={tile} aria-hidden>
      <path d="M24 9c7 0 12 10 12 18s-5 12-12 12-12-4-12-12S17 9 24 9z" fill="#c98a5b" />
      <ellipse cx="19.5" cy="21" rx="2.6" ry="4.4" fill="#e3b48f" />
    </svg>
  );
}

export function Garlic() {
  return (
    <svg viewBox="7 7 34 34" className={tile} aria-hidden>
      <path d="M24 12c-1 4-12 9-12 17 0 6 5 9 12 9s12-3 12-9c0-8-11-13-12-17z" fill="#f4f1ea" stroke="#d6cfc0" strokeWidth="1.2" />
      <path d="M24 13v24M18 20c-2 5-2 12 0 17M30 20c2 5 2 12 0 17" stroke="#d6cfc0" strokeWidth="1.2" fill="none" />
      <path d="M22 9h4l-1 4h-2z" fill="#a39d8c" />
    </svg>
  );
}

export function Tomato() {
  return (
    <svg viewBox="7 7 34 34" className={tile} aria-hidden>
      <circle cx="24" cy="27" r="12" fill="#e2553f" />
      <ellipse cx="19" cy="23" rx="3" ry="2" fill="#f08a76" />
      <path d="M24 15l-5-2 3 4-5 1 5 1M24 15l5-2-3 4 5 1-5 1" stroke="#4f8a3a" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Rice() {
  return (
    <svg viewBox="7 7 34 34" className={tile} aria-hidden>
      <path d="M9 24h30c0 8-6 14-15 14S9 32 9 24z" fill="#3f5f8a" />
      <path d="M11 24c1-6 6-10 13-10s12 4 13 10z" fill="#fbfaf6" />
      <path d="M17 19l2 1M23 17l2 1M29 19l2 1M20 22l2 1M26 21l2 1" stroke="#d9d4c5" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function Pan() {
  return (
    <svg viewBox="7 7 34 34" className={tile} aria-hidden>
      <circle cx="21" cy="26" r="12" fill="#3b3a38" />
      <circle cx="21" cy="26" r="9" fill="#c0442f" />
      <circle cx="18" cy="24" r="2.6" fill="#fff8e7" />
      <circle cx="18" cy="24" r="1.2" fill="#f6b72e" />
      <circle cx="24.5" cy="28.5" r="2.6" fill="#fff8e7" />
      <circle cx="24.5" cy="28.5" r="1.2" fill="#f6b72e" />
      <path d="M32 21l10-6" stroke="#3b3a38" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Pot() {
  return (
    <svg viewBox="7 7 34 34" className={tile} aria-hidden>
      <path d="M11 22h26v10c0 5-4 8-9 8h-8c-5 0-9-3-9-8z" fill="#8a6a3f" />
      <ellipse cx="24" cy="22" rx="13" ry="3.4" fill="#efe3c6" />
      <circle cx="20" cy="21.5" r="1.4" fill="#d6c193" />
      <circle cx="27" cy="22.5" r="1.4" fill="#d6c193" />
      <path d="M8 24h3M37 24h3" stroke="#8a6a3f" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
