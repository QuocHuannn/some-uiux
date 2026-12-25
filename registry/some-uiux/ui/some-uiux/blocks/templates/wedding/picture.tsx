"use client";
/** @registry part-of="template-wedding" */
/**
 * The group photograph: one figure for every yes, the couple in the middle and the visitor's household beside them. A
 * guest who has not answered is a hole in the print, one who comes stands in it, one who cannot is a portrait on a stake.
 * `Frame` is the same picture cropped to one person, for the answer form.
 */
import { memo, useId, useMemo } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Person, Portrait, crowdLook, type Dress, type Look } from "./people";

export type Scene = "meadow" | "quay" | "jetty" | "steps" | "diner";
export type Answer = "yes" | "no";

const W = 2400;
const H = 560;
const MID = W / 2;
const v = (name: string) => `var(--ph-${name})`;

/** Colours by scene, day and night. Written as variables on the page root, so a photograph darkens with the theme. */
export const SCENE_LIGHT: Record<`--${string}`, string> = {
  "--ph-meadow-sky": "#b4d9ee", "--ph-meadow-far": "#8db9a9", "--ph-meadow-sea": "#4b8db4", "--ph-meadow-ground": "#7aa650", "--ph-meadow-ground2": "#6a9544", "--ph-meadow-house": "#b8432c", "--ph-meadow-trim": "#fdf8ee",
  "--ph-quay-sky": "#f7c078", "--ph-quay-far": "#d48a63", "--ph-quay-sea": "#c96d55", "--ph-quay-ground": "#8f6f5c", "--ph-quay-ground2": "#7b5d4c", "--ph-quay-house": "#6d2f2c", "--ph-quay-trim": "#f9dfa6",
  "--ph-jetty-sky": "#dcd6ee", "--ph-jetty-far": "#a3a8cf", "--ph-jetty-sea": "#7f98c6", "--ph-jetty-ground": "#d2bd98", "--ph-jetty-ground2": "#bca57e", "--ph-jetty-house": "#fff7dc", "--ph-jetty-trim": "#b7c5e2",
  "--ph-steps-sky": "#d6e4ea", "--ph-steps-far": "#c9b9a2", "--ph-steps-sea": "#b7a58c", "--ph-steps-ground": "#e4dccd", "--ph-steps-ground2": "#cfc4b1", "--ph-steps-house": "#2c5a58", "--ph-steps-trim": "#f5efe2",
  "--ph-diner-sky": "#1f6a58", "--ph-diner-far": "#185546", "--ph-diner-sea": "#f1d9a4", "--ph-diner-ground": "#c65a3a", "--ph-diner-ground2": "#ad4a2d", "--ph-diner-house": "#e2482c", "--ph-diner-trim": "#ffd777",
  "--ph-lamp": "transparent",
};
export const SCENE_DARK: Record<`--${string}`, string> = {
  "--ph-meadow-sky": "#27305f", "--ph-meadow-far": "#263f5a", "--ph-meadow-sea": "#1c3a66", "--ph-meadow-ground": "#31533d", "--ph-meadow-ground2": "#284633", "--ph-meadow-house": "#7d2f2a", "--ph-meadow-trim": "#ffd98a",
  "--ph-quay-sky": "#4d2a54", "--ph-quay-far": "#3b2347", "--ph-quay-sea": "#35234f", "--ph-quay-ground": "#54414a", "--ph-quay-ground2": "#45353f", "--ph-quay-house": "#2c1730", "--ph-quay-trim": "#ffd98a",
  "--ph-jetty-sky": "#5a5a92", "--ph-jetty-far": "#434a80", "--ph-jetty-sea": "#384a80", "--ph-jetty-ground": "#6f6472", "--ph-jetty-ground2": "#5d5363", "--ph-jetty-house": "#f3d9a0", "--ph-jetty-trim": "#5b6ea6",
  "--ph-steps-sky": "#2a3350", "--ph-steps-far": "#4a4656", "--ph-steps-sea": "#3d3a4b", "--ph-steps-ground": "#6b6573", "--ph-steps-ground2": "#575262", "--ph-steps-house": "#1d3a44", "--ph-steps-trim": "#8a8494",
  "--ph-diner-sky": "#123a33", "--ph-diner-far": "#0e2e29", "--ph-diner-sea": "#5d4a33", "--ph-diner-ground": "#6b2f24", "--ph-diner-ground2": "#58261d", "--ph-diner-house": "#c43d26", "--ph-diner-trim": "#ffcf66",
  "--ph-lamp": "#ffdf94",
};

