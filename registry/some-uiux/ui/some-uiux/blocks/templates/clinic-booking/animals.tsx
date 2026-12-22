/** @registry part-of="template-clinic-booking" */
/**
 * The animals on the bench, drawn in code. Every one stands on y=160 of a 120-wide box, so any of them can sit on any
 * cushion, and every one can look left or right: the face slides and the pupils go with it.
 */
import type { ReactNode, SVGProps } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type Sitter =
  | "labrador"
  | "terrier"
  | "greyhound"
  | "dachshund"
  | "ginger-cat"
  | "black-cat"
  | "carrier"
  | "rabbit"
  | "lop"
  | "guinea-pig"
  | "parrot"
  | "canary"
  | "tortoise"
  | "coat"
  | "backpack"
  | "umbrella";

/** Where it looks: -1 left, 1 right, 0 at you. */
export type Look = -1 | 0 | 1;

const INK = "#1c1712";
const WHITE = "#fffdf6";

const slide = "transition-transform duration-(--su-dur-slow,280ms) ease-(--su-ease-out) motion-reduce:transition-none";

function Eye({ x, y, look, r = 5, iris = INK }: { x: number; y: number; look: Look; r?: number; iris?: string }) {
  return (
    <g className="su-vet-blink" style={{ transformOrigin: `${x}px ${y}px` }}>
      <circle cx={x} cy={y} r={r} fill={WHITE} />
      <g className={slide} style={{ transform: `translateX(${look * r * 0.38}px)` }}>
        <circle cx={x} cy={y} r={r * 0.66} fill={iris} />
        <circle cx={x + r * 0.2} cy={y - r * 0.24} r={r * 0.18} fill={WHITE} />
      </g>
    </g>
  );
}

/** The part of a head that turns. */
const Face = ({ look, by = 4, children }: { look: Look; by?: number; children: ReactNode }) => (
  <g className={slide} style={{ transform: `translateX(${look * by}px)` }}>
    {children}
  </g>
);

const nose = (x: number, y: number, w: number, fill = INK) => <path d={`M${x - w} ${y}q${w} ${-w * 0.7} ${2 * w} 0q${-w * 0.2} ${w * 1.1} ${-w} ${w * 1.3}q${-w * 0.8} ${-w * 0.2} ${-w} ${-w * 1.3}z`} fill={fill} />;

function Labrador({ look }: { look: Look }) {
  const coat = "#2b2622";
  const lit = "#403831";
  return (
    <>
      <path className="su-vet-wag" style={{ transformOrigin: "88px 150px" }} d="M86 154c12 2 22-4 24-16 1-5 7-4 7 1-1 16-15 25-32 21z" fill={coat} />
      <path d="M29 160c-5-34 3-66 31-72 28 6 36 38 31 72z" fill={coat} />
      <path d="M22 160c-2-18 6-28 16-28v28zM98 160c2-18-6-28-16-28v28z" fill={lit} />
      <path d="M44 112h13v48H40c-2 0-3-5 1-7zM76 112H63v48h17c2 0 3-5-1-7z" fill={lit} />
      <path d="M59.2 118h1.6v42h-1.6z" fill={coat} />
      <path d="M40 90c12 9 28 9 40 0l1 7c-13 9-29 9-42 0z" fill="#d9472b" />
      <circle cx="60" cy="102" r="4.5" fill="#f0c23b" />
      <path d="M31 54c0-22 12-34 29-34s29 12 29 34c0 20-12 36-29 36S31 74 31 54z" fill={coat} />
      <path d="M37 30C24 28 16 40 18 58c1 11 8 16 13 10 5-7 3-22 10-34zM83 30c13-2 21 10 19 28-1 11-8 16-13 10-5-7-3-22-10-34z" fill={lit} />
      <Face look={look} by={5}>
        <path d="M44 70c0-11 7-16 16-16s16 5 16 16-7 17-16 17-16-6-16-17z" fill={lit} />
        <Eye x={48} y={49} look={look} iris="#6b3f1c" />
        <Eye x={72} y={49} look={look} iris="#6b3f1c" />
        {nose(60, 62, 7, "#0c0a08")}
        <path d="M60 70v5m0 0c-2 4-8 4-10 1m10-1c2 4 8 4 10 1" fill="none" stroke="#0c0a08" strokeWidth="1.8" strokeLinecap="round" />
      </Face>
    </>
  );
}

