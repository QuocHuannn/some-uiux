"use client";

import { useId } from "react";

export type AvatarState = "idle" | "listening" | "thinking" | "speaking" | "happy" | "worried";

const PUFFS = [
  [25, 57, 12],
  [36, 44, 15],
  [53, 36, 17],
  [70, 45, 14],
  [77, 57, 13],
  [50, 55, 19],
] as const;


const CSS = `
[data-su-wa-avatar] .su-wa-eyes { transform-box: fill-box; transform-origin: 50% 50%; }
[data-su-wa-avatar] .su-wa-eye { transform-box: fill-box; transform-origin: 50% 50%; }
[data-su-wa-avatar] .su-wa-body { transform-box: view-box; transform-origin: 50% 90%; }
@media (prefers-reduced-motion: no-preference) {
  [data-su-wa-avatar][data-state="idle"] .su-wa-eye { animation: su-wa-blink 4.6s infinite; }
  [data-su-wa-avatar][data-state="listening"] .su-wa-eye { animation: su-wa-wide 1.1s ease-in-out infinite; }
  [data-su-wa-avatar][data-state="listening"] .su-wa-body { animation: su-wa-lean 1.1s ease-in-out infinite; }
  [data-su-wa-avatar][data-state="thinking"] .su-wa-eyes { animation: su-wa-look 1.8s ease-in-out infinite; }
  [data-su-wa-avatar][data-state="thinking"] .su-wa-body { animation: su-wa-bob 1.8s ease-in-out infinite; }
  [data-su-wa-avatar][data-state="speaking"] .su-wa-body { animation: su-wa-talk .5s ease-in-out infinite; }
  [data-su-wa-avatar][data-state="worried"] .su-wa-body { animation: su-wa-shake .5s ease-in-out 2; }
}
[data-su-wa-avatar][data-state="happy"] .su-wa-eye { transform: scaleY(.28) translateY(-60%); }
[data-su-wa-avatar][data-state="worried"] .su-wa-eyes > g:first-child .su-wa-eye { transform: rotate(14deg) scaleY(.85); }
[data-su-wa-avatar][data-state="worried"] .su-wa-eyes > g:last-child .su-wa-eye { transform: rotate(-14deg) scaleY(.85); }
@keyframes su-wa-blink { 0%, 94%, 100% { transform: scaleY(1); } 97% { transform: scaleY(.1); } }
@keyframes su-wa-wide { 0%, 100% { transform: scale(1.1, 1.05); } 50% { transform: scale(1.25, 1.2); } }
@keyframes su-wa-lean { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-1.5px); } }
@keyframes su-wa-look { 0%, 100% { transform: translateX(-3px); } 50% { transform: translateX(3px); } }
@keyframes su-wa-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
@keyframes su-wa-talk { 0%, 100% { transform: scale(1, 1); } 50% { transform: scale(1.04, .96); } }
@keyframes su-wa-shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-1.5px); } 75% { transform: translateX(1.5px); } }
`;

const LABEL: Record<AvatarState, string> = { idle: "ready", listening: "listening", thinking: "thinking", speaking: "writing", happy: "pleased", worried: "worried" };

/** The cloud face of the assistant. Reads --su-accent; light and dark follow the page theme. */
export function WritingAvatar({ name, state, paused }: { name: string; state: AvatarState; paused?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const active = paused ? "idle" : state;
  const cloud = (dark: boolean) => {
    const clip = `${uid}${dark ? "d" : "l"}`;
    return (
      <svg aria-hidden="true" viewBox="0 0 100 100" className={dark ? "absolute inset-0 size-full hidden dark:block" : "absolute inset-0 size-full dark:hidden"}>
        <defs>
          <clipPath id={`c${clip}`}>
            <rect x="0" y="0" width="100" height="67.5" />
          </clipPath>
          <linearGradient id={`g${clip}`} gradientUnits="userSpaceOnUse" x1="30" y1="26" x2="70" y2="68">
            <stop offset="0" style={{ stopColor: dark ? "color-mix(in srgb, var(--su-accent, #fff) 29%, #14141c)" : "color-mix(in srgb, var(--su-accent, #f8f8fa) 12%, #f8f8fa)" }} />
            <stop offset="1" style={{ stopColor: dark ? "color-mix(in srgb, var(--su-accent, #fff) 28%, #14141c)" : "color-mix(in srgb, var(--su-accent, #d4d4d9) 14%, #d4d4d9)" }} />
          </linearGradient>
          <radialGradient id={`h${clip}`} gradientUnits="userSpaceOnUse" cx="30" cy="50" r="22">
            <stop offset="0" stopColor="#fff" stopOpacity="0.17" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <filter id={`b${clip}`} x="-30%" y="-100%" width="160%" height="300%">
            <feGaussianBlur stdDeviation="2.2" />
          </filter>
        </defs>
        <ellipse cx="50" cy="52" rx="40" ry="36" fill={dark ? "var(--su-accent, #fff)" : "var(--su-accent, #6b6c78)"} opacity={dark ? 0.12 : 0.14} style={{ filter: "blur(5px)" }} />
        {!dark && <ellipse cx="50" cy="76" rx="24" ry="3.6" fill="#2a2c45" opacity={0.16} filter={`url(#b${clip})`} />}
        <g className="su-wa-body">
          {dark && (
            <g clipPath={`url(#c${clip})`} fill="var(--su-accent, #fff)" stroke="var(--su-accent, #fff)" strokeWidth="2.2">
              {PUFFS.map(([cx, cy, r]) => (
                <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={r} ry={r} />
              ))}
            </g>
          )}
          <g clipPath={`url(#c${clip})`} fill={`url(#g${clip})`}>
            {PUFFS.map(([cx, cy, r]) => (
              <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={r} ry={r} />
            ))}
          </g>
          {dark && (
            <g clipPath={`url(#c${clip})`}>
              <mask id={`m${clip}`}>
                <g fill="#fff">
                  {PUFFS.map(([cx, cy, r]) => (
                    <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={r} ry={r} />
                  ))}
                </g>
              </mask>
              <rect x="0" y="0" width="100" height="100" fill={`url(#h${clip})`} mask={`url(#m${clip})`} />
            </g>
          )}
          <ellipse cx="50" cy="52.7" rx="16" ry="10.5" fill={dark ? "#181a20" : "#0c0e17"} />
          <g className="su-wa-eyes">
            {[45.6, 56.4].map((x) => (
              <g key={x}>
                {dark && <ellipse className="su-wa-eye" cx={x} cy="49.9" rx="3.4" ry="6" fill="#b9c4ff" opacity={0.55} style={{ filter: "blur(1.6px)" }} />}
                <ellipse className="su-wa-eye" cx={x} cy="49.9" rx="2.4" ry="5" style={{ fill: dark ? "#f8f8ff" : "color-mix(in srgb, var(--su-accent, #b9bac4) 80%, #b9bac4)" }} />
              </g>
            ))}
          </g>
        </g>
      </svg>
    );
  };
  return (
    <div data-su-wa-avatar="" data-state={active} className="relative mx-auto flex size-full select-none flex-col items-center" role="img" aria-label={`${name}, ${LABEL[active]}`}>
      <style>{CSS}</style>
      <div className="relative aspect-square w-full origin-[50%_62%] translate-y-0.5 scale-[1.18]">
        {cloud(false)}
        {cloud(true)}
      </div>
    </div>
  );
}
