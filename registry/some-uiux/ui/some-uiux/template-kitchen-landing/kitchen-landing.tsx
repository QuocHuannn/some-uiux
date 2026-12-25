"use client";
/** @registry name="template-kitchen-landing" type="block" title="Cooking app landing page" description="A warm landing page for a cooking app that plans dinner from what is already in the fridge: tap ingredients in the headline and tonight's plan changes, phones fan in and pin while the plan, the prep and the cooking timers go by, a rail of kinds of evening answers on a chat phone, only the missing items go on an order you can trim, widgets ride past to pin on the home screen, a held button says the next step, and the price follows how many plates. Leaf shadows and a wooden table drawn in code. Light and dark." */

/**
 * KitchenLandingTemplate: the Simmer landing. One concept: "cook what is already in the fridge". The page is a kitchen
 * at 18:40: leaf shadow on the wall, a wooden table under the phones. The headline is the fridge: its ingredient tiles
 * are toggles, and what is tapped plans tonight's dinner, which then runs through the whole page (the hero card, the
 * pinned phones, the order for what is missing, the home-screen widgets, the spoken steps and the closing line). All
 * copy, the ingredients and the recipes live in CONFIG at the top. Light and dark go through paletteCss; the wood
 * darkens with the room. Nothing plays on first render; under reduced motion and `?still=1` the leaves hold, the rail
 * and the closing words stop, and timers show without counting.
 */
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { cn, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { SiteHeader } from "@/components/ui/some-uiux/blocks/site/site-header";
import { wantsStill } from "@/components/ui/some-uiux/blocks/marketing/device-frame";
import { LeafShadow } from "@/components/ui/some-uiux/blocks/backgrounds/leaf-shadow";
import { UseCaseRail } from "@/components/ui/some-uiux/blocks/marketing/use-case-rail";
import { Marquee } from "@/components/ui/some-uiux/marquee/marquee";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { PhoneScrollStory, type PhoneScrollScene } from "@/components/ui/some-uiux/phone-scroll-story/phone-scroll-story";
import { clockAfter, euro, mmss, orderFor, planFor, type Recipe } from "./kitchen-landing-utils";

/* ── Everything a buyer edits: brand, ingredients, recipes and copy ── */

type Ingredient = "lemon" | "eggs" | "garlic" | "chilli" | "tomatoes" | "mushrooms" | "spinach" | "onions";

export const CONFIG = {
  brand: "Simmer",
  now: "18:40",
  nav: [
    { label: "Tonight", href: "#tonight" },
    { label: "Evenings", href: "#evenings" },
    { label: "Home screen", href: "#home-screen" },
    { label: "Price", href: "#price" },
  ],
  cta: "Get the app",
  hero: { eyebrow: "18:40, fridge open · tap ingredients to re-plan", lead: "Tap what you have. Simmer plans dinner from it, keeps the time and orders only what is missing.", see: "See tonight" },
  /** The four tiles in the headline, in order, and which start tapped. */
  tiles: ["lemon", "eggs", "garlic", "chilli"] as Ingredient[],
  start: ["lemon", "eggs"] as Ingredient[],
  fridge: ["lemon", "eggs", "garlic", "chilli", "tomatoes", "mushrooms", "spinach", "onions"] as Ingredient[],
  names: { lemon: "Lemon", eggs: "Eggs", garlic: "Garlic", chilli: "Chilli", tomatoes: "Tomatoes", mushrooms: "Mushrooms", spinach: "Spinach", onions: "Onions" } as Record<Ingredient, string>,
  recipes: [
    {
      id: "linguine",
      name: "Lemon linguine with a yolk sauce",
      short: "lemon linguine",
      needs: ["lemon", "eggs"],
      minutes: 20,
      uses: ["Lemon", "Eggs", "Linguine", "Parmesan"],
      buy: [{ name: "Black pepper", price: 2.4 }],
      note: "Twenty minutes, and the soft lemon goes first.",
      prep: ["Zest and juice the lemon", "Separate 3 yolks", "Grate 40 g parmesan"],
      cook: [
        { text: "Boil the linguine in well salted water.", secs: 540 },
        { text: "Whisk the yolks, zest and parmesan.", secs: null },
        { text: "Toss off the heat with a splash of pasta water.", secs: 60 },
      ],
    },
    {
      id: "rice",
      name: "Garlic and chilli fried rice",
      short: "fried rice",
      needs: ["garlic", "chilli", "eggs"],
      minutes: 15,
      uses: ["Garlic", "Chilli", "Eggs", "Rice", "Spring onion"],
      buy: [{ name: "Soy sauce", price: 2.9 }],
      note: "Yesterday's rice fries best. You have a box of it.",
      prep: ["Slice 4 cloves of garlic", "Chop the chilli, seeds out", "Beat 2 eggs"],
      cook: [
        { text: "Fry the garlic in oil until just golden.", secs: 90 },
        { text: "Add the rice and press it flat to crisp.", secs: 240 },
        { text: "Push aside, scramble the eggs, toss with chilli.", secs: 120 },
      ],
    },
    {
      id: "risotto",
      name: "Lemon and garlic risotto",
      short: "risotto",
      needs: ["lemon", "garlic"],
      minutes: 35,
      uses: ["Lemon", "Garlic", "Rice", "Parmesan", "Spinach"],
      buy: [{ name: "Stock cubes", price: 1.9 }, { name: "Shallots", price: 1.6 }],
      note: "The spinach goes in too; it will not last the week.",
      prep: ["Chop the shallots and garlic", "Zest the lemon", "Warm 1 litre of stock"],
      cook: [
        { text: "Soften the shallots and garlic.", secs: 300 },
        { text: "Add the rice, then stock a ladle at a time.", secs: 1080 },
        { text: "Stir in spinach, lemon and parmesan.", secs: 120 },
      ],
    },
    {
      id: "shakshuka",
      name: "Chilli shakshuka",
      short: "shakshuka",
      needs: ["eggs", "chilli"],
      minutes: 25,
      uses: ["Eggs", "Chilli", "Tomatoes", "Onions"],
      buy: [{ name: "Cumin", price: 1.8 }],
      note: "The tomatoes are soft. That is what they are for.",
      prep: ["Slice the onion", "Chop the tomatoes", "Chop the chilli"],
      cook: [
        { text: "Soften the onion and chilli.", secs: 360 },
        { text: "Add the tomatoes and simmer down.", secs: 600 },
        { text: "Make wells, crack in the eggs, lid on.", secs: 420 },
      ],
    },
    {
      id: "toast",
      name: "Garlic mushroom toast",
      short: "mushroom toast",
      needs: ["garlic"],
      minutes: 15,
      uses: ["Garlic", "Mushrooms", "Bread"],
      buy: [{ name: "Thyme", price: 1.5 }],
      note: "The mushrooms go first; they turn by Thursday.",
      prep: ["Slice the mushrooms", "Crush 2 cloves of garlic", "Cut thick slices of bread"],
      cook: [
        { text: "Brown the mushrooms in a hot dry pan.", secs: 300 },
        { text: "Add butter, garlic and thyme.", secs: 60 },
        { text: "Toast the bread and pile them on.", secs: 180 },
      ],
    },
    {
      id: "noodles",
      name: "Chilli noodles",
      short: "noodles",
      needs: ["chilli"],
      minutes: 15,
      uses: ["Chilli", "Noodles", "Spring onion"],
      buy: [{ name: "Sesame oil", price: 3.2 }],
      note: "Fifteen minutes, one pan, one bowl each.",
      prep: ["Chop the chilli", "Slice the spring onion", "Mix the sauce"],
      cook: [
        { text: "Boil the noodles.", secs: 240 },
        { text: "Pour hot oil over chilli and onion.", secs: null },
        { text: "Toss the noodles through the sauce.", secs: 30 },
      ],
    },
    {
      id: "omelette",
      name: "Spinach omelette",
      short: "an omelette",
      needs: ["eggs"],
      minutes: 10,
      uses: ["Eggs", "Spinach"],
      buy: [],
      note: "Nothing to buy. Ten minutes.",
      prep: ["Beat 3 eggs", "Wash the spinach", "Warm the pan"],
      cook: [
        { text: "Wilt the spinach and set it aside.", secs: 60 },
        { text: "Pour in the eggs and pull the edges in.", secs: 120 },
        { text: "Fold over the spinach and slide out.", secs: null },
      ],
    },
    {
      id: "salad",
      name: "Lemon spinach salad",
      short: "a lemon salad",
      needs: ["lemon"],
      minutes: 10,
      uses: ["Lemon", "Spinach", "Onions"],
      buy: [{ name: "Feta", price: 2.6 }],
      note: "No hob tonight. The spinach goes first.",
      prep: ["Slice the onion thin", "Juice the lemon", "Wash the spinach"],
      cook: [
        { text: "Soak the onion in the lemon juice.", secs: 300 },
        { text: "Toss the spinach with oil and salt.", secs: null },
        { text: "Crumble the feta over and serve.", secs: null },
      ],
    },
    {
      id: "tomato-rice",
      name: "Tomato rice from the cupboard",
      short: "tomato rice",
      needs: [],
      minutes: 30,
      uses: ["Tomatoes", "Rice", "Onions"],
      buy: [],
      note: "Nothing tapped, so it cooks from the cupboard.",
      prep: ["Chop the onion", "Rinse the rice", "Chop the tomatoes"],
      cook: [
        { text: "Soften the onion.", secs: 300 },
        { text: "Add rice, tomatoes and water, lid on.", secs: 1080 },
        { text: "Rest it off the heat.", secs: 300 },
      ],
    },
  ] as Recipe[],
  week: [
    ["Tue", ""],
    ["Wed", "Garlic fried rice"],
    ["Thu", "Leftovers"],
    ["Fri", "Chilli noodles"],
  ] as [string, string][],
  story: {
    plan: { step: "Step 1 of 3", title: "Tonight, from your fridge", text: "The agent reads what you tapped above, checks what goes off first and plans one dinner for two." },
    prep: { step: "Step 2 of 3", title: "Prep, before the heat", text: "A short list in the order you need it. Tick it off on the phone." },
    cook: { step: "Step 3 of 3", title: "It keeps the time", text: "Every step has its own timer, so nothing waits on you reading a recipe with wet hands." },
  },
  evenings: {
    eyebrow: "Kinds of evening",
    title: ["Not every night", "is the same night"],
    lead: "Pick one. The agent answers on the phone, asks one thing back, and the plan follows your answer.",
    cases: [
      { id: "two", label: "Two of us, 20 minutes", ask: "Something quick for two?", reply: "Lemon linguine with a yolk sauce. 20 minutes, you have most of it.", q: "Oven or pan?", options: ["Pan", "Oven"], after: { Pan: "Pan it is. Water on at 18:42.", Oven: "Then baked lemon pasta, 35 minutes at 200°." } },
      { id: "six", label: "Feeding six", ask: "Six people tonight?", reply: "A big tray of shakshuka and bread. 40 minutes, two pans.", q: "Any of them vegan?", options: ["No", "Two are"], after: { No: "Eggs for everyone, then. 12 on the list.", "Two are": "Two portions with chickpeas instead of eggs." } },
      { id: "rice", label: "Nothing but rice", ask: "There is only rice?", reply: "Tomato rice from the cupboard. The tins are still in date.", q: "Spicy?", options: ["A bit", "No"], after: { "A bit": "A pinch of chilli flakes in with the onion.", No: "Plain and mild, with a squeeze of lemon." } },
      { id: "lunch", label: "Lunchbox prep", ask: "Lunches for the week?", reply: "Fried rice in four boxes. It keeps three days in the fridge.", q: "Freeze one?", options: ["Yes", "No"], after: { Yes: "Box four goes in the freezer, eat it Friday.", No: "Four in the fridge, Monday to Thursday." } },
      { id: "dairy", label: "No dairy tonight", ask: "No dairy tonight, please.", reply: "Linguine with lemon, garlic and olive oil. No parmesan, no yolk.", q: "Add breadcrumbs?", options: ["Yes", "No"], after: { Yes: "Toasted crumbs with garlic for the crunch.", No: "Just pepper and a lot of lemon." } },
      { id: "spinach", label: "Use the spinach first", ask: "The spinach is wilting.", reply: "Spinach omelette tonight, salad tomorrow. Both use it all.", q: "Cheese on it?", options: ["Feta", "None"], after: { Feta: "Feta goes on the list, €2.60.", None: "Then lemon and black pepper." } },
    ],
  },
  missing: { eyebrow: "The missing ones", title: "Only what is missing", lead: "The plan knows what is in the fridge, so the order is short. Take anything off, then decide.", by: "18:55" },
  home: { eyebrow: "Home screen", title: "The week, at a glance", lead: "Widgets from tonight's plan ride past. Tap one to put it on the home screen." },
  voice: { eyebrow: "Hands full", title: "Say next", lead: "Hold the button the way you would hold a word. The step after it is read out and the timer starts.", button: "Hold to say next" },
  price: {
    eyebrow: "Price",
    title: "How many plates a night?",
    tiers: [
      { id: "small", label: "1 to 2", price: 4, text: "Plans for one or two, every night." },
      { id: "mid", label: "3 to 4", price: 6, text: "Plans for a family of up to four." },
      { id: "big", label: "5 or more", price: 9, text: "Plans for a full table, scaled per plate." },
    ],
    note: "First month free, cancel from the app.",
  },
  closing: { lead: "Tonight it is", words: ["fried rice", "risotto", "noodles"], tagline: "Dinner starts with what you already have. Tonight is planned at 18:40, fridge open." },
  footer: { links: ["Privacy", "Terms", "Press", "Careers"], note: "Demo content" },
};

/* ── Palette: plaster cream, tomato orange, oak; dark = the kitchen after sunset ── */

const LIGHT: PaletteVars = {
  "--background": "#f4eee7",
  "--foreground": "#1f1a16",
  "--card": "#fbf8f4",
  "--card-foreground": "#1f1a16",
  "--popover": "#fbf8f4",
  "--popover-foreground": "#1f1a16",
  "--muted": "#ebe2d6",
  "--muted-foreground": "#625649",
  "--border": "rgb(31 26 22 / 0.1)",
  "--input": "rgb(31 26 22 / 0.16)",
  "--secondary": "#ebe2d6",
  "--secondary-foreground": "#1f1a16",
  "--accent": "#ebe2d6",
  "--accent-foreground": "#1f1a16",
  "--primary": "#1f1a16",
  "--primary-foreground": "#fbf8f4",
  "--ring": "#d24e1d",
  "--ki-orange": "#c2410c",
  "--ki-on-orange": "#ffffff",
  "--ki-orange-ink": "#c2410c",
  "--ki-screen": "#f6f1ea",
  "--ki-tile": "#ffffff",
  "--ki-panel": "#e6dccd",
  "--ki-wood": "#cbb08b",
  "--ki-grain": "#6b4a2b",
  "--ki-band": "#f8f3ec",
};
const DARK: PaletteVars = {
  "--background": "#1a1613",
  "--foreground": "#f3ece3",
  "--card": "#231e1a",
  "--card-foreground": "#f3ece3",
  "--popover": "#2a241f",
  "--popover-foreground": "#f3ece3",
  "--muted": "#2d2722",
  "--muted-foreground": "#aca195",
  "--border": "rgb(255 245 235 / 0.09)",
  "--input": "rgb(255 245 235 / 0.15)",
  "--secondary": "#2d2722",
  "--secondary-foreground": "#f3ece3",
  "--accent": "#2d2722",
  "--accent-foreground": "#f3ece3",
  "--primary": "#f3ece3",
  "--primary-foreground": "#1a1613",
  "--ring": "#f0743f",
  "--ki-orange": "#f0743f",
  "--ki-on-orange": "#1a1613",
  "--ki-orange-ink": "#f59a6b",
  "--ki-screen": "#221d19",
  "--ki-tile": "#2c2621",
  "--ki-panel": "#2a241f",
  "--ki-wood": "#4a3a2c",
  "--ki-grain": "#120d09",
  "--ki-band": "#201b17",
};
const PALETTE_CSS = paletteCss("kitchen-landing", LIGHT, DARK);

const SERIF = "font-[family-name:var(--ki-serif)] font-normal";
const MONO = "font-mono text-[10.5px] tracking-[0.14em] uppercase";
const TILE = "rounded-[14px] bg-(--ki-tile) p-3 shadow-[0_1px_2px_rgb(0_0_0/0.05)]";
const ORANGE_BTN = "inline-flex h-10 items-center rounded-full bg-(--ki-orange) px-5 text-[14px] font-medium text-(--ki-on-orange) outline-none hover:brightness-105 focus-visible:ring-2 focus-visible:ring-(--ki-orange) focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const CSS = `@keyframes su-ki-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.su-ki-in { animation: su-ki-in var(--su-dur-slow, 280ms) var(--su-ease-out, cubic-bezier(0.22, 1, 0.36, 1)) both; }
@keyframes su-ki-pop { 0% { transform: scale(.86); } 60% { transform: scale(1.06); } 100% { transform: none; } }
.su-ki-pop { animation: su-ki-pop 260ms var(--su-ease-out, cubic-bezier(0.22, 1, 0.36, 1)) both; }
@keyframes su-ki-wave { 0%, 100% { transform: translateY(0); opacity: .55; } 50% { transform: translateY(-5px); opacity: 1; } }
.su-ki-wave { animation: su-ki-wave 900ms ease-in-out infinite; }
[data-still] .su-ki-in, [data-still] .su-ki-pop, [data-still] .su-ki-wave { animation: none; }
@media (prefers-reduced-motion: reduce) { .su-ki-in, .su-ki-pop, .su-ki-wave { animation: none; } }`;

/* ── Drawn things: ingredients, wood, the brand mark ── */

function IngredientArt({ id, className }: { id: Ingredient; className?: string }) {
  const art: Record<Ingredient, ReactNode> = {
    lemon: (
      <>
        <ellipse cx="24" cy="26" rx="13" ry="10.5" transform="rotate(-24 24 26)" fill="#f4cd34" />
        <path d="M33 17.5l3.5-3" stroke="#d9a91a" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M31 14c3-5 8-6 10-5-1 4-5 7-10 5z" fill="#5b9a3c" />
        <ellipse cx="20" cy="22" rx="4" ry="2.2" transform="rotate(-24 20 22)" fill="#fff6c2" opacity=".75" />
      </>
    ),
    eggs: (
      <>
        <path d="M24 9c7 0 12 10 12 17s-5.4 12-12 12-12-5-12-12S17 9 24 9z" fill="#e7c49a" />
        <ellipse cx="20" cy="19" rx="3" ry="4.5" fill="#f6e2c6" opacity=".85" />
      </>
    ),
    garlic: (
      <>
        <path d="M24 11c-2 4-11 8-11 17 0 6 5 10 11 10s11-4 11-10c0-9-9-13-11-17z" fill="#f3ece0" stroke="#d6c8b3" strokeWidth="1.2" />
        <path d="M24 13v24M18 18c-2 6-2 13 1 19M30 18c2 6 2 13-1 19" stroke="#d6c8b3" strokeWidth="1.1" fill="none" />
        <path d="M24 11V6" stroke="#bfae94" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
    chilli: (
      <>
        <path d="M33 13c-3 0-4 3-6 7-3 6-8 12-15 15 2 3 9 2 14-3 5-5 8-11 9-15 0-2-1-4-2-4z" fill="#d93a26" />
        <path d="M33 13c1-3 3-5 6-5" stroke="#4f8a33" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <path d="M29 16c1 1 3 1 5 0" stroke="#4f8a33" strokeWidth="3" strokeLinecap="round" />
        <path d="M27 21c-2 4-5 8-8 10" stroke="#f08a74" strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
      </>
    ),
    tomatoes: (
      <>
        <circle cx="24" cy="26" r="12" fill="#e2452f" />
        <path d="M24 14l2 4 4-2-2 4 4 1-4 1M24 14l-2 4-4-2 2 4-4 1 4 1" fill="#4f8a33" stroke="#4f8a33" strokeWidth="1.2" strokeLinejoin="round" />
        <ellipse cx="19" cy="23" rx="3" ry="2" fill="#f7a08f" opacity=".7" />
      </>
    ),
    mushrooms: (
      <>
        <path d="M11 24c0-8 6-13 13-13s13 5 13 13z" fill="#a8774f" />
        <path d="M20 24h8l-1 12h-6z" fill="#efe3d1" />
        <ellipse cx="19" cy="18" rx="3" ry="1.6" fill="#c99c74" />
      </>
    ),
    spinach: (
      <>
        <path d="M24 38c-9-3-13-12-10-22 9 1 15 9 10 22z" fill="#3f8a3a" />
        <path d="M24 38c6-4 12-12 9-22-7 3-12 10-9 22z" fill="#5aa64a" />
        <path d="M24 38c-3-6-6-12-8-18M24 38c2-6 5-12 7-17" stroke="#2c6a2a" strokeWidth="1" fill="none" />
      </>
    ),
    onions: (
      <>
        <path d="M24 10c-3 5-12 9-12 17 0 7 5 11 12 11s12-4 12-11c0-8-9-12-12-17z" fill="#9c4f73" />
        <path d="M24 13c-2 6-4 14-2 24M24 13c2 6 4 14 2 24" stroke="#c37ba0" strokeWidth="1.1" fill="none" />
        <path d="M24 10V5" stroke="#7a3b58" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
  };
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      {art[id]}
    </svg>
  );
}

function Wood({ className, seed = 4 }: { className?: string; seed?: number }) {
  const id = `ki-wood-${seed}`;
  return (
    <svg aria-hidden className={cn("absolute inset-0 size-full", className)} preserveAspectRatio="none">
      <filter id={id} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.0025 0.16" numOctaves="3" seed={seed} />
        <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.5 0 0 0 -0.55" />
      </filter>
      <rect width="100%" height="100%" fill="var(--ki-wood)" />
      <rect width="100%" height="100%" fill="var(--ki-grain)" filter={`url(#${id})`} opacity=".42" />
      <rect width="100%" height="100%" fill="url(#ki-wood-shade)" />
      <defs>
        <linearGradient id="ki-wood-shade" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".18" />
          <stop offset=".6" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".18" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function Mark({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-[20px] tracking-[-0.01em]", SERIF, className)}>
      <span aria-hidden className="grid size-6 place-items-center rounded-[7px] bg-(--ki-orange)">
        <svg viewBox="0 0 16 16" className="size-3.5" fill="#fff">
          <path d="M2.5 7h11a5.5 5.5 0 0 1-11 0zM5 4.5c0-1 1-1 1-2M8 4.5c0-1 1-1 1-2M11 4.5c0-1 1-1 1-2" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" fill="#fff" />
        </svg>
      </span>
      {name}
    </span>
  );
}

/* ── Phone screens ── */

function StatusBar({ time }: { time: string }) {
  return (
    <div className="flex items-center justify-between px-5 pt-4 pb-2 text-[11.5px] font-semibold">
      <span>{time}</span>
      <span aria-hidden className="h-[9px] w-[18px] rounded-[3px] border border-current opacity-70" />
    </div>
  );
}

function Screen({ time, children, dark }: { time: string; children: ReactNode; dark?: boolean }) {
  return (
    <div className={cn("size-full text-left", dark ? "bg-[#2a2420] text-[#f3ece3]" : "bg-(--ki-screen) text-foreground")}>
      <StatusBar time={time} />
      <div className="px-3.5">{children}</div>
    </div>
  );
}

function TonightScreen({ r, brand, anim }: { r: Recipe; brand: string; anim: boolean }) {
  return (
    <Screen time={CONFIG.now}>
      <p className="flex items-center justify-between px-1 pb-2 text-[12px]">
        <Mark name="Tonight" className="text-[13px] font-sans font-semibold [&>span]:size-5" />
        <span className="text-muted-foreground">2 plates</span>
      </p>
      <div key={r.id} className={cn(TILE, "p-3.5", anim && "su-ki-in")}>
        <p className={cn("text-[19px] leading-[1.12]", SERIF)}>{r.name}</p>
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          {r.minutes} min · ready {clockAfter(CONFIG.now, r.minutes)}
        </p>
        <ul className="mt-2.5 flex flex-wrap gap-1">
          {r.uses.map((u) => (
            <li key={u} className="rounded-full bg-muted px-2 py-0.5 text-[10.5px]">
              {u}
            </li>
          ))}
        </ul>
        <div className="mt-3 border-t border-border pt-2">
          <p className="text-[10.5px] text-muted-foreground">Missing</p>
          <p className="text-[12.5px] font-medium text-(--ki-orange-ink)">{r.buy.length ? r.buy.map((b) => b.name).join(", ") : "Nothing"}</p>
        </div>
      </div>
      <p className={cn(TILE, "mt-2 flex items-start gap-2 text-[11.5px] leading-snug")}>
        <svg aria-hidden viewBox="0 0 16 16" className="mt-px size-3.5 flex-none text-[#2f9e6a]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="8" cy="8" r="6.5" />
          <path d="M5.2 8.2l2 2 3.6-4" />
        </svg>
        {r.note}
      </p>
      <span className="sr-only">Planned by {brand}</span>
    </Screen>
  );
}

function FridgeScreen({ have }: { have: Ingredient[] }) {
  return (
    <Screen time="18:39" dark>
      <ul className="grid grid-cols-2 gap-1.5 pt-1">
        {CONFIG.fridge.map((f) => (
          <li key={f} className={cn("flex items-center gap-1.5 rounded-[8px] px-1.5 py-1 text-[10.5px]", have.includes(f) ? "bg-[#f3ece3] text-[#1f1a16]" : "bg-white/85 text-[#1f1a16]")}>
            <span className="grid size-5 place-items-center rounded-[5px] bg-[#efe4d4]">
              <IngredientArt id={f} className="size-4" />
            </span>
            {CONFIG.names[f]}
          </li>
        ))}
      </ul>
      <p className="mt-[230px] text-center text-[10px] text-white/50">13 things found</p>
    </Screen>
  );
}

function WeekScreen({ r }: { r: Recipe }) {
  return (
    <Screen time="18:39">
      <p className={cn("px-1 pt-1 pb-3 text-[20px]", SERIF)}>This week</p>
      <ul className="flex flex-col gap-1.5">
        {CONFIG.week.map(([d, dish], i) => (
          <li key={d} className={cn(TILE, "flex gap-3 py-2.5 text-[11.5px]")}>
            <span className="w-7 text-muted-foreground">{d}</span>
            <span className="truncate">{i === 0 ? r.name : dish}</span>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

function PrepScreen({ r, done, onTick }: { r: Recipe; done: number[]; onTick: (i: number) => void }) {
  return (
    <Screen time="18:44">
      <p className={cn(MONO, "px-1 pt-1 text-[9.5px] text-muted-foreground")}>Prep · 1 of 3</p>
      <p className={cn("px-1 pt-1 pb-3 text-[19px] leading-tight", SERIF)}>Before the heat goes on</p>
      <ul className="flex flex-col gap-1.5">
        {r.prep.map((p, i) => {
          const on = done.includes(i);
          return (
            <li key={p}>
              <button type="button" aria-pressed={on} onClick={() => onTick(i)} className={cn(TILE, "flex w-full items-center gap-2.5 text-left text-[12px] outline-none focus-visible:ring-2 focus-visible:ring-(--ki-orange)")}>
                <span aria-hidden className={cn("grid size-4 flex-none place-items-center rounded-full border", on ? "border-(--ki-orange) bg-(--ki-orange) text-white" : "border-foreground/30")}>
                  {on && (
                    <svg viewBox="0 0 16 16" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                      <path d="M3.5 8.5l3 3 6-7" />
                    </svg>
                  )}
                </span>
                <span className={on ? "text-muted-foreground line-through" : undefined}>{p}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Screen>
  );
}

function CookScreen({ r, step }: { r: Recipe; step: number }) {
  const s = r.cook[Math.min(step, r.cook.length - 1)];
  const next = r.cook[step + 1];
  return (
    <Screen time="18:51">
      <p className={cn(MONO, "px-1 pt-1 text-[9.5px] text-muted-foreground")}>Cooking · {Math.min(step, r.cook.length - 1) + 1} of 3</p>
      <p className={cn("px-1 pt-1 text-[19px] leading-tight", SERIF)}>{s.text}</p>
      <div className={cn(TILE, "mt-4 py-5 text-center")}>
        <p className="font-mono text-[40px] leading-none tabular-nums">{s.secs ? mmss(s.secs) : "—"}</p>
        <p className="mt-2 text-[11px] text-muted-foreground">{s.secs ? "timer, starts when you say next" : "no timer, by eye"}</p>
      </div>
      {next && <p className="mt-3 px-1 text-[11.5px] leading-snug text-muted-foreground">Next: {next.text}</p>}
    </Screen>
  );
}

/* ── 01 The hero: the fridge is the headline ── */

function Tile({ id, on, onToggle, anim }: { id: Ingredient; on: boolean; onToggle: () => void; anim: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={CONFIG.names[id]}
      onClick={onToggle}
      className={cn(
        "relative mx-[0.08em] inline-grid size-[0.86em] translate-y-[0.06em] place-items-center rounded-[0.2em] align-baseline outline-none transition-[background-color,box-shadow] duration-(--su-dur) ease-(--su-ease-out) focus-visible:ring-2 focus-visible:ring-(--ki-orange) focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        on ? "bg-[linear-gradient(160deg,#fffaf2,#efe2cf)] shadow-[0_6px_14px_-4px_rgb(80_50_20/0.35),inset_0_0_0_1px_rgb(255_255_255/0.6)] dark:bg-[linear-gradient(160deg,#fff4e6,#e9d6bd)]" : "border border-dashed border-foreground/30 bg-card/40",
      )}
    >
      <IngredientArt id={id} className={cn("size-[0.62em]", !on && "opacity-80 grayscale-[0.2]", anim && on && "su-ki-pop")} />
      <span aria-hidden className={cn("absolute -right-[0.06em] -bottom-[0.06em] grid size-[0.26em] place-items-center rounded-full font-sans text-[0.18em] leading-none font-bold ring-2 ring-background", on ? "bg-(--ki-orange) text-white" : "bg-foreground/70 text-background")}>
        {on ? "" : "+"}
      </span>
    </button>
  );
}

function Hero({ have, onToggle, r, brand, anim, still }: { have: Ingredient[]; onToggle: (i: Ingredient) => void; r: Recipe; brand: string; anim: boolean; still: boolean }) {
  const [a, b, c, d] = CONFIG.tiles;
  const t = (i: Ingredient) => <Tile id={i} on={have.includes(i)} onToggle={() => onToggle(i)} anim={anim} />;
  return (
    <section aria-labelledby="ki-hero" className="relative overflow-hidden">
      <LeafShadow variant="paper" paused={still} interactive={false} lightColor="var(--background)" shadowColor="rgb(70 55 40 / 0.55)" density={0.5} softness={0.7} className="absolute inset-0 opacity-45 mix-blend-multiply dark:opacity-60" />
      <div className="relative mx-auto grid max-w-[1440px] items-center gap-12 px-5 pt-14 pb-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_480px] lg:px-[108px] lg:pt-20 lg:pb-24">
        <div>
          <p className={cn(MONO, "flex items-center gap-2 text-muted-foreground")}>
            <span aria-hidden className="size-1.5 rounded-full bg-(--ki-orange)" />
            {CONFIG.hero.eyebrow}
          </p>
          <h1 id="ki-hero" className={cn("mt-5 text-[46px] leading-[1.06] tracking-[-0.02em] sm:text-[72px] lg:text-[76px]", SERIF)}>
            Cook what is {t(a)}
            <br />
            {t(b)} already in
            <br />
            the fridge {t(c)} {t(d)}
          </h1>
          <p className="mt-5 max-w-[50ch] text-[16px] leading-[1.6] text-muted-foreground">{CONFIG.hero.lead.replace("Simmer", brand)}</p>
          <div aria-live="polite" className="mt-6 flex max-w-[580px] flex-col gap-2 rounded-[12px] border border-border bg-card/85 px-4 py-3 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className={cn(MONO, "text-[10px] text-muted-foreground")}>You have: {have.length ? have.map((h) => CONFIG.names[h]).join(", ") : "nothing tapped"}</p>
              <p key={r.id} className={cn("mt-0.5 text-[20px] leading-tight text-(--ki-orange-ink)", SERIF, anim && "su-ki-in")}>
                {r.name}
              </p>
            </div>
            <span className="self-start rounded-full bg-muted px-2.5 py-1 font-mono text-[10.5px] whitespace-nowrap sm:self-center">
              {r.minutes} min · {r.uses.length} used · {r.buy.length} to buy
            </span>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-5">
            <a href="#price" className={ORANGE_BTN}>
              {CONFIG.cta}
            </a>
            <a href="#tonight" className="inline-flex items-center gap-1.5 text-[14px] font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-(--ki-orange)">
              {CONFIG.hero.see} <span aria-hidden>↓</span>
            </a>
          </div>
        </div>
        <div className="relative mx-auto aspect-[480/660] w-full max-w-[480px] overflow-hidden rounded-[18px] shadow-[0_30px_60px_-30px_rgb(60_40_20/0.5)]">
          <Wood seed={7} />
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_50%_at_50%_45%,rgb(255_255_255/0.18),transparent)]" />
          <div className="absolute top-[8%] left-1/2 h-[84%] w-[60%] -translate-x-1/2 rounded-[40px] bg-[#0d0b0a] p-[7px] shadow-[0_24px_40px_-12px_rgb(0_0_0/0.55)]">
            <div className="h-full overflow-hidden rounded-[33px]">
              <TonightScreen r={r} brand={brand} anim={anim} />
            </div>
          </div>
        </div>
      </div>
      <div aria-hidden className="h-px bg-border" />
    </section>
  );
}

/* ── 03 Kinds of evening ── */

function Evenings({ still }: { still: boolean }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  return (
    <UseCaseRail items={CONFIG.evenings.cases.map((c) => ({ id: c.id, label: c.label }))} label="Kinds of evening" autoplay={still ? 0 : 5200} className="mt-8" panelClassName="mt-6">
      {(item) => {
        const c = CONFIG.evenings.cases.find((x) => x.id === item.id) ?? CONFIG.evenings.cases[0];
        const ans = answers[c.id];
        return (
          <div className="mx-auto h-[470px] w-[300px] overflow-hidden rounded-t-[44px] bg-[#0d0b0a] p-[7px] pb-0 shadow-[0_30px_60px_-30px_rgb(60_40_20/0.5)]">
            <div className="h-full overflow-hidden rounded-t-[37px] bg-(--ki-screen) text-foreground">
              <StatusBar time="18:42" />
              <p className="flex items-center justify-between border-b border-border px-4 pb-2.5 text-[12px]">
                <Mark name={CONFIG.brand} className="font-sans text-[13px] font-semibold [&>span]:size-5" />
                <span className="text-muted-foreground">Kitchen</span>
              </p>
              <div className="flex flex-col gap-2 px-3 pt-3 text-[12px] leading-snug">
                <p className="self-center rounded-full bg-muted px-2 py-0.5 text-[9.5px] text-muted-foreground">Today 18:42</p>
                <p className="max-w-[80%] self-end rounded-[14px] rounded-br-[4px] bg-foreground px-3 py-2 text-background">{c.ask}</p>
                <p className="flex max-w-[86%] items-start gap-2">
                  <span aria-hidden className="mt-0.5 grid size-5 flex-none place-items-center rounded-[6px] bg-(--ki-orange) text-white">
                    <svg viewBox="0 0 16 16" className="size-3" fill="#fff">
                      <path d="M2.5 7h11a5.5 5.5 0 0 1-11 0z" />
                    </svg>
                  </span>
                  <span className="rounded-[14px] rounded-tl-[4px] bg-(--ki-tile) px-3 py-2">{c.reply}</span>
                </p>
                <div className={cn(TILE, "mt-1")}>
                  <p className="text-[12px] font-medium">{c.q}</p>
                  <div role="group" aria-label={c.q} className="mt-2 flex flex-col gap-1.5">
                    {c.options.map((o) => (
                      <button key={o} type="button" aria-pressed={ans === o} onClick={() => setAnswers((s) => ({ ...s, [c.id]: o }))} className={cn("h-8 rounded-[9px] border px-3 text-left text-[12px] outline-none focus-visible:ring-2 focus-visible:ring-(--ki-orange)", ans === o ? "border-(--ki-orange) bg-(--ki-orange) text-(--ki-on-orange)" : "border-border bg-card hover:bg-muted")}>
                        {o}
                      </button>
                    ))}
                  </div>
                </div>
                {ans && <p className="su-ki-in max-w-[86%] rounded-[14px] bg-(--ki-tile) px-3 py-2 pl-3">{c.after[ans as keyof typeof c.after]}</p>}
              </div>
            </div>
          </div>
        );
      }}
    </UseCaseRail>
  );
}

/* ── 04 Only what is missing ── */

function Missing({ r, brand }: { r: Recipe; brand: string }) {
  const [removed, setRemoved] = useState<string[]>([]);
  const [done, setDone] = useState<"ordered" | "skipped" | null>(null);
  const { lines, total } = orderFor(r.buy, removed);
  const iconFor = (u: string) => CONFIG.fridge.find((f) => CONFIG.names[f] === u);
  return (
    <div className="mx-auto grid max-w-[1100px] items-center gap-10 lg:grid-cols-[minmax(0,1fr)_420px]">
      <div>
        <p className={cn(MONO, "text-muted-foreground")}>{CONFIG.missing.eyebrow}</p>
        <h2 id="ki-missing" className={cn("mt-4 text-[44px] leading-[1.04] tracking-[-0.02em] sm:text-[60px]", SERIF)}>
          {CONFIG.missing.title}
        </h2>
        <p className="mt-4 max-w-[52ch] text-[15px] leading-[1.6] text-muted-foreground">{CONFIG.missing.lead}</p>
        <ul aria-label="From the fridge" className="mt-5 flex flex-wrap gap-1.5">
          {r.uses.map((u) => {
            const ic = iconFor(u);
            return (
              <li key={u} className="inline-flex items-center gap-1.5 rounded-full bg-muted py-1 pr-3 pl-1.5 text-[12.5px]">
                {ic ? <IngredientArt id={ic} className="size-4" /> : <span aria-hidden className="size-1.5 rounded-full bg-foreground/30" />}
                {u}
              </li>
            );
          })}
        </ul>
      </div>
      <div key={r.id} className="overflow-hidden rounded-[14px] border border-border bg-card shadow-[0_20px_40px_-24px_rgb(60_40_20/0.35)]">
        <div className="flex items-start gap-3 px-4 pt-4 pb-3">
          <span aria-hidden className="grid size-9 flex-none place-items-center rounded-[10px] bg-muted text-[#6d5bd0]">✦</span>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] text-muted-foreground">
              <span className="font-semibold text-foreground">{brand}</span> wants to
            </p>
            <p className="text-[14.5px] font-semibold">{lines.length ? `Order ${lines.length} item${lines.length === 1 ? "" : "s"} for ${euro(total)}` : "Order nothing tonight"}</p>
          </div>
          <span className="text-[12px] text-muted-foreground">45s ago</span>
        </div>
        <ul className="border-y border-border bg-muted/60 text-[13px]">
          {lines.map((l) => (
            <li key={l.name} className="flex items-center justify-between gap-3 border-b border-border px-4 py-2 last:border-b-0">
              <span>{l.name}</span>
              <span className="flex items-center gap-2">
                <span className="font-mono text-[12.5px]">{euro(l.price)}</span>
                <button type="button" aria-label={`Remove ${l.name}`} disabled={Boolean(done)} onClick={() => setRemoved((s) => [...s, l.name])} className="grid size-6 place-items-center rounded-full text-muted-foreground outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-(--ki-orange) disabled:opacity-40">
                  ×
                </button>
              </span>
            </li>
          ))}
          {lines.length === 0 && <li className="px-4 py-2 text-muted-foreground">Everything is in the fridge.</li>}
        </ul>
        <p className="flex justify-between px-4 py-2.5 text-[13px] font-medium">
          <span>
            {lines.length} item{lines.length === 1 ? "" : "s"}, delivered by {CONFIG.missing.by}
          </span>
          <span className="font-mono">{euro(total)}</span>
        </p>
        <div className="flex items-center justify-end gap-2 border-t border-border bg-muted/40 px-4 py-2.5" aria-live="polite">
          {done ? (
            <p className="mr-auto text-[13px] font-medium">{done === "ordered" ? `Ordered. At the door by ${CONFIG.missing.by}.` : "Skipped. The plan works without it."}</p>
          ) : null}
          {done ? (
            <button type="button" onClick={() => { setDone(null); setRemoved([]); }} className="h-8 rounded-[8px] border border-border bg-card px-3 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-(--ki-orange)">
              Undo
            </button>
          ) : (
            <>
              <button type="button" onClick={() => setDone("skipped")} className="h-8 rounded-[8px] border border-border bg-card px-3 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-(--ki-orange)">
                Skip
              </button>
              <button type="button" disabled={!lines.length} onClick={() => setDone("ordered")} className="h-8 rounded-[8px] bg-(--ki-orange) px-4 text-[13px] font-medium text-(--ki-on-orange) outline-none focus-visible:ring-2 focus-visible:ring-(--ki-orange) focus-visible:ring-offset-2 disabled:opacity-50">
                Order
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── 05 The home screen ── */

interface Widget {
  id: string;
  label: string;
  value: string;
  tone: "light" | "dark" | "orange";
}

function WidgetFace({ w, small }: { w: Widget; small?: boolean }) {
  return (
    <span className={cn("flex size-full flex-col rounded-[14px] p-2.5 text-left", w.tone === "dark" ? "bg-[#1f1a16] text-[#f3ece3]" : w.tone === "orange" ? "bg-(--ki-orange) text-(--ki-on-orange)" : "bg-[#fbf8f4] text-[#1f1a16]")}>
      <span className="text-[9.5px] font-medium">{w.label}</span>
      <span className={cn("mt-1 leading-tight font-semibold", small ? "text-[12px]" : "text-[13px]", w.id === "timer" && "font-mono text-[15px]")}>{w.value}</span>
    </span>
  );
}

function HomeScreen({ r, still }: { r: Recipe; still: boolean }) {
  const all: Widget[] = [
    { id: "tonight", label: "Tonight", value: r.name, tone: "light" },
    { id: "timer", label: "Timer", value: mmss(r.cook[0].secs ?? 540), tone: "dark" },
    { id: "buy", label: "To buy", value: r.buy.map((b) => b.name).join(", ") || "Nothing", tone: "orange" },
    { id: "first", label: "Use first", value: r.uses[0], tone: "light" },
    { id: "table", label: "On the table in", value: `${r.minutes} min`, tone: "light" },
    { id: "week", label: "This week", value: "5 dinners planned", tone: "dark" },
    { id: "left", label: "Leftovers", value: "2 boxes, Thu", tone: "light" },
  ];
  const [pinned, setPinned] = useState<string[]>(["tonight", "timer", "buy", "first"]);
  const shown = all.filter((w) => pinned.includes(w.id)).slice(0, 6);
  return (
    <>
      <p className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[12.5px]">
        <span className="inline-flex items-center gap-1 rounded-full bg-card py-0.5 pr-2.5 pl-1">
          <IngredientArt id={r.needs[0] as Ingredient ?? "tomatoes"} className="size-5" />
          {r.name}
        </span>
        <span className="text-muted-foreground">
          · {pinned.length} of {all.length} on the home screen
        </span>
      </p>
      <div className="relative mt-8 h-[470px] overflow-hidden sm:h-[500px]">
        <div aria-hidden className="absolute inset-x-0 top-[70px] bottom-0">
          <Wood seed={11} />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,var(--background),transparent_25%,transparent_80%,var(--background))]" />
        </div>
        <div className="absolute top-0 left-1/2 z-10 h-[420px] w-[230px] -translate-x-1/2 rounded-[38px] bg-[#0d0b0a] p-[6px] shadow-[0_30px_50px_-20px_rgb(0_0_0/0.6)]">
          <div className="h-full overflow-hidden rounded-[32px] bg-[linear-gradient(170deg,#e9dccb,#d2bfa6)] text-[#1f1a16] dark:bg-[linear-gradient(170deg,#3a3029,#251f1a)] dark:text-[#f3ece3]">
            <StatusBar time="18:58" />
            <ul aria-label="On the home screen" className="grid grid-cols-2 gap-2 px-3">
              {shown.map((w) => (
                <li key={w.id} className="aspect-square">
                  <WidgetFace w={w} small />
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="absolute inset-x-0 top-[230px] z-20">
          <Marquee label="Widgets" speed="slow" gap={18} still={still} controls="end" className="[&_[data-slot=marquee-toggle]]:mx-auto">
            {all.map((w, i) => {
              const on = pinned.includes(w.id);
              return (
                <button key={w.id} type="button" aria-pressed={on} onClick={() => setPinned((p) => (on ? p.filter((x) => x !== w.id) : [...p, w.id]))} className={cn("flex h-[118px] w-[132px] flex-col overflow-hidden rounded-[16px] shadow-[0_14px_24px_-10px_rgb(0_0_0/0.4)] outline-none focus-visible:ring-2 focus-visible:ring-(--ki-orange)", i % 2 ? "rotate-[2deg]" : "-rotate-[2deg]")}>
                  <span className="min-h-0 flex-1">
                    <WidgetFace w={w} />
                  </span>
                  <span className="bg-black/70 px-2.5 py-1 text-left text-[9.5px] text-white">{on ? "On the home screen" : "Tap to add"}</span>
                </button>
              );
            })}
          </Marquee>
        </div>
      </div>
    </>
  );
}

/* ── 06 Say next ── */

function SayNext({ r, still }: { r: Recipe; still: boolean }) {
  const [step, setStep] = useState(0);
  const [holding, setHolding] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const s = r.cook[step];
  useEffect(() => {
    if (left === null || left <= 0 || still) return;
    const t = window.setTimeout(() => setLeft((v) => (v === null ? null : v - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [left, still]);
  const release = () => {
    if (!holding) return;
    setHolding(false);
    const next = (step + 1) % r.cook.length;
    setStep(next);
    setLeft(r.cook[next].secs);
  };
  const keyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === " " || e.key === "Enter") && !e.repeat) {
      e.preventDefault();
      setHolding(true);
    }
  };
  const keyUp = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      release();
    }
  };
  const cols = 15;
  const rows = 8;
  return (
    <div className="rounded-[22px] bg-(--ki-panel) px-6 py-10 text-center sm:px-10">
      <p className={cn(MONO, "text-[9.5px] text-muted-foreground")}>
        Step {step + 1} of {r.cook.length} · {r.name}
      </p>
      <p aria-live="polite" key={`${r.id}-${step}`} className={cn("mx-auto mt-4 max-w-[22ch] text-[26px] leading-[1.15] sm:text-[30px]", SERIF, !still && "su-ki-in")}>
        {s.text}
      </p>
      <div aria-hidden className="relative mx-auto mt-6 grid size-[120px] place-items-center overflow-hidden rounded-full bg-[#1f1a16]">
        <svg viewBox="0 0 120 120" className="size-full">
          {Array.from({ length: rows }, (_, y) =>
            Array.from({ length: cols }, (_, x) => {
              const cx = 18 + x * 6;
              const cy = 52 + y * 6;
              const dome = Math.abs(x - (cols - 1) / 2) <= 2 + y * 0.9;
              if (!dome) return null;
              return <circle key={`${x}-${y}`} cx={cx} cy={cy} r="1.7" fill="#f0743f" opacity={0.35 + (y / rows) * 0.6} className={holding ? "su-ki-wave" : undefined} style={holding ? { animationDelay: `${x * 45}ms` } : undefined} />;
            }),
          )}
        </svg>
      </div>
      <p className="mt-3 h-5 font-mono text-[13px] tabular-nums text-muted-foreground">{left !== null ? (left > 0 ? `${mmss(left)} on the timer` : s.secs ? "Time. Say next when it is done." : "By eye. Say next when it looks right.") : ""}</p>
      <button
        type="button"
        aria-pressed={holding}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setHolding(true);
        }}
        onPointerUp={release}
        onPointerCancel={() => setHolding(false)}
        onKeyDown={keyDown}
        onKeyUp={keyUp}
        className={cn("mt-3 h-10 touch-none rounded-full px-5 text-[13.5px] font-medium shadow-[0_2px_8px_rgb(0_0_0/0.08)] outline-none select-none focus-visible:ring-2 focus-visible:ring-(--ki-orange) focus-visible:ring-offset-2", holding ? "scale-[0.97] bg-(--ki-orange) text-(--ki-on-orange)" : "bg-card")}
      >
        {holding ? "Listening… let go" : CONFIG.voice.button}
      </button>
    </div>
  );
}

/* ── 08 The closing word swap ── */

function Swap({ words, still }: { words: string[]; still: boolean }) {
  const [i, setI] = useState(0);
  const box = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver !== "function") return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (still || !seen) return;
    const t = window.setTimeout(() => setI((v) => (v + 1) % words.length), 2400);
    return () => window.clearTimeout(t);
  }, [i, still, seen, words.length]);
  return (
    <span ref={box} className="inline-block">
      <span className="sr-only">{words.join(", ")}</span>
      <span aria-hidden key={i} className={cn("inline-block text-(--ki-orange-ink)", !still && i > 0 && "su-ki-in")}>
        {words[i]}.
      </span>
    </span>
  );
}

/* ── The page ── */

const onMotionChange = (cb: () => void) => {
  const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  mq?.addEventListener("change", cb);
  return () => mq?.removeEventListener("change", cb);
};
/** Still for shots and reduced motion: `?still=1` or prefers-reduced-motion. False on the server and while hydrating, so the HTML matches. */
const useStill = () => useSyncExternalStore(onMotionChange, wantsStill, () => false);

export interface KitchenLandingTemplateProps {
  /** Product name in the header, the chat, the order and the footer. Default CONFIG.brand ("Simmer"). */
  brand?: string;
  /** "auto" (default) follows the host page's theme; "light" or "dark" keeps one. The wood darkens with it. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

export function KitchenLandingTemplate({ brand = CONFIG.brand, theme = "auto", className }: KitchenLandingTemplateProps) {
  const [have, setHave] = useState<Ingredient[]>(CONFIG.start);
  const [prepDone, setPrepDone] = useState<number[]>([0]);
  const [tier, setTier] = useState(CONFIG.price.tiers[0].id);
  const [moved, setMoved] = useState(false);
  const still = useStill();
  const anim = moved && !still;
  const r = planFor(have, CONFIG.recipes);
  const toggle = (i: Ingredient) => {
    setMoved(true);
    setPrepDone([]);
    setHave((h) => (h.includes(i) ? h.filter((x) => x !== i) : CONFIG.tiles.filter((t) => t === i || h.includes(t))));
  };
  const price = CONFIG.price.tiers.find((t) => t.id === tier) ?? CONFIG.price.tiers[0];
  const aside = (k: "plan" | "prep" | "cook", extra: ReactNode) => (
    <div className="max-w-[380px]">
      <p className={cn(MONO, "text-muted-foreground")}>
        {CONFIG.story[k].step} · {k === "plan" ? CONFIG.now : k === "prep" ? "18:44" : "18:51"}
      </p>
      <h3 className={cn("mt-3 text-[34px] leading-[1.05] tracking-[-0.01em] sm:text-[40px]", SERIF)}>{CONFIG.story[k].title}</h3>
      <p className="mt-3 text-[15px] leading-[1.6] text-muted-foreground">{CONFIG.story[k].text}</p>
      <p className="mt-4 font-mono text-[12px]">{extra}</p>
    </div>
  );
  const scenes: PhoneScrollScene[] = [
    { id: "plan", label: "Plan", screen: <TonightScreen r={r} brand={brand} anim={anim} />, aside: aside("plan", `${r.minutes} min · ${r.uses.length} things used · ${r.buy.length} to buy`) },
    { id: "prep", label: "Prep", screen: <PrepScreen r={r} done={prepDone} onTick={(i) => setPrepDone((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]))} />, aside: aside("prep", `${prepDone.length} of ${r.prep.length} done`) },
    { id: "cook", label: "Cook", screen: <CookScreen r={r} step={0} />, aside: aside("cook", r.cook.map((c, i) => `${i + 1}. ${c.secs ? mmss(c.secs) : "by eye"}`).join("  ")) },
  ];
  const words = [r.short, ...CONFIG.closing.words.filter((w) => w !== r.short)];
  return (
    <div
      data-palette="kitchen-landing"
      data-theme={theme === "auto" ? undefined : theme}
      data-still={still || undefined}
      id="ki-top"
      className={cn("relative isolate w-full overflow-x-clip bg-background font-[family-name:var(--ki-sans)] text-foreground", theme === "dark" && "dark", className)}
      style={{ "--ki-serif": "Georgia, 'Iowan Old Style', 'Charter', ui-serif, 'Times New Roman', serif", "--ki-sans": "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif", "--su-accent": "var(--ki-orange)" } as CSSProperties}
    >
      <style href="su-palette-kitchen-landing" precedence="default">{PALETTE_CSS}</style>
      <style>{CSS}</style>
      <SiteHeader brand={<Mark name={brand} />} brandLabel={brand} nav={CONFIG.nav} signIn={{ label: "Sign in", href: "#" }} cta={{ label: CONFIG.cta, href: "#price" }} />
      <main>
        <Hero have={have} onToggle={toggle} r={r} brand={brand} anim={anim} still={still} />

        <section id="tonight" aria-label="Tonight, step by step">
          <PhoneScrollStory
            scenes={scenes}
            fan={[<FridgeScreen key="f" have={have} />, <WeekScreen key="w" r={r} />]}
            phoneSide="left"
            phoneWidth={290}
            indexLabel="Tonight's steps"
            screenClassName="bg-(--ki-screen)"
            backdrop={
              <div className="absolute inset-x-0 top-[62%] bottom-0">
                <Wood seed={3} />
                <div className="absolute inset-x-0 top-0 h-16 bg-[linear-gradient(to_bottom,rgb(0_0_0/0.12),transparent)]" />
              </div>
            }
          />
        </section>

        <section id="evenings" aria-labelledby="ki-evenings" className="mx-auto max-w-[1440px] px-5 pt-20 sm:px-8 lg:pt-28">
          <div className="mx-auto max-w-[680px] text-center">
            <p className={cn(MONO, "text-muted-foreground")}>{CONFIG.evenings.eyebrow}</p>
            <h2 id="ki-evenings" className={cn("mt-4 text-[44px] leading-[1.04] tracking-[-0.02em] sm:text-[60px]", SERIF)}>
              {CONFIG.evenings.title[0]}
              <br />
              {CONFIG.evenings.title[1]}
            </h2>
            <p className="mt-4 text-[15px] leading-[1.6] text-muted-foreground">{CONFIG.evenings.lead}</p>
          </div>
          <Evenings still={still} />
        </section>

        <section aria-labelledby="ki-missing" className="border-y border-border bg-(--ki-band) px-5 py-20 sm:px-8 lg:py-28">
          <Missing key={r.id} r={r} brand={brand} />
        </section>

        <section id="home-screen" aria-labelledby="ki-home" className="pt-20 lg:pt-24">
          <div className="mx-auto max-w-[680px] px-5 text-center">
            <p className={cn(MONO, "text-muted-foreground")}>{CONFIG.home.eyebrow}</p>
            <h2 id="ki-home" className={cn("mt-4 text-[44px] leading-[1.04] tracking-[-0.02em] sm:text-[60px]", SERIF)}>
              {CONFIG.home.title}
            </h2>
            <p className="mt-4 text-[15px] leading-[1.6] text-muted-foreground">{CONFIG.home.lead}</p>
          </div>
          <HomeScreen key={r.id} r={r} still={still} />
        </section>

        <section aria-labelledby="ki-voice" className="mx-auto grid max-w-[1100px] items-center gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_500px] lg:py-28">
          <div>
            <p className={cn(MONO, "text-muted-foreground")}>{CONFIG.voice.eyebrow}</p>
            <h2 id="ki-voice" className={cn("mt-4 text-[44px] leading-[1.04] tracking-[-0.02em] sm:text-[60px]", SERIF)}>
              {CONFIG.voice.title}
            </h2>
            <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.6] text-muted-foreground">{CONFIG.voice.lead}</p>
          </div>
          <SayNext key={r.id} r={r} still={still} />
        </section>

        <section id="price" aria-labelledby="ki-price" className="border-t border-border px-5 py-20 text-center sm:px-8 lg:py-24">
          <p className={cn(MONO, "text-muted-foreground")}>{CONFIG.price.eyebrow}</p>
          <h2 id="ki-price" className={cn("mt-4 text-[40px] leading-[1.04] tracking-[-0.02em] sm:text-[60px]", SERIF)}>
            {CONFIG.price.title}
          </h2>
          <SegmentedControl aria-label="Plates a night" size="sm" options={CONFIG.price.tiers.map((t) => ({ value: t.id, label: t.label }))} value={tier} onValueChange={setTier} className="mx-auto mt-6" />
          <p className="mt-7 flex items-end justify-center gap-2" aria-live="polite">
            <span className={cn("text-[84px] leading-[0.85] tracking-[-0.03em]", SERIF)}>€{price.price}</span>
            <span className="pb-2 text-[15px] text-muted-foreground">a month</span>
          </p>
          <p className="mt-4 text-[15px]">{price.text}</p>
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">{CONFIG.price.note}</p>
        </section>
      </main>

      <footer className="relative overflow-hidden">
        <Wood seed={19} />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,var(--background),transparent_18%)]" />
        <div className="relative mx-auto max-w-[1100px] px-5 pt-24 pb-10 sm:px-8">
          <p className={cn("text-center text-[40px] leading-[1.1] tracking-[-0.02em] sm:text-[64px]", SERIF)}>
            {CONFIG.closing.lead}{" "}
            <span aria-hidden className="inline-grid size-[0.86em] translate-y-[0.1em] place-items-center rounded-[0.2em] bg-[linear-gradient(160deg,#fffaf2,#efe2cf)] shadow-[0_6px_14px_-4px_rgb(80_50_20/0.35)]">
              <IngredientArt id={(r.needs[0] as Ingredient) ?? "tomatoes"} className="size-[0.62em]" />
            </span>{" "}
            <Swap key={r.id} words={words} still={still} />
          </p>
          <p className="mt-7 text-center">
            <a href="#ki-top" className={ORANGE_BTN}>
              {CONFIG.cta}
            </a>
          </p>
          <div className="mt-16 grid gap-10 border-t border-foreground/15 pt-8 md:grid-cols-2">
            <div>
              <p className={cn("text-[64px] leading-none tracking-[-0.02em] sm:text-[80px]", SERIF)}>{brand}</p>
              <p className="mt-3 max-w-[38ch] text-[13px] leading-[1.6] text-foreground/75">{CONFIG.closing.tagline}</p>
            </div>
            <div>
              <p className={cn(MONO, "text-foreground/60")}>This week</p>
              <ul className="mt-3 text-[13.5px]">
                {CONFIG.week.map(([d, dish], i) => (
                  <li key={d} className="flex gap-4 py-1">
                    <span className="w-8 font-mono text-[11px] text-foreground/60 uppercase">{d}</span>
                    {i === 0 ? r.name : dish}
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-foreground/70">
                {CONFIG.footer.links.map((l) => (
                  <a key={l} href="#" className="hover:text-foreground">
                    {l}
                  </a>
                ))}
                <span className="ml-auto">{CONFIG.footer.note}</span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default KitchenLandingTemplate;