/** Bulbs on a wire. Off by day. */
function Lamps({ y = 70 }: { y?: number }) {
  const spans = 6;
  const step = W / spans;
  return (
    <g>
      <path d={Array.from({ length: spans }, (_, i) => `M${i * step} ${y}q${step / 2} 74 ${step} 0`).join("")} fill="none" stroke="rgb(20 14 34 / .45)" strokeWidth="2.500" />
      {Array.from({ length: spans * 6 }, (_, i) => {
        const t = ((i % 6) + 0.5) / 6;
        return <circle key={i} cx={(Math.floor(i / 6) + t) * step} cy={y + 148 * t * (1 - t) + 9} r="7" fill={v("lamp")} stroke="rgb(20 14 34 / .35)" strokeWidth="1.500" />;
      })}
    </g>
  );
}

const Backdrop = memo(function Backdrop({ scene }: { scene: Scene }) {
  const c = (n: string) => v(`${scene}-${n}`);
  const sky = <rect width={W} height={H} fill={c("sky")} />;
  if (scene === "steps")
    return (
      <>
        {sky}
        <path d={`M0 40H${W}V400H0Z`} fill={c("far")} />
        <path d={`M0 40H${W}v26H0Z`} fill={c("trim")} />
        {Array.from({ length: 13 }, (_, i) => (
          <g key={i} transform={`translate(${i * 200} 66)`}>
            <path d="M-26 0h52v18h-52Z" fill={c("trim")} />
            <path d="M-20 18h40v320h-40Z" fill={c("trim")} />
            <path d="M-8 18v320M8 18v320" stroke={c("sea")} strokeWidth="3" />
            {i !== 6 && <path d="M66 60q34-34 68 0v220H66Z" fill={c("sea")} />}
          </g>
        ))}
        <path d={`M${MID - 66} 400V170q66-70 132 0v230Z`} fill={c("house")} />
        {[330, 372, 414, 456, 498].map((y, i) => (
          <path key={y} d={`M0 ${y}H${W}V${H}H0Z`} fill={i % 2 ? c("ground2") : c("ground")} />
        ))}
      </>
    );
  if (scene === "diner")
    return (
      <>
        {sky}
        {Array.from({ length: 24 }, (_, i) => (
          <path key={i} d={`M${i * 100} 0v330`} stroke={c("far")} strokeWidth="4" />
        ))}
        <path d={`M0 250H${W}v90H0Z`} fill={c("sea")} />
        <path d={`M0 336H${W}V${H}H0Z`} fill={c("ground")} />
        <path d={`M0 336H${W}M0 400H${W}M0 480H${W}`} stroke={c("ground2")} strokeWidth="5" />
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={`translate(${100 + i * 200} ${i % 2 ? 66 : 44})`}>
            <path d="M0-80V0" stroke="rgb(20 14 34 / .6)" strokeWidth="3" />
            <ellipse cy="26" rx="38" ry="29" fill={c("house")} />
            <path d="M-20 3q-14 23 0 46M0-2v56M20 3q14 23 0 46" fill="none" stroke="rgb(20 14 34 / .2)" strokeWidth="3" />
            <path d="M-13-5h26v7h-26ZM-13 51h26v7h-26ZM0 58v20" fill={c("trim")} stroke={c("trim")} strokeWidth="3" />
          </g>
        ))}
      </>
    );
  return (
    <>
      {sky}
      {scene === "jetty" && <circle cx={MID + 330} cy="112" r="46" fill={c("house")} />}
      {scene === "quay" && <circle cx={MID - 420} cy="196" r="58" fill={c("trim")} />}
      <path d={`M0 214q180-60 420-34t520-20q300-50 620 6t840-18V300H0Z`} fill={c("far")} />
      <path d={`M0 226H${W}V420H0Z`} fill={c("sea")} />
      <path d={`M120 262h170M520 286h240M1010 256h190M1360 290h260M1800 262h180M2140 284h160`} stroke={c("trim")} strokeWidth="4" strokeLinecap="round" opacity=".45" />
      {scene === "meadow" && (
        <g transform={`translate(${MID + 280} 0)`}>
          <path d="M0 330V170l110-66 110 66v160Z" fill={c("house")} />
          <path d="M-14 180 110 100l124 80" fill="none" stroke={c("trim")} strokeWidth="13" />
          <path d="M66 330V214h88v116ZM110 214v116" fill={c("house")} stroke={c("trim")} strokeWidth="8" />
          <path d="M96 148h28v28H96Z" fill={c("trim")} />
        </g>
      )}
      {scene === "quay" &&
        [-1060, -780, -560, 380, 560, 830, 1010].map((x, i) => (
          <g key={x} transform={`translate(${MID + x} 0)`}>
            <path d={`M0 330V${120 + (i % 3) * 26}l70-46 70 46v220Z`} fill={c("house")} />
            {[0, 1, 2, 3].map((k) => (
              <path key={k} d={`M${26 + (k % 2) * 54} ${174 + Math.floor(k / 2) * 52}h34v30h-34Z`} fill={c("trim")} opacity={(k + i) % 3 ? 1 : 0.25} />
            ))}
          </g>
        ))}
      {scene === "meadow" ? (
        <>
          <path d={`M0 322q300-26 700-8t700-6 1000 6V${H}H0Z`} fill={c("ground")} />
          <path d={`M0 420q500-26 1100-4t1300-6V${H}H0Z`} fill={c("ground2")} />
        </>
      ) : (
        <>
          <path d={`M0 320H${W}V${H}H0Z`} fill={c("ground")} />
          <path d={`M0 356H${W}M0 400H${W}M0 452H${W}M0 512H${W}`} stroke={c("ground2")} strokeWidth="5" />
          {scene === "jetty" && [140, 520, 860, 1540, 1900, 2260].map((x) => <path key={x} d={`M${x} 340v-66h26v66Z`} fill={c("ground2")} />)}
        </>
      )}
      {scene !== "jetty" && <Lamps y={scene === "quay" ? 34 : 24} />}
    </>
  );
});

