"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PortfolioTemplate } from "@/components/ui/some-uiux/blocks/templates/portfolio/portfolio";
import type { ArtProps } from "@/components/ui/some-uiux/blocks/templates/portfolio/portfolio-art";
import type { Maker } from "@/components/ui/some-uiux/blocks/templates/portfolio/portfolio-data";

export const title = "A quilter with closed books";
export const flush = true;

const DYE = { indigo: "#27325f", madder: "#b5443a", ochre: "#dda63f", ecru: "#efe6d3", moss: "#66763f", rose: "#dc9a94", sky: "#8fb0c4" } as const;

/** Any drawing that fills its box works as a piece; these are patchwork, so they are drawn from a grid. */
function Cloth({ w, h, view, pencil, className, style, preserveAspectRatio = "xMidYMid meet", children }: ArtProps & { w: number; h: number; children: React.ReactNode }) {
  return (
    <svg viewBox={view ?? `0 0 ${w} ${h}`} aria-hidden="true" focusable="false" preserveAspectRatio={preserveAspectRatio} className={className} style={{ ...style, ...(pencil ? ({ "--pencil": Math.max(w, h) / 320 } as React.CSSProperties) : null) }} data-su-pencil={pencil ? "" : undefined}>
      <g>{children}</g>
    </svg>
  );
}

function StarPincushion(p: ArtProps) {
  return (
    <Cloth w={90} h={90} {...p}>
      <rect width="90" height="90" fill={DYE.indigo} />
      {[0, 90, 180, 270].map((a) => (
        <g key={a} transform={`rotate(${a} 45 45)`}>
          <path d="M45 8 57 33H33Z" fill={DYE.ochre} />
          <path d="M45 45 33 33H57Z" fill={DYE.madder} />
          <path d="M12 12 33 33V20Z" fill={DYE.ecru} />
          <path d="M12 12 33 33H20Z" fill={DYE.rose} />
        </g>
      ))}
      <circle cx="45" cy="45" r="5" fill={DYE.ecru} />
      <path d="M4 4h82v82H4Z" fill="none" stroke={DYE.ecru} strokeWidth="0.8" strokeDasharray="2.4 1.8" />
    </Cloth>
  );
}