function Terrier({ look }: { look: Look }) {
  const coat = "#efe9dc";
  const shade = "#d6ccb9";
  const patch = "#a8683a";
  return (
    <>
      <path className="su-vet-wag" style={{ transformOrigin: "84px 140px" }} d="M80 142c8-2 12-10 11-20-1-5 6-6 7-1 3 15-4 27-15 30z" fill={patch} />
      <path d="M34 160c-4-32 2-58 14-68h24c12 10 18 36 14 68z" fill={coat} />
      <path d="M86 160c4-32-2-58-14-68-4 18-2 48 0 68z" fill={patch} />
      <path d="M46 124h12v36H41c-1-4 1-6 4-7zM74 124H62v36h17c1-4-1-6-4-7z" fill={coat} stroke={shade} strokeWidth="1.5" />
      <path d="m33 66-6 9 8-1-3 10 9-4 0 10 9-6 4 10 6-8 6 8 4-10 9 6 0-10 9 4-3-10 8 1-6-9z" fill={coat} />
      <path d="M33 70c0-20 11-31 27-31s27 11 27 31c0 16-11 26-27 26S33 86 33 70z" fill={coat} />
      <path d="M60 39c16 0 27 11 27 31 0 4-1 8-3 11-12-2-19-12-19-26 0-7-2-13-5-16z" fill={patch} />
      <path d="M37 50 30 32l18 9zM83 50l7-18-18 9z" fill={patch} />
      <path d="m37 50 1-11 10 2zM83 50l-1-11-10 2z" fill="#7d4a26" />
      <Face look={look}>
        <path d="M44 82c-2-10 6-16 16-16s18 6 16 16l3 7-7-1-1 7-6-4-5 7-5-7-6 4-1-7-7 1z" fill={WHITE} />
        <Eye x={49} y={63} look={look} r={4.6} />
        <Eye x={71} y={63} look={look} r={4.6} />
        {nose(60, 73, 5.5)}
        <path d="M60 80v3m0 0c-2 3-5 3-7 1m7-1c2 3 5 3 7 1" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
      </Face>
    </>
  );
}

/** Greyhounds feel the cold. This one has a jumper. */
function Greyhound({ look }: { look: Look }) {
  const coat = "#8d949b";
  const lit = "#a9b0b6";
  return (
    <>
      <path d="M84 156c12 3 20-2 19-10 0-4 5-4 5 0 1 12-11 18-25 14z" fill={coat} />
      <path d="M31 160c-3-16 4-27 13-29l32 0c9 2 16 13 13 29z" fill={coat} />
      <path d="M50 120h8v40H43c0-5 3-6 6-7zM70 120h-8v40h15c0-5-3-6-6-7z" fill={lit} />
      <path d="M48 60h24c1 12 5 22 11 30 6 10 8 24 5 38-9 6-47 6-56 0-3-14-1-28 5-38 6-8 10-18 11-30z" fill="#2f6f4f" />
      <path d="M46.5 66h27v9h-27zM32 121c10 5 46 5 56 0v8c-10 6-46 6-56 0z" fill="#24573d" />
      <path d="M36 100c12 5 36 5 48 0m-51 11c12 5 42 5 54 0" fill="none" stroke="#f0c23b" strokeWidth="3" strokeDasharray="4 4" />
      <path d="M41 32c0-14 8-22 19-22s19 8 19 22c0 9-4 14-8 20-2 10-5 18-11 18s-9-8-11-18c-4-6-8-11-8-20z" fill={coat} />
      <path d="M45 17c-8-4-17-1-21 7 6 4 13 5 19 4zM75 17c8-4 17-1 21 7-6 4-13 5-19 4z" fill="#6f767d" />
      <Face look={look} by={3}>
        <path d="M54 38c0-5 2-8 6-8s6 3 6 8l3 18c0 9-4 13-9 13s-9-4-9-13z" fill={lit} />
        <Eye x={49} y={31} look={look} r={4.6} iris="#3a2a16" />
        <Eye x={71} y={31} look={look} r={4.6} iris="#3a2a16" />
        {nose(60, 57, 5)}
      </Face>
    </>
  );
}