/** Where `n` people stand: from the middle out, so a small crowd is still a group. */
function row(n: number, gap: number, y: number, shift: number, hole = 0): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const side = i % 2 ? -1 : 1;
    return [MID + side * (hole / 2 + (Math.floor(i / 2) + 0.5) * gap) + shift, y];
  });
}

const Crowd = memo(function Crowd({ count, dress, hole }: { count: number; dress: Dress; hole: number }) {
  const n = Math.max(0, Math.min(count, 96));
  const front = Math.round(n * 0.24);
  const mid = Math.round(n * 0.36);
  const rows = [row(n - front - mid, 63, 402, 14), row(mid, 65, 458, -18), row(front, 80, 530, 0, hole)];
  const spots = rows.flatMap((r, i) => [...r].sort((a, b) => Math.abs(b[0] - MID) - Math.abs(a[0] - MID)).map((s) => ({ s, i })));
  return spots.map(({ s, i }, k) => {
    const look = crowdLook(k + 3);
    // Children stand in front, where they are seen.
    return (
      <g key={k} transform={`translate(${s[0]} ${s[1]})`}>
        <Person look={i < 2 ? { ...look, child: false } : look} dress={dress} />
      </g>
    );
  });
});

export interface Place {
  id: string;
  name: string;
  look: Look;
  answer?: Answer;
}

export interface PictureProps {
  scene: Scene;
  dress: Dress;
  /** Everybody else who has said yes: one figure each. */
  others: number;
  couple: readonly [Look, Look];
  /** The visitor's household. Null before they are found: one hole, for whoever is reading. */
  places: Place[] | null;
  /** Written on the hole when nobody has been found. */
  you: string;
  onPress?: (id: string) => void;
  className?: string;
}

const STRANGER = crowdLook(1);

