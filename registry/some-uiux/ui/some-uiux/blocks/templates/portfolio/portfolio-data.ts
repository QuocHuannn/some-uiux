/** @registry part-of="template-portfolio" */
/* Everything the portfolio page says: one maker, their pieces with true sizes, and when they can take work. Replace MAKER with yours. */
import type { ComponentType } from "react";
import { FoxPoster, GreengrocerWindow, HeronWall, KingfisherStamp, LowTideSleeve, MothMatches, SaltRoadCover, type ArtProps } from "./portfolio-art";

export interface Work {
  /** Used in the address: #the-salt-road. Not "work", "about" or "contact", which are the page's own. */
  id: string;
  title: string;
  /** What the thing is, lower case: "postage stamp". */
  kind: string;
  client: string;
  year: number;
  /** True size in centimetres. The index draws every piece at this size against the others. */
  width: number;
  height: number;
  art: ComponentType<ArtProps>;
  /** Width and height of the art's viewBox, for the details and the actual size view. */
  units: [width: number, height: number];
  story: string[];
  /** How it was printed, painted or made. */
  made: string;
  inks?: { name: string; color: string }[];
  /** Crops worth a closer look, as viewBox windows. */
  details: { view: string; caption: string }[];
}

export interface Month {
  label: string;
  /** Working days still free; 0 is full. */
  free: number;
  of: number;
}

export interface Maker {
  name: string;
  trade: string;
  headline: string;
  lead: string;
  works: Work[];
  aboutTitle: string;
  about: string[];
  facts: [term: string, detail: string][];
  /** False turns the form into a waiting list. */
  open: boolean;
  availability: { title: string; text: string; months: Month[] };
  contact: { title: string; text: string; email: string; submit: string; sent: string };
  smallPrint: string;
  /** The page's own labels and sentences, where yours differ from PORTFOLIO_WORDS. */
  words?: Partial<PortfolioWords>;
}

/** What the contact form sends. */
export interface Enquiry {
  name: string;
  email: string;
  /** Id of the piece the job is about the size of, or "other". */
  size: string;
  /** Month label, or "" when it can wait. */
  start: string;
  message: string;
}

/** Every label, sentence and message the page adds around your data. Set the ones you want to change in `maker.words`. */
export interface PortfolioWords {
  nav: string;
  navPieces: string;
  navNext: string;
  navWork: string;
  navAbout: string;
  navContact: string;
  navList: string;
  matLabel: string;
  caption: (kind: string, client: string, year: number) => string;
  lookCloser: string;
  tall: string;
  smaller: string;
  larger: string;
  listTitle: string;
  allPieces: string;
  position: (n: number, of: number) => string;
  smallest: string;
  largest: string;
  lookLabel: string;
  whole: string;
  pencil: string;
  finished: string;
  divider: string;
  actual: string;
  actualLabel: (title: string, pans: boolean) => string;
  trueSize: string;
  sizes: (width: string, height: string) => string;
  made: string;
  inks: string;
  askSize: string;
  joinSize: string;
  nothingSmaller: string;
  nothingLarger: string;
  monthFull: string;
  monthFree: (days: number) => string;
  formLabel: string;
  name: string;
  email: string;
  size: string;
  choosePiece: string;
  otherSize: string;
  start: string;
  canWait: string;
  message: string;
  messageHint: string;
  needName: string;
  needEmail: string;
  badEmail: string;
  needSize: string;
  needMessage: string;
  shortMessage: string;
  failed: string;
  failedText: string;
  tryAgain: string;
  copyEmail: string;
  sentTitle: (firstName: string) => string;
  listedTitle: (firstName: string) => string;
  answerTo: string;
  sizeLike: (title: string, size: string) => string;
  sizeOther: string;
  youWrote: string;
  another: string;
}