/** Long enough for two cushions. Drawn 220 wide. */
function Dachshund({ look }: { look: Look }) {
  const coat = "#9a5427";
  const dark = "#74401d";
  return (
    <>
      <path className="su-vet-wag" style={{ transformOrigin: "196px 118px" }} d="M190 124c10-3 17-11 19-24 1-5 7-4 7 1-2 17-11 29-24 33z" fill={coat} />
      <path d="M66 104h112c20 0 28 14 26 32-1 9-7 13-15 13H74c-16 0-24-10-24-24 0-12 6-21 16-21z" fill={coat} />
      <path d="M74 138h20v14c5 0 8 3 8 8H76c-2-6-3-14-2-22zM168 134h24c4 7 3 13 0 18 5 0 8 3 8 8h-27c-5-7-7-17-5-26z" fill={dark} />
      <path d="M100 138h15v14c5 0 8 3 8 8h-22c-2-6-2-14-1-22z" fill={coat} />
      <path d="M52 74c10 6 26 10 34 8l6 26c-10 8-32 10-44 4z" fill="#0f5b57" />
      <g className={slide} style={{ transform: `translateX(${look * 3}px)` }}>
        <path d="M34 66c0-18 13-28 30-28s30 11 30 28c0 16-13 25-30 25S34 82 34 66z" fill={coat} />
        <path d="M40 46C26 44 18 58 20 76c2 14 12 20 17 12 5-9 0-26 7-37zM88 46c14-2 22 12 20 30-2 14-12 20-17 12-5-9 0-26-7-37z" fill={dark} />
        <Face look={look} by={3}>
          <path d="M48 78c0-10 7-14 16-14s16 4 16 14-7 14-16 14-16-4-16-14z" fill="#c98a55" />
          <Eye x={53} y={60} look={look} r={4.8} />
          <Eye x={75} y={60} look={look} r={4.8} />
          {nose(64, 71, 6)}
          <path d="M64 78v4m0 0c-2 3-7 3-8 0m8 0c2 3 7 3 8 0" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
        </Face>
      </g>
    </>
  );
}

function Cat({ look, coat, shade, stripe, eye }: { look: Look; coat: string; shade: string; stripe?: string; eye: string }) {
  const whisk = stripe ? "#7a3d10" : "#8a8278";
  return (
    <>
      <path d="M36 160c-6-28 2-66 12-76h24c10 10 18 48 12 76z" fill={coat} />
      {stripe && <path d="M37 128c5 1 9 3 11 6m-12 4c5 1 9 3 11 6m36-16c-5 1-9 3-11 6m12 4c-5 1-9 3-11 6" fill="none" stroke={stripe} strokeWidth="4" strokeLinecap="round" />}
      <path d="M59.2 128h1.6v32h-1.6z" fill={shade} />
      <path className="su-vet-tail" style={{ transformOrigin: "88px 152px" }} d="M82 146c16-2 20 8 10 12-10 3-30 3-44 2-6-1-6-7 0-7 14 0 26 0 34-1z" fill={shade} />
      <path d="M35 46 31 18c0-3 3-4 5-2l18 15zM85 46l4-28c0-3-3-4-5-2L66 31z" fill={coat} />
      <path d="m38 38-2-15 11 9zM82 38l2-15-11 9z" fill={stripe ? "#f3b9a0" : "#5b4d48"} />
      <path d="M30 62c0-20 13-33 30-33s30 13 30 33c0 18-13 29-30 29S30 80 30 62z" fill={coat} />
      {stripe && <path d="M60 30v13m-10-11 2 9m18-9-2 9M31 62l9 2m-8 8 9-1m48-9-9 2m8 8-9-1" fill="none" stroke={stripe} strokeWidth="4" strokeLinecap="round" />}
      <Face look={look}>
        <path d="M49 74c0-6 5-8 11-8s11 2 11 8-5 11-11 11-11-5-11-11z" fill={stripe ? WHITE : shade} />
        <g className="su-vet-blink" style={{ transformOrigin: "60px 58px" }}>
          <path d="M40 59c4-7 12-7 15 1-4 5-12 5-15-1zM80 59c-4-7-12-7-15 1 4 5 12 5 15-1z" fill={eye} />
          <g className={slide} style={{ transform: `translateX(${look * 3}px)` }}>
            <ellipse cx="48" cy="58.5" rx="2" ry="4.2" fill={INK} />
            <ellipse cx="72" cy="58.5" rx="2" ry="4.2" fill={INK} />
          </g>
        </g>
        {nose(60, 70, 3.6, stripe ? "#d5634a" : INK)}
        <path d="M60 75v2m0 0c-1 3-5 3-6 1m6-1c1 3 5 3 6 1" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M46 73 28 70m18 7-17 3m45-7 18-3m-18 7 17 3" stroke={whisk} strokeWidth="1.2" strokeLinecap="round" />
      </Face>
    </>
  );
}