/** Whose hole it is, on the chest. A long word is set smaller, so it stays inside the shape. */
function Label({ name, child }: { name: string; child?: boolean }) {
  const words = name.split(/\s+/).slice(0, 2);
  const size = Math.min(child ? 12 : 16, (child ? 54 : 70) / Math.max(...words.map((x) => x.length)));
  return (
    <text y={child ? -72 : -146} textAnchor="middle" fontSize={size} fontWeight="700" fill="#26183a">
      {words.map((x, i) => (
        <tspan key={i} x="0" dy={i ? size * 1.1 : 0}>
          {x}
        </tspan>
      ))}
    </text>
  );
}

export function Picture({ scene, dress, others, couple, places, you, onPress, className }: PictureProps) {
  const uid = useId();
  const gap = 82;
  const party = places ?? [{ id: "you", name: you, look: { ...STRANGER, child: false, hair: "short" as const, pose: "wave" as const } }];
  const width = party.length * gap + 160;
  const left = MID - width / 2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" className={cn("block w-full", className)}>
      <Backdrop scene={scene} />
      <g className="su-wed-dim">
        <Crowd count={others} dress={dress} hole={width + 6} />
        {couple.map((look, i) => (
          <g key={i} transform={`translate(${left + party.length * gap + 42 + i * 72} 534)`}>
            <Person look={look} dress={dress} />
          </g>
        ))}
      </g>
      {party.map((p, i) => (
        <g key={p.id} transform={`translate(${left + gap / 2 + i * gap} 534)`} onClick={onPress && places ? () => onPress(p.id) : undefined} className={onPress && places ? "cursor-pointer" : undefined}>
          {/* The hole stays behind a figure that steps in, so the print is never bare for a frame. */}
          {p.answer !== "no" && <Person look={p.look} dress={dress} cut="var(--hole)" />}
          {!p.answer && <Label name={p.name} child={p.look.child} />}
          {p.answer === "yes" && (
            <g key={`${dress}-yes`} className="su-wed-in su-wed-dim">
              <Person look={p.look} dress={dress} />
            </g>
          )}
          {p.answer === "no" && (
            <g key={`${dress}-no`} className="su-wed-stake su-wed-dim">
              <Portrait look={p.look} dress={dress} id={`${uid}-${p.id}`} />
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}

/** One person's part of the photograph, from the waist up. */
export function Frame({ scene, dress, look, answer, className }: { scene: Scene; dress: Dress; look: Look; answer?: Answer; className?: string }) {
  const id = useId();
  // Two neighbours of their own for everybody, the same ones each time and never dressed alike.
  const behind = useMemo(() => {
    const n = [...`${look.skin}${look.hairColor}${look.hair}${look.wear.fine.main}`].reduce((a, x, i) => a + x.charCodeAt(0) * (i + 1), 0) % 90;
    const one = crowdLook(n);
    const same = (b: Look) => (["fine", "warm", "swim"] as const).some((k) => b.wear[k].main === one.wear[k].main);
    let k = n + 1;
    while (same(crowdLook(k)) && k < n + 40) k++;
    return [one, crowdLook(k)];
  }, [look]);
  const low = look.child ? 34 : 0;
  return (
    <svg viewBox="-92 -262 184 176" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={cn("block w-full", className)}>
      <svg x="-92" y="-262" width="184" height="176" viewBox={`${MID - 120 + (scene === "meadow" ? 250 : 0)} 150 240 230`} preserveAspectRatio="xMidYMid slice">
        <Backdrop scene={scene} />
      </svg>
      <g className="su-wed-dim">
        {behind.map((b, i) => (
          <g key={i} transform={`translate(${i ? 66 : -64} 26)`}>
            <Person look={{ ...b, child: false, pose: "down" }} dress={dress} />
          </g>
        ))}
      </g>
      <g transform={`translate(0 -${low})`}>
        {answer !== "no" && <Person look={look} dress={dress} cut="var(--hole)" />}
        {answer === "yes" && (
          <g key="yes" className="su-wed-in su-wed-dim">
            <Person look={look} dress={dress} />
          </g>
        )}
        {answer === "no" && (
          <g key="no" className="su-wed-stake su-wed-dim">
            <Portrait look={look} dress={dress} id={id} />
          </g>
        )}
      </g>
    </svg>
  );
}