export const PORTFOLIO_WORDS: PortfolioWords = {
  nav: "Main",
  navPieces: "Pieces",
  navNext: "Next piece",
  navWork: "Work",
  navAbout: "About and prices",
  navContact: "Commission",
  navList: "Waiting list",
  matLabel: "Every piece at its true size",
  caption: (kind, client, year) => `${kind.charAt(0).toUpperCase()}${kind.slice(1)} for ${client}, ${year}`,
  lookCloser: "Look closer",
  tall: "Tall",
  smaller: "Smaller",
  larger: "Larger",
  listTitle: "The same pieces, as a list",
  allPieces: "All pieces",
  position: (n, of) => `${n} of ${of}`,
  smallest: "Smallest",
  largest: "Largest",
  lookLabel: "How to look at it",
  whole: "Whole",
  pencil: "Pencil",
  finished: "Finished",
  divider: "Divider between pencil and print",
  actual: "Actual size",
  actualLabel: (title, pans) => `${title} at actual size${pans ? ". Use the arrow keys to look around" : ""}`,
  trueSize: "True size",
  sizes: (width, height) => `${width} wide, ${height} tall`,
  made: "Made",
  inks: "Inks",
  askSize: "Ask for something this size",
  joinSize: "Join the list for this size",
  nothingSmaller: "Nothing smaller yet.",
  nothingLarger: "Nothing larger yet.",
  monthFull: "Full",
  monthFree: (days) => `${days} ${days === 1 ? "day" : "days"} free`,
  formLabel: "Commission request",
  name: "Your name",
  email: "Email",
  size: "About the size of",
  choosePiece: "Choose a piece",
  otherSize: "None of these, I will explain",
  start: "Start in",
  canWait: "It can wait",
  message: "What is it for?",
  messageHint: "Who will see it, from how far away, and for how long.",
  needName: "What should I call you?",
  needEmail: "I need somewhere to answer.",
  badEmail: "That address is missing something.",
  needSize: "Pick the nearest one. A guess is fine.",
  needMessage: "One line is enough to start.",
  shortMessage: "A little more. What is it for, and who will see it?",
  failed: "It did not go through.",
  failedText: "Your words are still here. Try again, or send them to",
  tryAgain: "Try again",
  copyEmail: "Copy email address",
  sentTitle: (firstName) => `Sent. Thank you, ${firstName}.`,
  listedTitle: (firstName) => `You are on the list. Thank you, ${firstName}.`,
  answerTo: "Answer goes to",
  sizeLike: (title, size) => `About like ${title}, ${size}`,
  sizeOther: "Something else",
  youWrote: "You wrote",
  another: "Write another",
};

const NIGHT = { name: "Night blue", color: "#16224a" };
const BLUE = { name: "Blue", color: "#2b57c4" };
const TOMATO = { name: "Tomato", color: "#e0402a" };
const YELLOW = { name: "Yellow", color: "#f7bd14" };
const MINT = { name: "Mint", color: "#93d3bb" };
const LEAF = { name: "Leaf", color: "#1f7a5a" };
const PINK = { name: "Pink", color: "#f4a9b8" };

