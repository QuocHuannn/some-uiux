"use client";
/** @registry part-of="template-forum" */
/* The moped, from the left. Every part that can break is its own group, so it can be lit while the rest goes to outline. */
import type { Drawing } from "./machine";

const Wheel = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 372)`}>
    <circle r="107" className="w" strokeWidth="20" stroke="var(--tyre)" />
    <circle r="93" className="w r" strokeWidth="7" stroke="var(--rim)" />
    <path className="w r" strokeWidth="2" stroke="var(--rim)" d="M0-90V90M-90 0H90M-64-64 64 64M-64 64 64-64M-34-83 34 83M34-83-34 83M-83-34 83 34M-83 34 83-34" />
  </g>
);

export const MOPED: Drawing = {
  width: 900,
  height: 560,
  ground: 486,
  name: "The moped, seen from the left",
  tags: {
    plug: { x: 562, y: 346, to: [446, 243], label: "right" },
    condenser: { x: 408, y: 530, to: [410, 410], label: "under" },
    points: { x: 552, y: 412, to: [440, 380], label: "right" },
    coil: { x: 572, y: 280, to: [533, 250], label: "right" },
    carb: { x: 322, y: 82, to: [369, 280], label: "over" },
    air: { x: 236, y: 120, to: [312, 288], label: "over" },
    cap: { x: 480, y: 62, to: [481, 132], label: "over" },
    tap: { x: 402, y: 104, to: [417, 230], label: "over" },
    exhaust: { x: 134, y: 530, to: [168, 448], label: "under" },
    seals: { x: 512, y: 530, to: [452, 416], label: "under" },
    clutch: { x: 312, y: 530, to: [333, 412], label: "under" },
    chain: { x: 226, y: 530, to: [262, 404], label: "under" },
    front: { x: 716, y: 432, to: [716, 388], label: "under" },
    rear: { x: 128, y: 330, to: [186, 368], label: "over" },
    light: { x: 756, y: 122, to: [688, 160], label: "right" },
  },
  Art: ({ part }) => (
    <>
      <Wheel x={196} />
      <Wheel x={716} />
      <path className="s" d="M196 372 372 392 368 408 196 382Z" fill="var(--body)" />
      <path className="l" d="M196 372 268 238" strokeWidth="14" />
      <path className="m" d="M196 372 268 238" strokeWidth="7" />
      <path className="l" d="M210 346 256 260" strokeDasharray="3 7" strokeWidth="16" />
      <path className="s" fill="var(--body)" d="M586 158 618 150 632 196C590 214 548 262 520 332L498 388 440 398 470 330C478 300 476 268 440 254L262 252 238 226 404 214 560 196Z" />
      <path className="s" fill="var(--body)" d="M74 352C76 282 128 244 196 244 226 244 250 250 270 262L262 276C242 266 222 262 198 262 142 262 96 294 92 354Z" />
      <path className="s" fill="var(--seat)" d="M66 330h16v26H66Z" />
      <g className={part("exhaust")}>
        <path className="l" d="M462 372C486 408 470 446 424 450L300 452" strokeWidth="22" />
        <path className="m" d="M462 372C486 408 470 446 424 450L300 452" strokeWidth="14" />
        <path className="s" fill="var(--metal)" d="M112 432 306 440 320 452 306 464 112 458C102 456 102 434 112 432Z" />
        <path className="l" d="M98 445h12" />
      </g>
      <g className={part("chain")}>
        <path className="l" d="M196 350 326 372M196 396 326 404" strokeDasharray="7 5" strokeWidth="6" />
        <circle className="s" cx="196" cy="373" r="25" fill="var(--metal)" />
      </g>
      <g className={part("rear")}>
        <circle className="s" cx="196" cy="373" r="16" fill="var(--dark)" />
        <path className="l" d="M196 373 234 404" strokeWidth="6" />
      </g>
      <path className="s" fill="var(--metal)" d="M300 372C300 350 320 344 340 348L420 352 474 362C488 366 490 390 480 402 462 430 430 436 400 436L340 432C312 430 300 402 300 372Z" />
      <g className={part("clutch")}>
        <circle className="s" cx="334" cy="392" r="30" fill="var(--metal)" />
        <circle className="l" cx="334" cy="392" r="13" />
        <path className="l" d="M334 379v-6M334 411v-6M321 392h-6M353 392h-6" />
      </g>
      <path className="s" fill="var(--metal)" d="M400 278h74v78h-74ZM406 264h62l6 14h-74Z" />
      <path className="l" d="M392 288h90M390 301h94M390 314h94M390 327h94M392 340h90" strokeWidth="5" />
      <g className={part("seals")}>
        <circle className="s" cx="418" cy="392" r="44" fill="var(--dark)" />
      </g>
      <circle className="s" cx="418" cy="392" r="34" fill="var(--body)" />
      <g className={part("points")}>
        <path className="s" fill="var(--metal)" d="M424 366 446 380 440 390 420 378Z" />
      </g>
      <circle className="s" cx="418" cy="392" r="5" fill="var(--dark)" />
      <g className={part("condenser")}>
        <rect className="s" x="394" y="400" width="30" height="15" rx="4" fill="var(--metal)" transform="rotate(14 409 407)" />
      </g>
      <g className={part("carb")}>
        <path className="s" fill="var(--metal)" d="M362 296h40v26h-40ZM356 284h26v52h-26Z" />
        <path className="s" fill="var(--dark)" d="M360 274h18v10h-18Z" />
        <path className="s" fill="var(--metal)" d="M352 334h34v16q-17 8-34 0Z" />
      </g>
      <g className={part("air")}>
        <path className="s" fill="var(--dark)" d="M286 284h62q8 0 8 8v30q0 8-8 8h-62q-14-23 0-46Z" />
        <path className="m" d="M300 296v22M314 296v22M328 296v22" strokeWidth="4" />
      </g>
      <path className="s" fill="var(--seat)" d="M396 214C396 176 420 158 460 156L548 152C578 152 594 168 590 188 584 210 560 216 540 218L420 226C404 226 396 224 396 214Z" />
      <path className="b" d="M410 200C440 190 520 184 580 184" strokeWidth="9" />
      <g className={part("cap")}>
        <path className="s" fill="var(--metal)" d="M462 140h38v16h-38ZM470 132h22v8h-22Z" />
      </g>
      <g className={part("tap")}>
        <path className="s" fill="var(--metal)" d="M408 226h18v14h-18Z" />
        <path className="l" d="M412 240C408 262 380 254 370 274M426 233h14" />
      </g>
      <g className={part("coil")}>
        <path className="l" d="M448 238C470 232 480 252 494 250" strokeWidth="5" />
        <rect className="s" x="490" y="234" width="44" height="26" rx="6" fill="var(--dark)" />
      </g>
      <g className={part("plug")}>
        <path className="s" fill="var(--body)" d="M430 246h14v18h-14Z" />
        <path className="s" fill="var(--dark)" d="M426 232h22v16h-22Z" />
      </g>
      <path className="s" fill="var(--tyre)" d="M206 214C202 190 220 182 250 184L380 188C398 190 404 200 402 218L260 228C226 230 210 228 206 214Z" />
      <path className="l" d="M604 134 716 372" strokeWidth="20" />
      <path className="b" d="M604 134 716 372" strokeWidth="12" />
      <path className="m" d="M664 262 716 372" strokeWidth="12" />
      <path className="s" fill="var(--body)" d="M610 300C634 264 676 246 722 248 772 250 812 276 832 316L818 324C798 290 764 266 720 266 680 266 648 282 624 310Z" />
      <path className="l" d="M604 136 592 106C586 92 566 90 520 100" strokeWidth="12" />
      <path className="m" d="M604 136 592 106C586 92 566 90 520 100" strokeWidth="5" />
      <path className="l" d="M562 92 514 102" strokeWidth="17" />
      <g className={part("front")}>
        <path className="l" d="M590 108 538 122M590 108C648 130 690 220 702 360" />
        <circle className="s" cx="716" cy="372" r="23" fill="var(--dark)" />
        <circle className="s" cx="716" cy="372" r="8" fill="var(--metal)" />
      </g>
      <g className={part("light")}>
        <path className="s" fill="var(--body)" d="M624 146C646 138 672 142 678 150L682 190C668 200 644 198 630 190 620 180 616 156 624 146Z" />
        <path className="s" fill="var(--glass)" d="M678 146C692 150 692 188 682 194Z" />
      </g>
    </>
  ),
};
