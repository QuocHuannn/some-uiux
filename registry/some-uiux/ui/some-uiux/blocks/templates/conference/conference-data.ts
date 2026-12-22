/** @registry part-of="template-conference" */
/** What the page shows, and a made-up two-day conference on weaving to fill it. Replace CONFERENCE with yours. */

/** A room is a warp: one colour that runs the whole day. `day` and `night` are [thread, text on it]. */
export interface Room {
  id: string;
  name: string;
  /** What happens there and how many people fit, in a few words. */
  note: string;
  day: [thread: string, text: string];
  night: [thread: string, text: string];
}

export type SessionKind = "talk" | "demo" | "workshop" | "together" | "break";

export interface Session {
  id: string;
  /** ISO day, "2027-05-21". */
  day: string;
  /** Venue time, "10:30". An end before the start is on the next day. */
  start: string;
  end: string;
  /** Room id. Sessions of kind "together" and "break" run across every room. */
  room: string;
  kind: SessionKind;
  title: string;
  /** Two or three sentences. Breaks have none. */
  about?: string;
  /** What to bring, or who it suits. */
  bring?: string;
  /** Speaker ids. */
  by?: string[];
  /** Places left. Leave out when nobody counts; 0 is full. */
  left?: number;
  /** Id of the same session at another time: offered when this one is full or clashes. */
  again?: string;
  streamed?: boolean;
}

/** A small piece of cloth. `draft` is one repeat, "1" where the warp is on top; colours are thread keys, repeated. */
export interface ClothDraft {
  draft: string[];
  /** m, i, w: the first, second and third room. k: ink. p: undyed. */
  warp: string;
  weft: string;
}

export interface Speaker {
  id: string;
  name: string;
  from: string;
  does: string;
  /** The cloth they bring, and its name. */
  cloth: ClothDraft & { name: string };
}

export interface Ticket {
  id: string;
  name: string;
  includes: string;
  /** Whole units of the currency, tax included. */
  price: number;
  /** Days it lets you in, as ISO days. Empty for a stream. */
  days: string[];
  stream?: boolean;
  /** How many are left. 0 is sold out; leave out when there are plenty. */
  left?: number;
  /** Shown on a sold out ticket. */
  soldOut?: string;
}

export interface Route {
  name: string;
  sessions: string[];
}

export interface Conference {
  name: string;
  /** The name as woven, one entry per line on a phone. Capitals, digits, & and - only. */
  woven: string[];
  year: number;
  headline: string;
  lead: string;
  city: string;
  country: string;
  timeZone: string;
  locale: string;
  currency: string;
  days: string[];
  rooms: Room[];
  sessions: Session[];
  /** Heading over the speakers. */
  speakersTitle: string;
  speakers: Speaker[];
  /** Ready-made choices for someone who does not know where to start. */
  routes: Route[];
  tickets: Ticket[];
  lunch: { name: string; note: string; price: number };
  /** From this many tickets for the venue, `percent` comes off them. */
  group: { from: number; percent: number };
  /** How long an order waits for its money, in words: "48 hours". */
  hold: string;
  /** How people pay, as a sentence. */
  payment: string;
  /** Tax already in the prices, in percent. */
  tax: { name: string; percent: number };
  /** The last day a change still reaches the lanyard, in words. */
  weaveBy: string;
  refunds: string;
  email: string;
  /** `stop` is what the dot on the street of the plan is; `rails` draws a tram line there. */
  venue: { name: string; address: string; about: string; access: string; stop: string; rails?: boolean };
  travel: { by: string; how: string }[];
  stay: { name: string; note: string; walk: string; price: string }[];
}

const FRI = "2027-05-21";
const SAT = "2027-05-22";

const TWILL = ["1100", "0110", "0011", "1001"];
const HERRINGBONE = ["11001001", "01100011", "00110110", "10011100"];
const BIRDSEYE = ["10001000", "01010101", "00100010", "01010101"];
const BASKET = ["1100", "1100", "0011", "0011"];
const SATIN = ["11101", "01111", "11110", "10111", "11011"];
const PLAIN = ["10", "01"];
const DIAMOND = ["1100011", "0110110", "0011100", "0110110", "1100011", "1001001"];
const BLOCKS = ["11101110", "11011101", "10111011", "01110111", "00010001", "00100010", "01000100", "10001000"];

