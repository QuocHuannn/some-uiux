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
  { id: "boat", src: set("boat"), width: 1000, height: 737, alt: "A white paper boat on dark blue water", caption: "Boat", description: "Printer paper in the studio sink" },
  { id: "globe", src: set("globe"), width: 778, height: 1000, alt: "A glass ball with a tiny white house inside, throwing a long shadow", caption: "House in a ball", description: "Glass, plaster, a torch at ten centimetres" },
  { id: "marble", src: set("marble"), width: 778, height: 1000, alt: "Grey and white marble with one gold crack", caption: "Fault line", description: "Ink on milk, gold leaf" },
  { id: "prism", src: set("prism"), width: 1344, height: 768, alt: "A prism on white splitting a beam of light into colours", caption: "Prism", description: "Sunlight, half past nine, no lamps" },
];

export const TRAIL: TrailImage[] = WORK.map((w) => ({ src: w.src, alt: w.alt }));

export const CLIENTS: CaseStudyStory[] = [
  { id: "brask", customer: "Brask", monogram: "B", title: "A winter campaign shot on a kitchen table", summary: "Nine glasshouses, built in three weeks, for a maker of garden glass.", metrics: [{ value: "9", label: "sets built" }], href: "#brask" },
  { id: "loma", customer: "Loma Press", monogram: "L", title: "Twelve book covers from one kilo of sand", summary: "The same hills, moved and lit again for every title in the series.", metrics: [{ value: "12", label: "covers from one set" }], href: "#loma" },
  { id: "fennick", customer: "Fennick", monogram: "F", title: "A fox that had to look good from both sides", summary: "The mascot of a children's museum, first in clay, later in bronze.", metrics: [{ value: "2.1 m", label: "tall, the bronze one" }], href: "#fennick" },
];

const shelf = (file: string, alt: string, width = 1200, height = 800): MoodboardPhoto => ({ src: `/demo/workspace/${file}.webp`, alt, width, height });
export const WALL: MoodboardPhoto[] = [
  shelf("harbour-morning", "Fishing boats tied up in morning mist"),
  { src: set("marble"), alt: "Grey and white marble with a gold crack", width: 778, height: 1000 },
  shelf("bridge-dusk", "A stone bridge at dusk with lamps in the water"),
  { src: set("fox"), alt: "A glazed fox on a green shelf", width: 1000, height: 1000 },
  shelf("kitchen-table", "A bowl of pears on a kitchen table"),
  { src: set("desert"), alt: "Low sand hills lit from the side", width: 801, height: 1000 },
  shelf("market-stalls", "Vegetables on a market stall"),
  { src: set("globe"), alt: "A glass ball with a small house inside", width: 778, height: 1000 },
  { src: set("boat"), alt: "A paper boat on dark water", width: 1000, height: 737 },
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
