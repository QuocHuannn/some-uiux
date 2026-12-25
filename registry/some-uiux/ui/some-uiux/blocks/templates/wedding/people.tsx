"use client";
/** @registry part-of="template-wedding" */
/**
 * The guests, drawn in code. Everyone stands with their feet on (0, 0) and is about 230 units tall, so anybody can take
 * any place in the picture. What they wear comes from the event, which is how the picture says what to bring. `cut`
 * draws the same figure as a hole in the photograph.
 */
import type { ReactNode } from "react";

export type Hair = "short" | "crop" | "fringe" | "bob" | "long" | "bun" | "afro" | "curls" | "pony" | "bald" | "scarf" | "turban" | "braids";
export type Cut = "suit" | "shirt" | "dress" | "gown" | "robe" | "drape" | "jumper" | "raincoat" | "dungarees" | "bathrobe" | "towel" | "swimsuit" | "trunks";
/** What an event asks people to wear: warm for outdoors, fine for the day itself, swim for the water. */
export type Dress = "warm" | "fine" | "swim";

export interface Outfit {
  cut: Cut;
  main: string;
  /** Trousers, trim, stripes or lining. */
  second: string;
  hat?: "beanie" | "cap" | "swimcap" | "none";
}

export interface Look {
  skin: string;
  hair: Hair;
  hairColor: string;
  beard?: boolean;
  glasses?: boolean;
  /** Drawn at a child's height and proportions. */
  child?: boolean;
  /** 1 is average. */
  height?: number;
  pose?: "down" | "wave" | "clasp" | "hip" | "flowers";
  wear: Record<Dress, Outfit>;
}

const LEG = "M-18-106-20-7h15L0-82 5-7h15L18-106Z";
const TORSO = "M-28-172q0-11 11-13h34q11 2 11 13l-4 74h-48Z";

function Arms({ sleeve, skin, pose, bare, w = 14 }: { sleeve: string; skin: string; pose: Look["pose"]; bare?: boolean; w?: number }) {
  const [left, right, lh, rh]: [string, string, [number, number], [number, number]] =
    pose === "wave"
      ? ["M-24-172q-13 32-9 66", "M24-172q26-10 25-46", [-33, -102], [49, -222]]
      : pose === "clasp" || pose === "flowers"
        ? ["M-24-172q-17 36 18 48", "M24-172q17 36-18 48", [-4, -122], [5, -121]]
        : pose === "hip"
          ? ["M-24-172q-13 32-9 66", "M24-172q30 26 3 56", [-33, -102], [25, -114]]
          : ["M-24-172q-13 32-9 66", "M24-172q13 32 9 66", [-33, -102], [33, -102]];
  return (
    <g fill="none" strokeLinecap="round" strokeWidth={w}>
      <path d={left} stroke={bare ? skin : sleeve} strokeWidth={bare ? w - 4 : w} />
      <path d={right} stroke={bare ? skin : sleeve} strokeWidth={bare ? w - 4 : w} />
      <circle cx={lh[0]} cy={lh[1]} r="6.5" fill={skin} />
      <circle cx={rh[0]} cy={rh[1]} r="6.5" fill={skin} />
    </g>
  );
}

function BareLegs({ skin, shoe }: { skin: string; shoe?: string }) {
  return (
    <>
      <path d="M-10-100V-7M10-100V-7" stroke={skin} strokeWidth="11" strokeLinecap="round" fill="none" />
      {shoe ? <path d="M-23 0q0-10 11-10h7V0ZM23 0q0-10-11-10H5V0Z" fill={shoe} /> : <path d="M-21 0q0-8 10-8h6v8ZM21 0q0-8-10-8H5v8Z" fill={skin} />}
    </>
  );
}

const Shoes = ({ fill }: { fill: string }) => <path d="M-25 0q0-10 12-10h9V0ZM25 0q0-10-12-10H4V0Z" fill={fill} />;