/** Most cats arrive like this: two eyes and no comment. */
function Carrier({ look }: { look: Look }) {
  return (
    <>
      <path d="M44 74V64c0-4 3-7 7-7h18c4 0 7 3 7 7v10h-7v-8H51v8z" fill="#5c6670" />
      <path d="M22 72h76c6 0 10 4 10 10v68c0 6-4 10-10 10H22c-6 0-10-4-10-10V82c0-6 4-10 10-10z" style={{ fill: "var(--carrier, #e3643f)" }} />
      <path d="M12 116h96v6H12z" fill="#000" opacity=".2" />
      <rect x="26" y="84" width="68" height="64" rx="12" fill="#1b1a1d" />
      <Face look={look} by={5}>
        <path d="M42 116l-2-15 11 7h18l11-7-2 15c1 16-7 24-18 24s-19-8-18-24z" fill="#3a3439" />
        <g className="su-vet-blink" style={{ transformOrigin: "60px 118px" }}>
          <path d="M44 119c3-7 11-7 13 1-3 4-10 4-13-1zM76 119c-3-7-11-7-13 1 3 4 10 4 13-1z" fill="#e8dc5a" />
          <g className={slide} style={{ transform: `translateX(${look * 2.6}px)` }}>
            <ellipse cx="51" cy="118.5" rx="1.8" ry="4" fill={INK} />
            <ellipse cx="69" cy="118.5" rx="1.8" ry="4" fill={INK} />
          </g>
        </g>
      </Face>
      <path d="M37 85v62m11.5-62v62M60 85v62m11.5-62v62M83 85v62M27 100h66M27 132h66" stroke="#c9ced2" strokeWidth="2.4" />
      <rect x="26" y="84" width="68" height="64" rx="12" fill="none" stroke="#c9ced2" strokeWidth="4" />
    </>
  );
}

function Rabbit({ look }: { look: Look }) {
  const coat = "#c9b49a";
  const shade = "#ad9576";
  return (
    <>
      <circle cx="91" cy="148" r="9" fill={WHITE} />
      <path d="M31 160c-6-26 6-46 29-46s35 20 29 46z" fill={coat} />
      <path d="M46 138h13v22H40c-1-5 2-8 6-9zM74 138H61v22h19c1-5-2-8-6-9z" fill={shade} />
      <g className="su-vet-ear" style={{ transformOrigin: "52px 82px" }}>
        <path d="M46 86c-10-18-14-46-6-56 9-3 18 22 18 50z" fill={coat} />
        <path d="M48 80c-6-14-9-34-5-42 5 2 10 20 10 40z" fill="#e8b7a4" />
      </g>
      <path d="M74 86c10-18 14-46 6-56-9-3-18 22-18 50z" fill={coat} />
      <path d="M72 80c6-14 9-34 5-42-5 2-10 20-10 40z" fill="#e8b7a4" />
      <path d="M35 98c0-15 11-24 25-24s25 9 25 24c0 14-11 23-25 23s-25-9-25-23z" fill={coat} />
      <Face look={look}>
        <path d="M49 108c0-6 5-9 11-9s11 3 11 9-5 10-11 10-11-4-11-10z" fill={WHITE} />
        <Eye x={46} y={95} look={look} r={5} />
        <Eye x={74} y={95} look={look} r={5} />
        {nose(60, 103, 3.4, "#c6705c")}
        <path d="M60 107v4m0 0c-1 2-4 2-5 0m5 0c1 2 4 2 5 0" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
      </Face>
    </>
  );
}

