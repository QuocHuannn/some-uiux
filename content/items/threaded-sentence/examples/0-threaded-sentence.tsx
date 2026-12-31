"use client";

import { Button } from "@/components/ui/some-uiux/button";
import { ThreadedSentence, type ThreadedPicture } from "@/components/ui/some-uiux/threaded-sentence/threaded-sentence";

export const title = "Threaded Sentence";
export const flush = true;

const SAIL = "color-mix(in oklab, var(--chart-5) 60%, var(--chart-4))";

/** A small boat at anchor. The boat carries its sail, its flag and its anchor; the sea carries the boat. */
const BOAT: ThreadedPicture = {
  width: 560,
  height: 344,
  parts: [
    {
      id: "anchor",
      color: "var(--chart-2)",
      follow: "boat",
      move: { by: "swing", amount: 13, origin: [418, 214], seconds: 1.9 },
      paths: [
        { d: "M418 214C442 232 452 254 450 280", width: 4 },
        { d: "M450 280V326", width: 6 },
        { d: "M438 292H462", width: 5 },
        { d: "M428 308C430 334 470 334 472 308", width: 6 },
      ],
    },
    {
      id: "boat",
      color: "var(--chart-1)",
      move: { by: "swing", amount: 5, origin: [286, 262], seconds: 2.6 },
      paths: [
        { d: "M288 24V224", width: 7, color: "color-mix(in oklab, var(--chart-1) 35%, var(--chart-2))" },
        { d: "M288 204H172", width: 5, color: "color-mix(in oklab, var(--chart-1) 35%, var(--chart-2))" },
        { d: "M142 220C200 234 336 236 430 206C416 246 388 276 338 278H216C174 276 152 252 142 220Z", fill: 0.2 },
        { d: "M142 220C200 234 336 236 430 206C416 246 388 276 338 278H216C174 276 152 252 142 220Z", width: 8 },
        { d: "M160 244C232 254 338 254 408 234", width: 4 },
      ],
    },
    {
      id: "sail",
      color: "var(--chart-5)",
      follow: "boat",
      move: { by: "grow", amount: [0.1, 0.012], origin: [288, 196], seconds: 1.7 },
      paths: [
        { d: "M278 40C262 104 224 162 170 194C206 200 246 200 278 194Z", fill: 0.18 },
        { d: "M298 60C320 112 364 164 416 194C374 200 330 200 298 192Z", fill: 0.18, color: SAIL },
        { d: "M278 40C262 104 224 162 170 194C206 200 246 200 278 194Z", width: 7 },
        { d: "M263 92H278", width: 3 },
        { d: "M240 134C252 137 266 137 278 134", width: 3 },
        { d: "M206 170C230 174 256 174 278 170", width: 3 },
        { d: "M298 60C320 112 364 164 416 194C374 200 330 200 298 192Z", width: 7, color: SAIL },
        { d: "M298 104C306 106 314 106 320 104", width: 3, color: SAIL },
        { d: "M298 146C318 150 336 150 350 146", width: 3, color: SAIL },
      ],
    },
    {
      id: "flag",
      color: "var(--chart-4)",
      follow: "boat",
      move: { by: "swing", amount: 15, origin: [288, 32], seconds: 0.62 },
      paths: [
        { d: "M288 20V46C306 34 322 58 346 46C338 36 338 28 344 18C320 32 306 8 288 20Z", fill: 0.45 },
        { d: "M288 20V46C306 34 322 58 346 46C338 36 338 28 344 18C320 32 306 8 288 20Z", width: 6 },
      ],
    },
    {
      id: "sea",
      color: "var(--chart-3)",
      move: { by: "shift", amount: [20, 3], seconds: 2.6 },
      also: ["boat"],
      paths: [
        { d: "M22 270C44 288 66 288 88 274S132 260 154 274S198 288 220 274S264 260 286 274S330 288 352 274S396 260 418 274S462 288 484 274S520 262 538 270", width: 8 },
        { d: "M70 304C90 292 108 292 128 304S166 316 186 304S224 292 244 304S282 316 302 304S340 292 360 304", width: 5 },
        { d: "M178 330C194 321 210 321 226 330S258 339 274 330", width: 4 },
      ],
    },
  ],
};

export default function ThreadedSentenceExample() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8 sm:py-10">
      <ThreadedSentence as="h2" text="On Friday you hoist your first [sail]. On Saturday the [flag] tells you the wind, and on Sunday you pull up the [anchor] and the [sea] rocks your own [boat]." picture={BOAT} />
      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button size="lg">Book a weekend</Button>
        <p className="text-[14px] text-muted-foreground">Six people to a boat, May to September.</p>
      </div>
    </div>
  );
}