/** Neck to shoes. */
function Clothes({ o, skin, pose, c }: { o: Outfit; skin: string; pose: Look["pose"]; c: (x: string) => string }) {
  const [a, b, s] = [c(o.main), c(o.second), c(skin)];
  const dark = c("#241a2c");
  const white = c("#fffdf8");
  const line = { fill: "none", strokeLinecap: "round" as const };
  switch (o.cut) {
    case "suit":
      return (
        <>
          <Shoes fill={dark} />
          <path d={LEG} fill={b} />
          <path d={TORSO} fill={a} />
          <path d="M-11-186h22L0-136Z" fill={white} />
          <path d="M-7-180 0-174l7-6v11l-7-5-7 5Z" fill={c("#c4371c")} />
          <path d="M-13-186 0-134l13-52M0-134v36" {...line} stroke={c("rgb(0 0 0 / .22)")} strokeWidth="2" />
          <Arms sleeve={a} skin={s} pose={pose} />
        </>
      );
    case "shirt":
      return (
        <>
          <Shoes fill={dark} />
          <path d={LEG} fill={b} />
          <path d={TORSO} fill={a} />
          <path d="M-15-185-12-100M15-185l-3 85" {...line} stroke={b} strokeWidth="5" />
          <path d="M-9-187 0-176l9-11" {...line} stroke={c("rgb(0 0 0 / .2)")} strokeWidth="2.500" />
          <Arms sleeve={a} skin={s} pose={pose} />
        </>
      );
    case "dress":
      return (
        <>
          <BareLegs skin={s} shoe={b} />
          <Arms sleeve={a} skin={s} pose={pose} bare />
          <path d="M-21-183q8-5 14-8H7q6 3 14 8v15h-42Z" fill={s} />
          <path d="M-22-184q22 16 44 0l-3 48 22 82q-41 12-82 0l22-82Z" fill={a} />
          <path d="M-19-137h38l1 7h-40Z" fill={b} />
        </>
      );
    case "gown":
      return (
        <>
          <Arms sleeve={a} skin={s} pose={pose} />
          <path d="M-21-183q8-5 14-8H7q6 3 14 8v15h-42Z" fill={s} />
          <path d="M-26-180q26 12 52 0l-6 46 20 130q-40 8-80 0l20-130Z" fill={a} />
          <path d="M-12-130q-3 60-12 124M12-130q3 60 12 124" {...line} stroke={b} strokeWidth="3" />
        </>
      );
    case "robe":
      return (
        <>
          <Shoes fill={dark} />
          <path d={LEG} fill={a} />
          <path d="M-30-172q2-12 14-13h32q12 1 14 13l14 82-18 4 4 44h-60l4-44-18-4Z" fill={a} />
          <path d="M-9-186h18v46q-9 7-18 0Z" fill={b} />
          <path d="M-30-46h60" {...line} stroke={b} strokeWidth="5" />
          <Arms sleeve={a} skin={s} pose={pose} w={18} />
        </>
      );
    case "drape":
      return (
        <>
          <Arms sleeve={b} skin={s} pose={pose} bare />
          <path d="M-21-183q8-5 14-8H7q6 3 14 8v15h-42Z" fill={s} />
          <path d="M-22-184q22 12 44 0l-3 40h-38Z" fill={b} />
          <path d="M-20-146h40l14 140q-34 8-68 0Z" fill={a} />
          <path d="M23-184 8-187-24-128l4 34L24-150Z" fill={a} />
          <path d="M-24-128 9-187M-33-14q33 8 66 0" {...line} stroke={b} strokeWidth="4" />
        </>
      );
    case "jumper":
      return (
        <>
          <Shoes fill={dark} />
          <path d={LEG} fill={c("#39405e")} />
          <path d="M-30-172q0-12 12-14h36q12 2 12 14l-3 78h-54Z" fill={a} />
          <path d="M-29-150h58M-28-136h56M-28-122h56" {...line} stroke={b} strokeWidth="5.500" strokeLinecap="butt" />
          <path d="M-10-190h20v8h-20Z" fill={a} />
          <Arms sleeve={a} skin={s} pose={pose} w={17} />
        </>
      );
    case "raincoat":
      return (
        <>
          <path d="M-20-60v50h14v-50M20-60v50H6v-50" fill={c("#39405e")} />
          <path d="M-24 0v-26h18V0ZM24 0v-26H6V0Z" fill={b} />
          <path d="M-28-172q0-12 12-14h32q12 2 12 14l8 118h-72Z" fill={a} />
          <path d="M0-184v128" {...line} stroke={c("rgb(0 0 0 / .2)")} strokeWidth="2" />
          <path d="M7-160h.1M7-134h.1M7-108h.1" {...line} stroke={b} strokeWidth="5" />
          <path d="M-18-188q18 14 36 0l4 10q-22 14-44 0Z" fill={b} />
          <Arms sleeve={a} skin={s} pose={pose} w={16} />
        </>
      );
    case "dungarees":
      return (
        <>
          <Shoes fill={dark} />
          <path d={TORSO} fill={b} />
          <path d="M-25-122h50l-5 115h-15L0-82-5-7h-15Z" fill={a} />
          <path d="M-15-158h30v40h-30ZM-14-158l-3-27M14-158l3-27" fill={a} stroke={a} strokeWidth="6" strokeLinejoin="round" />
          <Arms sleeve={b} skin={s} pose={pose} w={16} />
        </>
      );
    case "bathrobe":
      return (
        <>
          <BareLegs skin={s} shoe={b} />
          <path d="M-29-172q0-12 12-14h34q12 2 12 14l5 114h-68Z" fill={a} />
          <path d="M-10-187h20L0-150Z" fill={s} />
          <path d="M-12-188 0-148l12-40M0-148v90" {...line} stroke={b} strokeWidth="5" />
          <path d="M-28-118h56M2-118l8 26" {...line} stroke={b} strokeWidth="6" />
          <Arms sleeve={a} skin={s} pose={pose} w={18} />
        </>
      );
    case "towel":
      return (
        <>
          <BareLegs skin={s} />
          <path d="M-26-112h52l-1 26-15 4-10-14-10 14-15-4Z" fill={b} />
          <path d={TORSO} fill={s} />
          <path d="M-32-170q4-18 32-18t32 18l6 78q-14 6-24 2L4-168h-8l-10 78q-10 4-24-2Z" fill={a} />
          <path d="M-36-104q12 5 23 2M36-104q-12 5-23 2" {...line} stroke={c("#fffdf8")} strokeWidth="4" />
        </>
      );
    case "swimsuit":
      return (
        <>
          <BareLegs skin={s} />
          <Arms sleeve={s} skin={s} pose={pose} bare />
          <path d="M-23-176q0-10 10-10h26q10 0 10 10l-3 60h-40Z" fill={s} />
          <path d="M-18-186h7q2 20 11 20t11-20h7l3 40-2 34q0 10 2 14l-14 10q-7-10-14 0l-14-10q2-4 2-14l-2-34Z" fill={a} />
          <path d="M-19-140h38" {...line} stroke={b} strokeWidth="6" strokeLinecap="butt" />
        </>
      );
    case "trunks":
      return (
        <>
          <BareLegs skin={s} />
          <path d={TORSO} fill={s} />
          <Arms sleeve={s} skin={s} pose={pose} bare w={15} />
          <path d="M-26-112h52l2 42H4L0-92l-4 22h-24Z" fill={a} />
          <path d="M-26-110h52" {...line} stroke={b} strokeWidth="5" strokeLinecap="butt" />
        </>
      );
  }
}

