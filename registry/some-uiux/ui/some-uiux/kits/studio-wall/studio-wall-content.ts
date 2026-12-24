/**
 * The words and pictures of the Studio Wall kit: Plinth, a made-up studio that builds small sets and photographs them.
 * The pictures under /demo are the kit's own samples: put yours in public/ and change the addresses here.
 */
import type { TeamMember } from "../../blocks/marketing/team-grid";
import type { CaseStudyStory } from "../../case-studies/case-studies";
import type { TrailImage } from "../../image-trail/image-trail";
import type { MoodboardPhoto } from "../../infinite-moodboard/infinite-moodboard";
import type { LightboxImage } from "../../lightbox/lightbox";

export const NAME = "Plinth";

export const NAV = [
  { label: "Work", href: "#work" },
  { label: "Clients", href: "#clients" },
  { label: "People", href: "#people" },
];

const set = (file: string) => `/demo/marketing/template-studio-landing/${file}.webp`;

export const ROOM = { src: set("room"), alt: "The studio: a white room with one softbox and a wooden stool" };

/** Titles say what it is; the second line says what it was made of. */
export const WORK: LightboxImage[] = [
  { id: "greenhouse", src: set("greenhouse"), width: 1000, height: 650, alt: "A glowing glass greenhouse on dark ground at night", caption: "Greenhouse, 40 cm wide", description: "Microscope slides, solder, one bicycle lamp" },
  { id: "fox", src: set("fox"), width: 1000, height: 1000, alt: "A glazed brown fox sitting on a green shelf", caption: "Fox on a shelf", description: "Fired clay, eleven coats of glaze" },
  { id: "ridges", src: set("ridges"), width: 778, height: 1000, alt: "Rows of soft pink and violet ridges fading into white", caption: "Range", description: "Folded felt under two coloured lamps" },
  { id: "desert", src: set("desert"), width: 801, height: 1000, alt: "Low sand hills lit from the side against a pale sky", caption: "Desert, one kilo", description: "Sand, a hairdryer, a white wall" },
  { id: "globe", src: set("globe"), width: 778, height: 1000, alt: "A glass ball with a tiny white house inside, throwing a long shadow", caption: "House in a ball", description: "Glass, plaster, a torch at ten centimetres" },
  { id: "marble", src: set("marble"), width: 778, height: 1000, alt: "Grey and white marble with one gold crack", caption: "Fault line", description: "Ink on milk, gold leaf" },
  { id: "boat", src: set("boat"), width: 1000, height: 737, alt: "A white paper boat on dark blue water", caption: "Boat", description: "Printer paper in the studio sink" },
  { id: "prism", src: set("prism"), width: 1344, height: 768, alt: "A prism on white splitting a beam of light into colours", caption: "Prism", description: "Sunlight, half past nine, no lamps" },
];

export const DESERT = set("desert");

export const TRAIL: TrailImage[] = WORK.map((w) => ({ src: w.src, alt: w.alt }));

export const CLIENTS: CaseStudyStory[] = [
  { id: "brask", customer: "Brask", monogram: "B", image: { src: set("greenhouse"), alt: "One of the nine glasshouses, lit from inside" }, title: "A winter campaign shot on a kitchen table", summary: "Nine glasshouses, built in three weeks, for a maker of garden glass.", metrics: [{ value: "9", label: "sets built" }], href: "#brask" },
  { id: "loma", customer: "Loma Press", monogram: "L", image: { src: set("desert"), alt: "The sand hills, as on the first cover" }, title: "Twelve book covers from one kilo of sand", summary: "The same hills, moved and lit again for every title in the series.", metrics: [{ value: "12", label: "covers from one set" }], href: "#loma" },
  { id: "fennick", customer: "Fennick", monogram: "F", image: { src: set("fox"), alt: "The fox in clay, glazed" }, title: "A fox that had to look good from both sides", summary: "The mascot of a children's museum, first in clay, later in bronze.", metrics: [{ value: "2.1 m", label: "tall, the bronze one" }], href: "#fennick" },
];

const scrap = (file: string, alt: string, width: number, height: number): MoodboardPhoto => ({ src: `/demo/${file}.webp`, alt, width, height });
/** Other things than the work above, so the wall is not the same pictures again. */
export const WALL: MoodboardPhoto[] = [
  scrap("workspace/harbour-morning", "Fishing boats tied up in morning mist", 1200, 800),
  scrap("auth/glass-arches-light", "Three glass arches in green light", 880, 1320),
  scrap("workspace/kitchen-table", "A bowl of pears on a kitchen table", 1200, 800),
  scrap("catalogue/drawer", "An open card drawer with handwritten tabs", 1400, 933),
  scrap("workspace/bridge-dusk", "A stone bridge at dusk with lamps in the water", 1200, 800),
  scrap("workspace/launch-cover", "Folds of violet silk", 1200, 800),
  scrap("workspace/market-stalls", "Vegetables on a market stall", 1200, 800),
  scrap("frontdesk/bench-phone", "An old telephone on a wooden bench", 1600, 1067),
  scrap("catalogue/cabinet-light", "A wall of small wooden drawers", 1536, 1024),
  scrap("frontdesk/trade-salon", "A round mirror among plants", 1200, 800),
  scrap("auth/glass-arches-dark", "Three glass arches at night", 880, 1320),
  scrap("workspace/window-light", "A desk in the light of a tall window", 1200, 800),
  scrap("marketing/template-analytics-landing/window", "A chair by a window in blue light", 1344, 768),
  scrap("workspace/notebook-flatlay", "An open notebook on linen", 1200, 800),
  scrap("marketing/template-meeting-notes-landing/night", "A glass room at night with one lamp on", 1344, 768),
];

const face = (file: string) => `/demo/team/${file}.jpg`;
export const PEOPLE: TeamMember[] = [
  { name: "Ada Park", role: "Builds the sets", avatar: face("ada-park") },
  { name: "Bruno Costa", role: "Lights them", avatar: face("bruno-costa") },
  { name: "Emeka Nwosu", role: "Takes the picture", avatar: face("emeka-nwosu") },
  { name: "Freya Holm", role: "Picks up the phone", avatar: face("freya-holm") },
];

export const FOOTER = [
  { label: "Work", href: "#work" },
  { label: "Clients", href: "#clients" },
  { label: "People", href: "#people" },
  { label: "Write to us", href: "#contact" },
];