function Lop({ look }: { look: Look }) {
  const coat = "#4a4543";
  return (
    <>
      <path d="M31 160c-6-26 6-44 29-44s35 18 29 44z" fill={WHITE} />
      <path d="M31 160c-5-22 3-38 18-43 4 14 0 32-3 43zM89 160c5-22-3-38-18-43-4 14 0 32 3 43z" fill={coat} />
      <path d="M46 142h13v18H40c-1-5 2-8 6-9zM74 142H61v18h19c1-5-2-8-6-9z" fill="#ece6da" />
      <path d="M33 100c0-15 12-25 27-25s27 10 27 25c0 14-12 24-27 24s-27-10-27-24z" fill={coat} />
      <path d="M56 76h8c1 10 1 16 4 24 4 10-2 24-8 24s-12-14-8-24c3-8 3-14 4-24z" fill={WHITE} />
      <path d="M46 78c-14-4-24 8-26 26-1 14 5 24 12 23 8-1 4-26 12-37zM74 78c14-4 24 8 26 26 1 14-5 24-12 23-8-1-4-26-12-37z" fill="#5d5754" />
      <Face look={look} by={3}>
        <Eye x={46} y={99} look={look} r={5} iris="#40240f" />
        <Eye x={74} y={99} look={look} r={5} iris="#40240f" />
        {nose(60, 108, 3.4, "#c6705c")}
        <path d="M60 112v4m0 0c-1 2-4 2-5 0m5 0c1 2 4 2 5 0" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
      </Face>
    </>
  );
}

function GuineaPig({ look }: { look: Look }) {
  return (
    <>
      <path d="M14 160c-6-28 12-50 46-50s52 22 46 50z" fill="#b8652f" />
      <path d="M44 112c5-1 10-2 16-2 8 0 15 1 21 3-1 18-6 34-8 47H45c-2-16-4-32-1-48z" fill={WHITE} />
      <path d="M81 113c16 6 28 22 25 47H78c1-16 2-32 3-47z" fill="#2f2925" />
      <path d="M28 119c-9-5-17-1-18 7 5 4 12 3 18-1zM92 119c9-5 17-1 18 7-5 4-12 3-18-1z" fill="#8f4a20" />
      <path d="m53 110 3-9 4 7 4-8 3 9z" fill={WHITE} />
      <Face look={look}>
        <Eye x={39} y={131} look={look} r={5} />
        <Eye x={81} y={131} look={look} r={5} />
        <path d="M46 143c0-7 6-10 14-10s14 3 14 10-6 12-14 12-14-5-14-12z" fill="#f2d9c4" />
        {nose(60, 139, 4, "#c6705c")}
        <path d="M60 144v4m0 0c-2 2-5 2-6 0m6 0c2 2 5 2 6 0" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      </Face>
      <path d="M36 156h14v4H34zM70 156h14l2 4H70z" fill="#f2d9c4" />
    </>
  );
}

const Perch = () => (
  <>
    <path d="M34 160c0-5 11-8 26-8s26 3 26 8zM57.5 118h5v36h-5z" fill="#5c6670" />
    <rect x="28" y="115" width="64" height="6" rx="3" fill="#8a5a33" />
  </>
);

function Parrot({ look }: { look: Look }) {
  return (
    <>
      <path d="M70 100c10 14 14 34 12 50-5 2-10-1-12-6-4-12-8-26-10-40z" fill="#c23b26" />
      <Perch />
      <path d="M37 70c0-26 8-46 25-46s25 18 24 42c0 26-9 50-24 52-15-1-25-22-25-48z" fill="#3f8f4a" />
      <path d="M72 58c12 8 16 30 8 52-8-4-14-16-15-30 0-10 2-18 7-22z" fill="#2c6a3a" />
      <path d="M78 74c4 10 4 22 2 32-5-3-9-10-10-18z" fill="#2b5ea8" />
      <Face look={look} by={5}>
        <path d="M42 46c1-14 8-20 18-20s17 6 18 20c-3 9-9 13-18 13s-15-4-18-13z" fill="#e9c338" />
        <Eye x={49} y={42} look={look} r={5} />
        <Eye x={71} y={42} look={look} r={5} />
        <path d="M52 50c0-6 4-9 8-9s8 3 8 9c0 8-4 15-8 18-4-3-8-10-8-18z" fill="#37312c" />
        <path d="M56 47c1-2 3-3 4-3" stroke="#6b625a" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </Face>
      <path d="M48 113c0 5 1 8 4 9m2-9c0 5 1 8 4 9m6-9c0 5 1 8 4 9m2-9c0 5 1 8 4 9" fill="none" stroke="#37312c" strokeWidth="3" strokeLinecap="round" />
    </>
  );
}