/** Hair behind the head; the cap in front is drawn after the face. */
function HairBack({ hair, fill }: { hair: Hair; fill: string }) {
  switch (hair) {
    case "bob":
      return <path d="M-25-190q-4-48 25-48t25 48Z" fill={fill} />;
    case "long":
      return <path d="M-27-158q-6-80 27-80t27 80Z" fill={fill} />;
    case "afro":
      return <circle cy="-219" r="31" fill={fill} />;
    case "curls":
      return (
        <g fill={fill}>
          <circle cx="-19" cy="-214" r="12" />
          <circle cx="19" cy="-214" r="12" />
          <circle cx="-14" cy="-230" r="13" />
          <circle cx="14" cy="-230" r="13" />
          <circle cy="-236" r="13" />
        </g>
      );
    case "pony":
      return <path d="M12-236q26-2 22 34-4 14-12 10 0-28-14-32Z" fill={fill} />;
    case "bun":
      return <circle cy="-241" r="11" fill={fill} />;
    case "braids":
      return <path d="M-20-216q-8 26-4 52M20-216q8 26 4 52" fill="none" stroke={fill} strokeWidth="9" strokeLinecap="round" />;
    case "scarf":
      return <path d="M-25-186q-6-54 25-54t25 54l6 22h-62Z" fill={fill} />;
    default:
      return null;
  }
}