export const CONFERENCE: Conference = {
  name: "Open Shed",
  woven: ["OPEN", "SHED"],
  year: 2027,
  headline: "Two days on weaving, in a mill that stopped in 1994 and starts again for the weekend.",
  lead: "Twenty-seven sessions run in three rooms, so nobody sees them all. Pick yours and they become a thread through the programme. Then we weave that thread into the lanyard you wear.",
  city: "Łódź",
  country: "Poland",
  timeZone: "Europe/Warsaw",
  locale: "en-GB",
  currency: "EUR",
  days: [FRI, SAT],
  rooms: [
    { id: "madder", name: "Madder Hall", note: "Talks, 320 seats, streamed", day: ["#c2301c", "#ffffff"], night: ["#f2694f", "#120f2e"] },
    { id: "indigo", name: "Indigo Room", note: "Demonstrations, 90 seats", day: ["#2a45c9", "#ffffff"], night: ["#8fa3ff", "#120f2e"] },
    { id: "weld", name: "Weld Floor", note: "Workshops at the looms", day: ["#eeb021", "#1b1648"], night: ["#f5c242", "#120f2e"] },
  ],
  sessions: [
    { id: "doors-fri", day: FRI, start: "09:00", end: "09:30", room: "madder", kind: "break", title: "Doors, coffee, poppy-seed cake" },
    { id: "quiet", day: FRI, start: "09:30", end: "10:15", room: "madder", kind: "together", title: "The day the mill went quiet", by: ["halina"], streamed: true, about: "Halina Wrona minded forty looms on this floor for twenty-three years. She was on shift when they were switched off on 30 September 1994. She tells it standing where her looms stood, and then switches one on." },
    { id: "twill", day: FRI, start: "10:30", end: "11:15", room: "madder", kind: "talk", title: "Twill is a staircase", by: ["tomas"], streamed: true, about: "Why denim leans, why herringbone turns back, and how both come from moving over by one. School arithmetic, a lot of squared paper, no loom needed.", bring: "Suits you if you have never woven anything." },
    { id: "vat-fri", day: FRI, start: "10:30", end: "11:30", room: "indigo", kind: "demo", title: "An indigo vat from cold", by: ["nkechi"], left: 22, again: "vat-sat", about: "Nkechi starts a vat with henna, lime and patience, and shows what a healthy one looks, smells and sounds like. Cloth goes in green and turns blue in front of you.", bring: "Wear something you do not mind splashing." },
    { id: "shafts-fri", day: FRI, start: "10:30", end: "12:30", room: "weld", kind: "workshop", title: "Twelve shafts in two hours", by: ["saoirse"], left: 3, again: "shafts-sat", about: "Sixteen table looms, already warped. You thread nothing: you change the tie-up, weave a hand’s width, and change it again, until you can see the pattern coming before you throw the shuttle.", bring: "Suits you if you have woven plain cloth before." },
    { id: "reading", day: FRI, start: "11:30", end: "12:15", room: "madder", kind: "talk", title: "Reading a cloth you may not unpick", by: ["ilse"], streamed: true, about: "A museum conservator works out how a 1640 table linen was made with a lamp, a lens and a counting needle. Bring questions about the thing in your grandmother’s drawer." },
    { id: "red", day: FRI, start: "11:45", end: "12:30", room: "indigo", kind: "demo", title: "A red that survives the wash", by: ["farid"], left: 40, about: "Madder root, alum, and the mistake that turns red into brick: heat. Farid dyes five skeins at five temperatures and hangs them up in order." },
    { id: "lunch-fri", day: FRI, start: "12:30", end: "13:45", room: "madder", kind: "break", title: "Lunch in the boiler house" },
    { id: "waste", day: FRI, start: "13:45", end: "14:30", room: "madder", kind: "talk", title: "What a mill throws away", by: ["mirela"], streamed: true, about: "Nine kilos of every hundred leave a weaving mill as ends, edges and fluff. Mirela followed one week of it out of the gate, and found three people who wanted it." },
    { id: "mend-fri", day: FRI, start: "13:45", end: "15:15", room: "weld", kind: "workshop", title: "Mend a tear with its own warp", by: ["aiko"], left: 6, again: "mend-sat", about: "You take threads from a hidden hem and weave the hole shut with them, so the repair fades along with the garment.", bring: "Bring one torn thing in a plain or twill weave." },
    { id: "alone", day: FRI, start: "14:00", end: "14:45", room: "indigo", kind: "demo", title: "Warping a loom on your own", by: ["petr"], left: 31, about: "The job every book says needs two people. Petr does it with a water bottle, a broom handle and eleven minutes, then does it again slowly." },
    { id: "allowed", day: FRI, start: "14:45", end: "15:30", room: "madder", kind: "talk", title: "Who may weave this pattern?", by: ["itzel"], streamed: true, about: "Some patterns belong to a family, a village or a rite. Itzel explains how her cooperative answers the brands that write to it, with two real letters read aloud." },
    { id: "looms", day: FRI, start: "15:00", end: "16:00", room: "indigo", kind: "demo", title: "Four looms, one minute each", by: ["petr", "halina"], left: 12, about: "A hand loom, a dobby, a shuttle loom from 1958 and a rapier loom weave the same cloth for a minute. Ear defenders at the door. The shuttle loom wins nothing but your heart." },
    { id: "cards-fri", day: FRI, start: "15:30", end: "16:45", room: "weld", kind: "workshop", title: "Punch your own cards", by: ["mirela"], left: 8, again: "cards-sat", about: "Draw on squared paper, punch the cards by hand, hang them on the jacquard head and watch your drawing come up in thread.", bring: "Bring a drawing no bigger than 48 by 48 squares." },
    { id: "hour", day: FRI, start: "15:45", end: "16:30", room: "madder", kind: "talk", title: "Pay by the hour, not the metre", by: ["rohan"], streamed: true, about: "What changed in one workshop of thirty-one weavers when the piece rate ended: fewer faults, slower cloth, and a fight about Saturdays." },
    { id: "bring", day: FRI, start: "17:00", end: "18:00", room: "madder", kind: "together", title: "Bring a cloth", by: ["ilse", "farid"], about: "Everyone who wants to puts one piece of cloth on the long table and says one sentence about it. Last year there were 140 pieces and a tent." },

    { id: "coffee-sat", day: SAT, start: "09:30", end: "10:00", room: "madder", kind: "break", title: "Coffee, and the loom warms up" },
    { id: "double", day: SAT, start: "10:00", end: "10:45", room: "madder", kind: "talk", title: "Weave two cloths at once", by: ["tomas"], streamed: true, about: "Double cloth is two layers that swap places wherever you like. It gives you pockets, tubes and blankets wider than the loom, and one trick at the end." },
    { id: "shafts-sat", day: SAT, start: "10:00", end: "12:00", room: "weld", kind: "workshop", title: "Twelve shafts in two hours", by: ["saoirse"], left: 9, again: "shafts-fri", about: "Sixteen table looms, already warped. You thread nothing: you change the tie-up, weave a hand’s width, and change it again, until you can see the pattern coming before you throw the shuttle.", bring: "Suits you if you have woven plain cloth before." },
    { id: "yellow", day: SAT, start: "10:15", end: "11:00", room: "indigo", kind: "demo", title: "Weld, the yellow nobody grows", by: ["farid"], left: 47, about: "It is a weed, it stands two metres tall and it gives the clearest yellow there is. Farid dyes with a bunch cut from the railway embankment that morning." },
    { id: "book", day: SAT, start: "11:00", end: "11:45", room: "madder", kind: "talk", title: "The pattern book nobody signed", by: ["ilse"], streamed: true, about: "A book of 212 drafts turned up under this mill’s stairs. The hand changes four times. Ilse thinks at least two of the writers were not supposed to be able to read." },
    { id: "vat-sat", day: SAT, start: "11:15", end: "12:15", room: "indigo", kind: "demo", title: "An indigo vat from cold", by: ["nkechi"], left: 35, again: "vat-fri", about: "Nkechi starts a vat with henna, lime and patience, and shows what a healthy one looks, smells and sounds like. Cloth goes in green and turns blue in front of you.", bring: "Wear something you do not mind splashing." },
    { id: "lunch-sat", day: SAT, start: "12:15", end: "13:30", room: "madder", kind: "break", title: "Lunch in the boiler house" },
    { id: "village", day: SAT, start: "13:30", end: "14:15", room: "madder", kind: "talk", title: "Eleven looms and one buyer", by: ["rohan"], streamed: true, about: "How a village cooperative stopped depending on a single order, told with its real accounts on the screen." },
    { id: "mend-sat", day: SAT, start: "13:30", end: "15:00", room: "weld", kind: "workshop", title: "Mend a tear with its own warp", by: ["aiko"], left: 0, again: "mend-fri", about: "You take threads from a hidden hem and weave the hole shut with them, so the repair fades along with the garment.", bring: "Bring one torn thing in a plain or twill weave." },
    { id: "secondhand", day: SAT, start: "13:45", end: "14:30", room: "indigo", kind: "demo", title: "Buying a second-hand loom", by: ["petr"], left: 18, about: "Six things to check before you hire the van, on a real loom with four of them wrong." },
    { id: "roof", day: SAT, start: "14:30", end: "15:15", room: "madder", kind: "talk", title: "A roof made of cloth", by: ["lindiwe"], streamed: true, about: "Lindiwe’s market hall is held up by 900 square metres of woven basalt. She talks about wind, seams, and the pigeon problem." },
    { id: "ask", day: SAT, start: "14:45", end: "15:30", room: "indigo", kind: "demo", title: "Ask two dyers", by: ["nkechi", "farid"], left: 52, about: "No slides. Bring a faded, bled or blotched thing and two dyers will disagree about how to save it." },
    { id: "cards-sat", day: SAT, start: "15:15", end: "16:15", room: "weld", kind: "workshop", title: "Punch your own cards", by: ["mirela"], left: 5, again: "cards-fri", about: "Draw on squared paper, punch the cards by hand, hang them on the jacquard head and watch your drawing come up in thread.", bring: "Bring a drawing no bigger than 48 by 48 squares." },
    { id: "feel", day: SAT, start: "15:30", end: "16:15", room: "madder", kind: "talk", title: "What a sensor cannot feel", by: ["saoirse"], streamed: true, about: "A weaver puts her hand on the warp and knows it will break. Saoirse spent a year trying to measure what the hand knows, and reports on the parts she got wrong." },
    { id: "cut", day: SAT, start: "16:30", end: "17:15", room: "madder", kind: "together", title: "We cut the cloth", by: ["halina"], streamed: true, about: "All weekend anyone can throw the shuttle on the loom by the door. At half past four Halina cuts the cloth off, and everybody goes home with a piece." },
  ],
  speakersTitle: "Every speaker brings a piece of cloth",
  speakers: [
    { id: "halina", name: "Halina Wrona", from: "Łódź", does: "Ran the jacquard shed here from 1971 until the last day", cloth: { name: "Mill herringbone", draft: HERRINGBONE, warp: "kkpp", weft: "m" } },
    { id: "tomas", name: "Tomás Arruda", from: "Covilhã", does: "Teaches maths on weekdays and weaves at weekends", cloth: { name: "Shepherd’s twill", draft: TWILL, warp: "iiiipppp", weft: "iiiipppp" } },
    { id: "nkechi", name: "Nkechi Obiora", from: "Abeokuta", does: "Third-generation indigo dyer, keeps nine vats", cloth: { name: "Vat-dyed plain weave", draft: PLAIN, warp: "iiiiiip", weft: "iiip" } },
    { id: "saoirse", name: "Saoirse Kelleher", from: "Kilkenny", does: "Builds table looms and measures things", cloth: { name: "Bird’s eye", draft: BIRDSEYE, warp: "p", weft: "kkkkwwww" } },
    { id: "ilse", name: "Ilse Vanhoutte", from: "Kortrijk", does: "Conserves linen for a museum that lets her touch it", cloth: { name: "Damask blocks", draft: BLOCKS, warp: "p", weft: "k" } },
    { id: "farid", name: "Farid Yusupov", from: "Margilan", does: "Dyes silk with roots and weeds", cloth: { name: "Madder satin", draft: SATIN, warp: "mmmmmmmwwm", weft: "k" } },
    { id: "mirela", name: "Mirela Dudek", from: "Bielsko-Biała", does: "Engineer at a mill that still runs three shifts", cloth: { name: "Basket weave", draft: BASKET, warp: "kkkkmmmm", weft: "p" } },
    { id: "aiko", name: "Aiko Shimada", from: "Tokushima", does: "Repairs work clothes, mostly other people’s", cloth: { name: "Mended twill", draft: TWILL, warp: "iiiiiiiiiiiim", weft: "p" } },
    { id: "petr", name: "Petr Zelenka", from: "Ústí nad Orlicí", does: "Moves, mends and sells old looms", cloth: { name: "Dish-towel check", draft: PLAIN, warp: "ppppppmm", weft: "ppppppmm" } },
    { id: "itzel", name: "Itzel Cocom", from: "Valladolid, Yucatán", does: "Speaks for a cooperative of 64 weavers", cloth: { name: "Diamond, shared with permission", draft: DIAMOND, warp: "wwwwwww", weft: "mmmiii" } },
    { id: "rohan", name: "Rohan Deshmukh", from: "Maheshwar", does: "Keeps the books for eleven handlooms", cloth: { name: "Sari border", draft: SATIN, warp: "wwwwwkkm", weft: "m" } },
    { id: "lindiwe", name: "Lindiwe Maseko", from: "Durban", does: "Architect of things that flap", cloth: { name: "Leno-look check", draft: BASKET, warp: "ppki", weft: "ppki" } },
  ],
  routes: [
    { name: "I have never woven", sessions: ["quiet", "twill", "reading", "waste", "looms", "double", "secondhand", "cut"] },
    { name: "I dye", sessions: ["vat-fri", "red", "allowed", "bring", "yellow", "ask", "cut"] },
    { name: "I weave and want looms", sessions: ["shafts-fri", "alone", "cards-fri", "double", "feel", "cut"] },
  ],
  tickets: [
    { id: "both", name: "Both days", includes: "Every room on both days, the lanyard, your piece of the cloth", price: 240, days: [FRI, SAT] },
    { id: "loom", name: "Both days, with your own loom", includes: "Both days, and a table loom kept for you on the Weld Floor", price: 390, days: [FRI, SAT], left: 0, soldOut: "All 16 went on 3 March" },
    { id: "fri", name: "Friday", includes: "Every room on 21 May, the lanyard", price: 140, days: [FRI] },
    { id: "sat", name: "Saturday", includes: "Every room on 22 May, the lanyard, your piece of the cloth", price: 140, days: [SAT], left: 12 },
    { id: "stream", name: "Stream", includes: "Madder Hall live, and the recordings until December", price: 40, days: [], stream: true },
  ],
  lunch: { name: "Lunch in the boiler house", note: "Soup, pierogi or a vegan plate, per person and day", price: 14 },
  group: { from: 5, percent: 10 },
  hold: "48 hours",
  payment: "You pay from the email, by card or bank transfer.",
  tax: { name: "Polish VAT", percent: 23 },
  weaveBy: "30 April",
  refunds: "Full refund until 23 April. After that you can pass the ticket on to anyone, for free, until the morning itself.",
  email: "hello@openshed.example",
  venue: {
    name: "Spinning Mill No. 4",
    address: "ul. Tkacka 17, Łódź",
    stop: "Tram stop",
    rails: true,
    about: "Four floors of red brick by the Jasień. We use the ground floor: the three rooms open off one yard, so changing rooms takes two minutes, not ten.",
    access: "The whole floor is level and every door is at least 110 cm wide. There is a hearing loop in Madder Hall, a quiet room behind the porter’s lodge, and ear defenders wherever a loom runs.",
  },
  travel: [
    { by: "Tram", how: "Lines 9 and 13 to Tkacka, then two minutes on foot. A tram every eight minutes until 23:00." },
    { by: "Train", how: "Łódź Fabryczna is 20 minutes away by tram 9. Warsaw is 1 h 25 min by train, with one every hour." },
    { by: "Plane", how: "Warsaw Chopin has far more flights than Łódź. The train from the airport takes about two hours with one change." },
    { by: "Bicycle", how: "Forty stands in the yard and a pump at the porter’s lodge." },
  ],
  stay: [
    { name: "Hotel Szpula", note: "The old counting house, 38 rooms", walk: "4 min on foot", price: "from €72" },
    { name: "Dorm at the Textile School", note: "Single rooms, shared kitchen", walk: "11 min on foot", price: "€28" },
    { name: "Pensjonat Zofia", note: "Nine rooms and a serious breakfast", walk: "6 stops on tram 13", price: "from €54" },
  ],
};