function LogCabinCushion(p: ArtProps) {
  const block = (x: number, y: number, turn: number) => {
    const warm = [DYE.madder, DYE.rose, DYE.ochre];
    const cool = [DYE.indigo, DYE.sky, DYE.moss];
    return (
      <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${turn} 75 75)`}>
        {[0, 1, 2].map((r) => {
          const o = r * 21;
          const s = 150 - o * 2;
          return (
            <g key={r}>
              <path d={`M${o} ${o}h${s}v21h-${s}Z`} fill={warm[r]} />
              <path d={`M${o} ${o + 21}h21v${s - 21}h-21Z`} fill={warm[(r + 1) % 3]} />
              <path d={`M${o + 21} ${o + s - 21}h${s - 21}v21h-${s - 21}Z`} fill={cool[r]} />
              <path d={`M${o + s - 21} ${o + 21}h21v${s - 42}h-21Z`} fill={cool[(r + 1) % 3]} />
            </g>
          );
        })}
        <path d="M63 63h24v24H63Z" fill={DYE.ecru} />
      </g>
    );
  };
  return (
    <Cloth w={450} h={450} {...p}>
      {[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => block(c * 150, r * 150, ((r + c) % 2) * 180)))}
    </Cloth>
  );
}

function TriangleCotQuilt(p: ArtProps) {
  const tones = [DYE.sky, DYE.ecru, DYE.rose, DYE.ochre, DYE.indigo, DYE.ecru, DYE.moss];
  return (
    <Cloth w={900} h={1200} {...p}>
      <rect width="900" height="1200" fill={DYE.ecru} />
      {Array.from({ length: 48 }, (_, i) => {
        const [c, r] = [i % 6, Math.floor(i / 6)];
        const [x, y] = [c * 150, r * 150];
        const flip = (c + r) % 2 === 0;
        return (
          <g key={i}>
            <path d={flip ? `M${x} ${y}h150L${x} ${y + 150}Z` : `M${x} ${y}h150v150Z`} fill={tones[(c * 2 + r * 3) % 7]} />
            <path d={flip ? `M${x + 150} ${y}v150H${x}Z` : `M${x} ${y}v150h150Z`} fill={tones[(c * 3 + r * 5 + 4) % 7]} />
          </g>
        );
      })}
    </Cloth>
  );
}

function GeeseBedQuilt(p: ArtProps) {
  const cols = [DYE.madder, DYE.ochre, DYE.sky, DYE.rose, DYE.madder];
  return (
    <Cloth w={2200} h={2400} {...p}>
      <rect width="2200" height="2400" fill={DYE.indigo} />
      {cols.map((tone, c) =>
        Array.from({ length: 16 }, (_, r) => {
          const x = 100 + c * 420;
          const y = r * 150;
          return <path key={`${c}${r}`} d={c % 2 ? `M${x} ${y}h320l-160 150Z` : `M${x} ${y + 150}h320l-160 -150Z`} fill={(r * 7 + c * 3) % 5 === 0 ? DYE.ecru : tone} />;
        }),
      )}
      {[460, 880, 1300, 1720].map((x) => (
        <path key={x} d={`M${x - 14} 0h28v2400h-28Z`} fill={DYE.ecru} />
      ))}
    </Cloth>
  );
}

function HallCurtain(p: ArtProps) {
  const rays = 14;
  const at = (i: number, r: number) => {
    const a = Math.PI - (Math.PI * i) / rays;
    return `${(3200 + r * Math.cos(a)).toFixed(0)} ${(3400 - r * Math.sin(a)).toFixed(0)}`;
  };
  return (
    <Cloth w={6400} h={3600} {...p}>
      <rect width="6400" height="3600" fill={DYE.indigo} />
      {Array.from({ length: rays }, (_, i) => (
        <g key={i}>
          <path d={`M3200 3400 ${at(i, 3150)} ${at(i + 1, 3150)}Z`} fill={i % 2 ? DYE.ochre : DYE.madder} />
          <path d={`M3200 3400 ${at(i, 2100)} ${at(i + 1, 2100)}Z`} fill={i % 2 ? DYE.rose : DYE.ecru} />
          <path d={`M3200 3400 ${at(i, 1200)} ${at(i + 1, 1200)}Z`} fill={i % 2 ? DYE.indigo : DYE.sky} />
        </g>
      ))}
      <path d="M2560 3400a640 640 0 0 1 1280 0Z" fill={DYE.ochre} />
      <path d="M0 3400h6400v200H0Z" fill={DYE.moss} />
      <path d="M3190 0h20v3600h-20Z" fill={DYE.ecru} />
    </Cloth>
  );
}

const QUILTER: Maker = {
  name: "Halima Drost",
  trade: "Patchwork and quilts, Bradford",
  headline: "Cloth from the palm of a hand to the width of a stage.",
  lead: "All of it cut from things that were something else first. Pull the tape: a pincushion, a cot, a bed, a village hall.",
  works: [
    {
      id: "star-pincushion",
      title: "Star pincushion",
      kind: "pincushion",
      client: "the market stall",
      year: 2025,
      width: 9,
      height: 9,
      art: StarPincushion,
      units: [90, 90],
      story: ["Sixteen triangles and a button. I make these from what falls off the table, so no two weeks look alike.", "Filled with crushed walnut shell, which keeps the pins sharp."],
      made: "Cotton shirting, hand pieced",
      details: [
        { view: "20 20 50 38", caption: "Every seam meets under the button." },
        { view: "2 2 40 30", caption: "The running stitch is the only machine-free line I do fast." },
        { view: "45 40 44 34", caption: "Two pinks from one shirt, inside and out." },
      ],
    },
    {
      id: "nine-cabins",
      title: "Nine cabins",
      kind: "cushion cover",
      client: "Fernside Library",
      year: 2024,
      width: 45,
      height: 45,
      art: LogCabinCushion,
      units: [450, 450],
      story: ["The library asked for twelve cushions that children could be sick on. These wash at sixty.", "Log cabin blocks, turned so the light halves make a path. Someone aged four found it before I pointed it out."],
      made: "Curtain linen, machine pieced",
      details: [
        { view: "90 90 200 150", caption: "Four corners, four different blues." },
        { view: "150 150 150 112", caption: "The hearth is always the plain square." },
        { view: "0 280 220 165", caption: "Strips are two centimetres, no less, or they fray." },
      ],
    },
    {
      id: "for-iris",
      title: "For Iris",
      kind: "cot quilt",
      client: "a grandmother in Leeds",
      year: 2025,
      width: 90,
      height: 120,
      art: TriangleCotQuilt,
      units: [900, 1200],
      story: ["Made from seven dresses belonging to three generations. The mustard one had been to Expo 67.", "Forty-eight squares, each cut corner to corner once. The order was decided on a kitchen floor by a committee."],
      made: "Dress cotton, tied not quilted",
      details: [
        { view: "0 0 450 340", caption: "The first dress, top left." },
        { view: "300 450 450 340", caption: "Mustard from 1967." },
        { view: "450 850 450 340", caption: "Tied at the corners with wool." },
      ],
    },
    {
      id: "five-flights",
      title: "Five flights",
      kind: "bed quilt",
      client: "private",
      year: 2023,
      width: 220,
      height: 240,
      art: GeeseBedQuilt,
      units: [2200, 2400],
      story: ["Eighty geese in five columns. Two fly south, three fly north, and the pale ones are there because I ran out of red.", "Quilted by hand over one winter with the radio on."],
      made: "Indigo sheeting and wool suiting, hand quilted",
      details: [
        { view: "60 0 900 680", caption: "The pale goose turns up where the red ran out." },
        { view: "420 1000 900 680", caption: "Up in one column, down in the next." },
        { view: "1250 1700 900 680", caption: "Suiting has a nap, so the colour changes when you walk past." },
      ],
    },
    {
      id: "morning-at-the-hall",
      title: "Morning at the hall",
      kind: "stage curtain",
      client: "Ottershaw Village Hall",
      year: 2024,
      width: 640,
      height: 360,
      art: HallCurtain,
      units: [6400, 3600],
      story: ["Two halves that make a sunrise when they close, which is the wrong way round and exactly what the hall wanted.", "Thirty-one people sewed. The seam in the middle is mine."],
      made: "Theatre serge, with thirty-one volunteers",
      details: [
        { view: "2200 2300 2000 1500", caption: "Where the halves meet, most nights." },
        { view: "300 300 2600 1950", caption: "Each ray is a school blazer wide." },
        { view: "3600 1200 2400 1800", caption: "Signed on the back by everyone." },
      ],
    },
  ],
  aboutTitle: "Cloth has already been somewhere",
  about: ["I trained as a pattern cutter and spent eleven years making suits. Now I cut the suits up.", "Bring me the cloth if you have it. Shirts, curtains, a coat nobody can throw out. If it can be ironed it can be used."],
  facts: [
    ["Cot quilts", "From £420, six weeks"],
    ["Bed quilts", "From £1,600, four to six months"],
    ["Halls and theatres", "By the metre, after a visit"],
  ],
  open: false,
  availability: {
    title: "The books are closed",
    text: "I have quilts on the frame until the end of May. People on the list hear first, in the order they wrote.",
    months: [
      { label: "March", free: 0, of: 23 },
      { label: "April", free: 0, of: 20 },
      { label: "May", free: 0, of: 20 },
      { label: "June", free: 9, of: 22 },
    ],
  },
  contact: {
    title: "Join the waiting list",
    text: "Say roughly how big it is and what cloth you have. It is not a promise from either of us.",
    email: "halima@drostquilts.example",
    submit: "Join the list",
    sent: "I write to the list in the first week of May. You can take your name off by replying to any letter.",
  },
  smallPrint: "Cut, pieced and pressed in Bradford.",
};

/** The first send fails, so the error and the retry can be seen; the second one goes through. */
export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const failedOnce = useRef(false);
  useEffect(() => {
    // Framed by the docs card, or opened on its own: either way the window is the page.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads where it runs on mount
    setWhere(window.self !== window.top || location.pathname.startsWith("/preview/") ? "frame" : "page");
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  const onSend = useCallback(async () => {
    await new Promise((done) => setTimeout(done, 900));
    if (!failedOnce.current) {
      failedOnce.current = true;
      throw new Error("The connection dropped on the way.");
    }
  }, []);

  if (where === "frame") return <PortfolioTemplate maker={QUILTER} mat={["#2c4d80", "#1a2f50"]} onSend={onSend} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Quilter preview" src={`/preview/template-portfolio/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