function HairFront({ hair, fill }: { hair: Hair; fill: string }) {
  switch (hair) {
    case "short":
      return <path d="M-21-210q-3-28 21-28t21 28q-4-12-14-13-12 4-24-1-3 8-4 14Z" fill={fill} />;
    case "crop":
      return <path d="M-20-214q0-22 20-22t20 22q-20-10-40 0Z" fill={fill} />;
    case "fringe":
      return <path d="M-21-206q-6-34 22-34 24 0 20 32-3-10-8-14-16 2-26-4-2 12-8 20Z" fill={fill} />;
    case "bob":
    case "long":
      return <path d="M-21-204q-4-34 21-34t21 34q-6-10-9-20-14 10-26 6-4 6-7 14Z" fill={fill} />;
    case "bun":
    case "pony":
    case "braids":
      return <path d="M-20-210q-2-27 20-27t20 27q-6-14-20-15-14 1-20 15Z" fill={fill} />;
    case "afro":
    case "curls":
      return <path d="M-19-213q2-18 19-18t19 18q-6-8-19-8t-19 8Z" fill={fill} />;
    case "turban":
      return (
        <>
          <path d="M-22-212q-6-34 22-34t22 34q-22-14-44 0Z" fill={fill} />
          <path d="M-20-222q20-16 34-22M-14-216q20-14 32-14" fill="none" stroke="rgb(0 0 0 / .18)" strokeWidth="2" />
        </>
      );
    case "scarf":
      return <path d="M-20-204q-3-34 20-34t20 34q-4-24-20-24t-20 24ZM-19-198q8 16 19 14 11 2 19-14l4 18q-23 14-46 0Z" fill={fill} />;
    default:
      return null;
  }
}

