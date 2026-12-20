/**
 * The logo (public/brand/logo.svg) in theme colours, as in the docs header, with the name beside it; `wordClassName`
 * styles the name (e.g. hides it, still read, where the bar is too narrow).
 */
export const Mark = ({ wordClassName }: { wordClassName?: string }) => (
  <span className="flex items-center gap-2.5 font-semibold tracking-[-0.01em]">
    <svg viewBox="0 0 64 64" aria-hidden="true" className="size-[26px] shrink-0">
      <rect width="64" height="64" rx="16" className="fill-foreground" />
      <rect x="14.75" y="14.75" width="23.5" height="23.5" rx="6.5" fill="none" className="stroke-background" strokeOpacity={0.4} strokeWidth={2} />
      <rect x="20.75" y="20.75" width="23.5" height="23.5" rx="6.5" fill="none" className="stroke-background" strokeOpacity={0.7} strokeWidth={2} />
      <rect x="26" y="26" width="24" height="24" rx="6.5" className="fill-background" />
      <path d="M38 31.5c.5 3.2 2.3 5 5.5 5.5-3.2.5-5 2.3-5.5 5.5-.5-3.2-2.3-5-5.5-5.5 3.2-.5 5-2.3 5.5-5.5z" fill="#7C6CFF" />
    </svg>
    <span className={wordClassName}>some-uiux</span>
  </span>
);

export const GithubIcon = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className="size-4">
    <path d="M8 .2a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.93-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.72 1.22 1.88.87 2.34.67.07-.52.28-.87.51-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 .2Z" />
  </svg>
);