export const MAKER: Maker = {
  name: "Nella Varga-Obi",
  trade: "Illustrator, Rotterdam",
  headline: "I draw things between three centimetres and twelve metres tall.",
  lead: "Same scissors, same seven inks. Pull the tape to go from the stamp to the wall: every piece is at its true size against the others.",
  works: [
    {
      id: "kingfisher",
      title: "Kingfisher",
      kind: "postage stamp",
      client: "Delta Post",
      year: 2025,
      width: 2.6,
      height: 3.5,
      art: KingfisherStamp,
      units: [260, 350],
      story: [
        "The brief was a river bird that a sorting machine would not mistake for a smudge. At this size you get about nine shapes before it turns to soup, so I counted them.",
        "The beak is two millimetres longer than a real one would be. Nobody has written in yet.",
      ],
      made: "Gravure, five inks, sheets of twenty",
      inks: [NIGHT, BLUE, TOMATO, YELLOW, LEAF],
      details: [
        { view: "20 60 130 130", caption: "The eye is a dot inside a dot, 0.8 mm across." },
        { view: "110 170 130 130", caption: "Branch, tail and river meet without touching." },
        { view: "130 240 130 110", caption: "The price had to be read at arm’s length." },
      ],
    },
    {
      id: "night-shift",
      title: "Night Shift",
      kind: "matchbox label",
      client: "Night Shift Coffee",
      year: 2024,
      width: 3.6,
      height: 5.4,
      art: MothMatches,
      units: [360, 540],
      story: [
        "A coffee bar that opens at ten in the evening wanted something people would steal. They ordered four thousand and ran out in six weeks.",
        "The moth is symmetrical because I cut it from folded paper, once, and kept it.",
      ],
      made: "Offset on uncoated card, four inks",
      inks: [NIGHT, BLUE, TOMATO, YELLOW],
      details: [
        { view: "20 30 200 200", caption: "The first cut, kept with its wobble." },
        { view: "90 150 180 180", caption: "The flame borrows the moth’s body for a wick." },
        { view: "0 270 360 270", caption: "Lettering drawn to match the match." },
      ],
    },
    {
      id: "the-salt-road",
      title: "The Salt Road",
      kind: "book cover",
      client: "Fallow Press",
      year: 2025,
      width: 13,
      height: 20,
      art: SaltRoadCover,
      units: [650, 1000],
      story: [
        "A novel about five people who walk for eleven days and hardly speak. I read it twice and drew the walking.",
        "The road takes up a third of the cover on purpose. The editor asked for the figures to be larger, then sent a second note that said to leave them.",
      ],
      made: "Offset, six inks and a matt laminate",
      inks: [NIGHT, BLUE, TOMATO, YELLOW, MINT, PINK],
      details: [
        { view: "170 780 330 220", caption: "Every other walker has a hat. It is in chapter two." },
        { view: "180 240 420 280", caption: "Snow cut with the same three angles." },
        { view: "0 540 520 340", caption: "The road narrows a little too fast, so it feels long." },
      ],
    },
    {
      id: "low-tide-radio",
      title: "Low Tide Radio",
      kind: "record sleeve",
      client: "The Slack Water Band",
      year: 2023,
      width: 31.5,
      height: 31.5,
      art: LowTideSleeve,
      units: [1000, 1000],
      story: [
        "The band records on a retired lightship. Above the waterline is the signal, below it is what the water does to the signal.",
        "Six rings, five waves. The sixth is the hull.",
      ],
      made: "Offset on reverse board, five inks",
      inks: [NIGHT, BLUE, TOMATO, YELLOW, MINT],
      details: [
        { view: "360 380 280 300", caption: "The ship is the only thing with corners." },
        { view: "180 640 640 260", caption: "Each wave is one wavelength shorter." },
        { view: "30 30 420 300", caption: "The outer ring starts where the title ends." },
      ],
    },
    {
      id: "the-fox-returns-the-key",
      title: "The Fox Returns the Key",
      kind: "theatre poster",
      client: "Pump House Theatre",
      year: 2024,
      width: 59.4,
      height: 84.1,
      art: FoxPoster,
      units: [1188, 1682],
      story: [
        "You see this one from across a wet street, for about two seconds, between other posters. So: one face, one object, one question.",
        "The eyes are shut in every version. With them open he looked guilty, and in the play he is not.",
      ],
      made: "Screen print, five inks, run of 300",
      inks: [NIGHT, BLUE, TOMATO, YELLOW],
      details: [
        { view: "420 1120 350 460", caption: "He carries it by the ring, the way you carry someone else’s key." },
        { view: "200 440 480 480", caption: "An ear is two triangles and nothing else." },
        { view: "340 760 520 300", caption: "Shut, not asleep." },
      ],
    },
    {
      id: "slow-fruit",
      title: "Slow Fruit",
      kind: "painted shop window",
      client: "Osei & Daughter, greengrocers",
      year: 2025,
      width: 240,
      height: 210,
      art: GreengrocerWindow,
      units: [2400, 2100],
      story: [
        "Painted on the inside of the glass over two nights, back to front: highlights first, background last. The shop stayed open during the day, so half of Thursday’s customers met a pear with no outline.",
        "The snail was not in the sketch. It covers a chip in the pane.",
      ],
      made: "Signwriter’s enamel on glass, by hand",
      inks: [NIGHT, TOMATO, YELLOW, MINT, LEAF, PINK],
      details: [
        { view: "1010 200 760 470", caption: "The chip is under the second ring of the shell." },
        { view: "880 980 680 680", caption: "Nine segments. Lemons have eight to ten; I asked." },
        { view: "1560 600 680 1100", caption: "Leaves painted last, wet into wet." },
      ],
    },
    {
      id: "heron-on-pier-street",
      title: "Heron on Pier Street",
      kind: "gable wall",
      client: "Pier Street residents",
      year: 2023,
      width: 900,
      height: 1200,
      art: HeronWall,
      units: [1800, 2400],
      story: [
        "Forty-one households voted between a heron, a tram and nothing. We scaled it up with a grid of string and a neighbour with a radio, standing on the far bank to say left a bit.",
        "The windows belong to three kitchens. The bird was drawn around them, so that nobody has to look out through an eye.",
      ],
      made: "Silicate paint on render, nine days on a lift",
      inks: [NIGHT, BLUE, TOMATO, YELLOW, MINT, LEAF, PINK],
      details: [
        { view: "80 520 800 560", caption: "The beak is 1.7 metres long, about one neighbour." },
        { view: "600 1980 760 420", caption: "The water stops at the damp course." },
        { view: "1240 760 460 460", caption: "Mrs Adeyo’s kitchen, second floor." },
      ],
    },
  ],
  aboutTitle: "Scissors first",
  about: [
    "I cut everything out of paper first, with the same pair of scissors since 2009. If a shape will not hold together as paper it will not hold together as a poster either.",
    "I work alone, answer my own post, and take on about twelve jobs a year. I like briefs that fit on one page and clients who can say what the thing is for.",
  ],
  facts: [
    ["Small things", "Stamps, labels, spot drawings. From €600, about two weeks"],
    ["Covers and posters", "From €1,900, three to four weeks with two rounds"],
    ["Windows and walls", "From €140 a square metre, paint and lift not included"],
  ],
  open: true,
  availability: {
    title: "When I am free",
    text: "One square is one working day. Walls need dry weather, so those start in April.",
    months: [
      { label: "January", free: 0, of: 20 },
      { label: "February", free: 5, of: 20 },
      { label: "March", free: 14, of: 23 },
      { label: "April", free: 11, of: 20 },
    ],
  },
  contact: {
    title: "Tell me how big it is",
    text: "And what it is for. I read everything on Mondays and Thursdays and always answer, also when the answer is no.",
    email: "post@nellavargaobi.example",
    submit: "Send it to Nella",
    sent: "I will write back on Monday or Thursday, whichever comes first.",
  },
  smallPrint: "Drawn, cut and answered in Rotterdam.",
  words: {
    nothingSmaller: "Nothing smaller yet. I am told grains of rice are possible.",
    nothingLarger: "Nothing larger yet. Know a wall?",
  },
};