/** One person, feet at the origin. With `cut` every shape takes that colour, so what is left is the hole. */
export function Person({ look, dress, cut }: { look: Look; dress: Dress; cut?: string }) {
  const c = (x: string) => cut ?? x;
  const o = look.wear[dress];
  const hat = o.hat === "none" ? undefined : o.hat;
  const covered = look.hair === "scarf" || look.hair === "turban";
  const tall = (look.height ?? 1) * (look.child ? 0.6 : 1);
  const hairFill = c(look.hairColor);
  const head: ReactNode = (
    <>
      {!cut && (
        <g fill="#241a2c">
          <circle cx="-6.500" cy="-209" r="1.900" />
          <circle cx="6.500" cy="-209" r="1.900" />
          <path d="M-5.500-200q5.500 5 11 0" fill="none" stroke="#241a2c" strokeWidth="1.900" strokeLinecap="round" />
        </g>
      )}
      {look.beard && <path d="M-19-208q-1 25 19 25t19-25q-6 7-19 7t-19-7Zm14 9q5 5 10 0Z" fillRule="evenodd" fill={hairFill} />}
      {look.glasses && !cut && <path d="M-12.500-209a6 6 0 1 0 12 0 6 6 0 1 0-12 0m13 0a6 6 0 1 0 12 0 6 6 0 1 0-12 0" fill="none" stroke="#241a2c" strokeWidth="1.700" />}
    </>
  );
  return (
    <g transform={`scale(${tall})`}>
      {/* A child's head is large for the body, so it grows from the neck. */}
      <g transform={look.child ? "translate(0 -190) scale(1.36) translate(0 190)" : undefined}>{hat !== "swimcap" && <HairBack hair={look.hair} fill={hairFill} />}</g>
      <path d="M-7-196H7v14q-7 6-14 0Z" fill={c(look.skin)} />
      <Clothes o={o} skin={look.skin} pose={look.pose === "flowers" && dress !== "fine" ? "wave" : look.pose} c={c} />
      <g transform={look.child ? "translate(0 -190) scale(1.36) translate(0 190)" : undefined}>
        <ellipse cy="-209" rx="18.500" ry="21" fill={c(look.skin)} />
        {head}
        {hat !== "swimcap" && <HairFront hair={look.hair} fill={hairFill} />}
        {hat && !covered && (
          <>
            <path d={hat === "cap" ? "M-21-214q0-24 21-24 18 0 20 20l14 5q-2 4-8 3-24-6-47-4Z" : "M-21-213q-2-27 21-27t21 27q-21-8-42 0Z"} fill={c(o.second)} />
            {hat === "beanie" && (
              <>
                <path d="M-22-214q22-9 44 0v-7q-22-9-44 0Z" fill={c(o.main)} />
                <circle cy="-242" r="6" fill={c(o.main)} />
              </>
            )}
          </>
        )}
      </g>
      {look.pose === "flowers" && dress === "fine" && (
        <g transform="translate(0 -128)">
          <path d="M-3 0-7 30M0 0v32M4 0 9 29" stroke={c("#3f6b3a")} strokeWidth="4" strokeLinecap="round" />
          {[
            [-13, -4, "#f0b32e"],
            [0, -13, "#fffdf8"],
            [13, -4, "#f0b32e"],
            [-6, 5, "#e2572f"],
            [7, 5, "#fffdf8"],
          ].map(([x, y, f]) => (
            <circle key={`${x}`} cx={x} cy={y} r="8.500" fill={c(String(f))} />
          ))}
        </g>
      )}
    </g>
  );
}

/** Somebody who cannot come: their portrait, held up on a stake at the height of their face. */
export function Portrait({ look, dress, id }: { look: Look; dress: Dress; id: string }) {
  const up = look.child ? 150 : 206;
  const k = look.child ? 1.03 : 0.94;
  return (
    <g>
      <path d={`M0 0V-${up - 30}`} stroke="#6d4a2f" strokeWidth="8" strokeLinecap="round" />
      <g transform={`translate(0 -${up}) rotate(-3)`}>
        <rect x="-37" y="-44" width="74" height="88" rx="3" fill="#d79a2b" />
        <rect x="-30" y="-37" width="60" height="74" fill="#dfe9ec" />
        <clipPath id={id}>
          <rect x="-30" y="-37" width="60" height="74" />
        </clipPath>
        <g clipPath={`url(#${id})`}>
          {/* Head and shoulders, whoever it is: a child's drawing is moved so the face lands in the same place. */}
          <g transform={look.child ? `translate(0 124) scale(${k})` : `translate(0 191) scale(${k})`}>
            <Person look={{ ...look, height: 1, pose: "down" }} dress={dress} />
          </g>
        </g>
      </g>
    </g>
  );
}

/* ── The crowd: one figure per yes, the same ones every time ── */

const pick = <T,>(list: readonly T[], n: number): T => list[((n % list.length) + list.length) % list.length] as T;
const mix = (i: number, k: number) => (Math.imul(i * 7919 + k * 104729 + 13, 2654435761) >>> 12) & 0xffff;