function Canary({ look }: { look: Look }) {
  return (
    <>
      <path d="M66 106l12 36c-4 3-9 2-11-1l-9-31z" fill="#c99a1c" />
      <Perch />
      <path d="M40 92c0-16 8-28 20-28s20 12 20 28-8 25-20 25-20-9-20-25z" fill="#fff3bf" stroke="#dcae2a" strokeWidth="2.5" />
      <path d="M70 80c9 6 11 18 6 29-7-2-11-9-12-16 0-6 2-10 6-13z" fill="#dcae2a" />
      <Face look={look} by={4}>
        <Eye x={51} y={80} look={look} r={4.2} />
        <Eye x={69} y={80} look={look} r={4.2} />
        <path d="M55 86c3-3 7-3 10 0l-5 8z" fill="#d9662b" />
      </Face>
      <path d="M53 114c0 4 1 6 3 7m8-7c0 4 1 6 3 7" fill="none" stroke="#37312c" strokeWidth="2.6" strokeLinecap="round" />
    </>
  );
}

function Tortoise({ look }: { look: Look }) {
  const skin = "#9aa06a";
  return (
    <>
      <path d="M24 144h20c1 6 1 11-1 16H22c-2-6-1-11 2-16zM98 144H78c-1 6-1 11 1 16h19c2-6 2-11 0-16z" fill={skin} />
      <path d="M10 146c-2-26 18-46 50-46s52 20 50 46c-14 5-86 5-100 0z" fill="#6b5a35" />
      <path d="M46 104h28l8 18-14 14H52l-14-14zM36 107l-18 18 6 18 24-3 2-4-14-14zM84 107l18 18-6 18-24-3-2-4 14-14z" fill="#a78b4c" />
      <path d="M52 110h16l4 11-8 8h-8l-8-8z" fill="#c4a75f" />
      <Face look={look} by={7}>
        <path d="M44 138c0-10 7-16 16-16s16 6 16 16c0 11-7 18-16 18s-16-7-16-18z" fill={skin} />
        <Eye x={52} y={135} look={look} r={4.2} />
        <Eye x={68} y={135} look={look} r={4.2} />
        <path d="M53 147c4 3 10 3 14 0" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
      </Face>
    </>
  );
}

/* ── For a waiting room of people: what they put down beside them, so nobody is drawn ── */

/** Folded in four, with the scarf in it and the hat on top. */
const Coat = () => (
  <>
    <path d="M18 128c0-5 3-8 8-8h68c5 0 8 3 8 8v32H18z" fill="#34506e" />
    <path d="M18 142h84v18H18z" fill="#28405a" />
    <path d="M60 120h34c5 0 8 3 8 8v6c-14 6-34 4-42-14z" fill="#446687" />
    <circle cx="84" cy="151" r="2.8" fill="#f0c23b" />
    <circle cx="68" cy="151" r="2.8" fill="#f0c23b" />
    <path d="M30 118h16l3 42H33z" fill="#e8ddc6" />
    <path d="M32 138h15l.6 6H32.500zM32.700 149h15.300l.4 5H33z" fill="#d9472b" />
    <path d="M40 112c0-18 7-26 22-26s22 8 22 26z" fill="#8d4f2b" />
    <path d="M40 104h44v7H40z" fill="#5a2f1a" />
    <path d="M22 116c0-4 8-6 40-6s40 2 40 6-8 5-40 5-40-1-40-5z" fill="#a8683a" />
  </>
);

