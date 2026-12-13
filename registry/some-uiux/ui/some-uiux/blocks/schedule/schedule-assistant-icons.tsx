/** @registry part-of="schedule-assistant" */
/* The small line icons the schedule assistant draws with. */
import type { ReactNode } from "react";

const Svg = ({ children, sw = 1.6 }: { children: ReactNode; sw?: number }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const GlobeIcon = () => (
  <Svg>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" />
  </Svg>
);
export const CheckIcon = ({ sw = 2.2 }: { sw?: number }) => (
  <Svg sw={sw}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);
export const SparkIcon = () => (
  <Svg sw={1.8}>
    <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
  </Svg>
);