const SKIN = ["#f3cdb0", "#e8b48f", "#c98d63", "#a86f49", "#7d4e33", "#5b3724"];
const HAIR_COLOR = ["#2a1d1a", "#4b2f20", "#8a5a30", "#c98f3c", "#b9b3b0", "#1d1a24", "#a5401f"];
const HAIR: Hair[] = ["short", "long", "crop", "bob", "bun", "fringe", "afro", "curls", "pony", "bald", "short", "long", "scarf", "turban", "crop", "braids"];
const FINE: [Cut, string, string][] = [
  ["suit", "#2f4a7d", "#2f4a7d"],
  ["dress", "#e7a52c", "#b5402c"],
  ["suit", "#4c6b4a", "#4c6b4a"],
  ["gown", "#1f7a72", "#7fc4b4"],
  ["shirt", "#f3efe6", "#6a4a3a"],
  ["drape", "#c2417a", "#f0b32e"],
  ["robe", "#3b63b0", "#f0c24a"],
  ["dress", "#7d4fa0", "#f3cf6b"],
  ["suit", "#8d8577", "#5c564d"],
  ["dress", "#d9512f", "#f3d9c8"],
  ["gown", "#354a8c", "#a9bdf0"],
  ["shirt", "#9cc3df", "#2c3350"],
];
const WARM: [Cut, string, string, Outfit["hat"]?][] = [
  ["jumper", "#2f5f8a", "#f1e7d2", "beanie"],
  ["raincoat", "#f0b32e", "#2c3350"],
  ["jumper", "#efe6d3", "#b5402c"],
  ["dungarees", "#3b5a86", "#d9512f"],
  ["raincoat", "#3f7d63", "#f0e2b8"],
  ["jumper", "#8a3440", "#e9b9a0", "beanie"],
  ["dungarees", "#6d7a4a", "#f1e7d2", "cap"],
  ["raincoat", "#d7dbe6", "#c4371c"],
  ["jumper", "#5a4a86", "#f0b32e"],
];
const SWIM: [Cut, string, string, Outfit["hat"]?][] = [
  ["bathrobe", "#f1ece2", "#4f78b8"],
  ["towel", "#d9512f", "#2c3350"],
  ["swimsuit", "#2f5f8a", "#f0b32e", "swimcap"],
  ["trunks", "#3f7d63", "#f3efe6"],
  ["bathrobe", "#8fb7c9", "#fffdf8"],
  ["towel", "#f0b32e", "#8a3440"],
  ["bathrobe", "#c2627a", "#f3d9c8"],
  ["swimsuit", "#8a3440", "#f3d9c8"],
  ["trunks", "#e7a52c", "#b5402c", "swimcap"],
];

/** Guest number `i`: always the same person, dressed for the event. */
export function crowdLook(i: number): Look {
  const skin = pick(SKIN, mix(i, 1));
  const child = mix(i, 9) % 11 === 0;
  const hair = child ? pick<Hair>(["short", "curls", "braids", "bob", "afro"], mix(i, 2)) : pick(HAIR, mix(i, 2));
  const covered = hair === "scarf" || hair === "turban";
  const [f, w, s] = [pick(FINE, mix(i, 4)), pick(WARM, mix(i, 5)), pick(SWIM, mix(i, 6))];
  const beard = !child && ["short", "crop", "bald", "turban"].includes(hair) && mix(i, 7) % 5 < 2;
  return {
    skin,
    hair,
    hairColor: covered ? pick(["#2f7a72", "#c4572f", "#3b4a8c", "#e2a93b"], mix(i, 3)) : child ? pick(["#2a1d1a", "#4b2f20", "#8a5a30", "#c98f3c", "#a5401f"], mix(i, 3)) : pick(HAIR_COLOR, mix(i, 3)),
    beard,
    glasses: mix(i, 8) % 5 === 0,
    child,
    height: 0.95 + (mix(i, 10) % 9) / 80,
    pose: pick(["down", "wave", "down", "hip", "clasp", "down", "wave"] as const, mix(i, 11)),
    wear: {
      fine: { cut: f[0], main: f[1], second: f[2] },
      warm: { cut: w[0], main: w[1], second: w[2], hat: w[3] },
      swim: covered ? { cut: "bathrobe", main: s[1], second: s[2] } : { cut: s[0], main: s[1], second: s[2], hat: s[3] },
    },
  };
}