const Backpack = () => (
  <>
    <path d="M48 62c0-10 5-15 12-15s12 5 12 15h-6c0-6-2-9-6-9s-6 3-6 9z" fill="#5a2f1a" />
    <path d="M28 96c0-24 12-38 32-38s32 14 32 38v64H28z" fill="#c9622f" />
    <path d="M20 118c0-5 3-8 8-8v44c-5 0-8-3-8-8zM100 118c0-5-3-8-8-8v44c5 0 8-3 8-8z" fill="#8f4320" />
    <path d="M28 96c0-24 12-38 32-38s32 14 32 38v4c-20 9-44 9-64 0z" fill="#b1522a" />
    <path d="M38 116h44v34c0 4-2 6-6 6H44c-4 0-6-2-6-6z" fill="#e27a42" />
    <path d="M38 126h44" stroke="#8f4320" strokeWidth="2.4" />
    <path d="M56 92h8v16h-8z" fill="#f0c23b" />
  </>
);

const Umbrella = () => (
  <>
    <path d="M60 108c0-10 6-16 15-16s15 6 15 16h-5c0-7-4-11-10-11s-10 4-10 11z" fill="#5c6670" />
    <path d="M44 106h58l5 48c0 4-2 6-6 6H45c-4 0-6-2-6-6z" fill="#e8ddc6" />
    <path d="M43 116h60l1 9H42z" fill="#2f7a4b" />
    <path d="M34 44c0-9-14-9-14 0v5" fill="none" stroke="#5a2f1a" strokeWidth="5" strokeLinecap="round" />
    <path d="M34 44v26" stroke="#5c6670" strokeWidth="4" />
    <path d="M34 64c9 18 11 50 3 86h-6c-8-36-6-68 3-86z" fill="#8a2f4c" />
    <path d="M34 64c3 20 4 54 0 86" fill="none" stroke="#6b2039" strokeWidth="2.400" />
    <path d="M26.500 104c5 3 10 3 15 0v7c-5 3-10 3-15 0z" fill="#6b2039" />
    <path d="M34 150v10" stroke="#5c6670" strokeWidth="4" strokeLinecap="round" />
  </>
);

/** What sits on the second cushion of a long visit: their bag, and the blanket. */
export function Belongings({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 160" aria-hidden="true" className={cn("block overflow-visible", className)}>
      <path d="M44 116V96c0-10 7-16 16-16s16 6 16 16v20h-6V97c0-6-4-10-10-10s-10 4-10 10v19z" fill="#5c6670" />
      <path d="M28 108h64l6 46c0 4-2 6-6 6H28c-4 0-6-2-6-6z" fill="#e8ddc6" />
      <path d="M27 116h66l1 9H26z" fill="#d9472b" />
      <path d="M52 138c0-5 5-6 8-2 3-4 8-3 8 2 0 4-4 7-8 10-4-3-8-6-8-10z" fill="#d9472b" />
    </svg>
  );
}

const DRAWN: Record<Sitter, (p: { look: Look }) => ReactNode> = {
  labrador: Labrador,
  terrier: Terrier,
  greyhound: Greyhound,
  dachshund: Dachshund,
  "ginger-cat": ({ look }) => <Cat look={look} coat="#e38b3d" shade="#c46f26" stripe="#c46f26" eye="#cfe08a" />,
  "black-cat": ({ look }) => <Cat look={look} coat="#26221f" shade="#3b3531" eye="#e8d14f" />,
  carrier: Carrier,
  rabbit: Rabbit,
  lop: Lop,
  "guinea-pig": GuineaPig,
  parrot: Parrot,
  canary: Canary,
  tortoise: Tortoise,
  coat: Coat,
  backpack: Backpack,
  umbrella: Umbrella,
};

/** Drawn this wide, against a height of 160. Everyone but the dachshund fits one cushion. */
export const sitterWidth = (sitter: Sitter) => (sitter === "dachshund" ? 222 : 120);

export interface AnimalProps extends Omit<SVGProps<SVGSVGElement>, "viewBox"> {
  sitter: Sitter;
  look?: Look;
  /** Only the outline, for a seat that is offered and not taken yet. */
  ghost?: boolean;
}

/** One animal, decorative: whoever draws it says in words who it is. */
export function Animal({ sitter, look = 0, ghost, className, ...rest }: AnimalProps) {
  const Draw = DRAWN[sitter];
  return (
    <svg viewBox={`0 0 ${sitterWidth(sitter)} 160`} aria-hidden="true" className={cn("block overflow-visible", ghost && "su-vet-ghost", className)} {...rest}>
      <Draw look={look} />
    </svg>
  );
}
