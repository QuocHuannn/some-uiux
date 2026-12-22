/** @registry part-of="template-learning-app" */
/*
 * The course as data. A song is a list of strokes, each a slide through a few pitches: the sonograms are drawn from them
 * and the browser sings them, so what you see is always what you hear. Replace COURSE with your own birds, or with
 * anything else that is learnt by ear.
 */
import type { BirdLook } from "./bird";

/** One note: when it starts and how long it lasts, in seconds, and the pitches it slides through, in kHz. */
export interface Stroke {
  t: number;
  d: number;
  f: number[];
  /** Loudness, 0 to 1. Default 1. */
  a?: number;
}

export interface Bird {
  id: string;
  name: string;
  /** In a sentence: "a robin". */
  a: string;
  /** In a sentence without an article. Default: the name in lower case. */
  plain?: string;
  latin: string;
  /** The colour of its lane and its strokes, on light and on dark. */
  ink: [string, string];
  look: BirdLook;
  /** The song in the phrases a listener would hear. With three or more it can be asked as an order. */
  phrases: Stroke[][];
  /** For songs made of a few clear notes: high (1) or low (0), in order. Can be asked as a tune. */
  tune?: (0 | 1)[];
  /** What to listen for, in one or two sentences. */
  listen: string;
  /** The part that gives it away, in seconds, and its name. */
  mark: { from: number; to: number; label: string };
  /** Minutes from sunrise when it starts to sing. */
  starts: number;
}

export interface Lesson {
  id: string;
  title: string;
  /** The two birds it introduces. */
  birds: [string, string];
  /** What sets them apart, shown when one is taken for the other. */
  tell: string;
}

export interface Course {
  title: string;
  /** Who teaches it, for the footer. */
  by: string;
  locale: string;
  /** The clock time of sunrise on the morning that is drawn, "HH:MM". */
  sunrise: string;
  birds: Bird[];
  lessons: Lesson[];
  /** Labels and sentences to say differently. Everything else comes from COURSE_WORDS. */
  words?: Partial<CourseWords>;
}

const n = (t: number, d: number, ...f: number[]): Stroke => ({ t, d, f });
/** `count` notes from `t`, one every `gap` seconds, gliding from pitch `f0` to `f1` over the run; each falls by `drop`. */
const run = (t: number, count: number, gap: number, d: number, f0: number, f1: number, drop = 0.5, a = 1): Stroke[] =>
  Array.from({ length: count }, (_, i) => {
    const f = f0 + ((f1 - f0) * i) / Math.max(1, count - 1);
    return { t: Math.round((t + i * gap) * 1000) / 1000, d, f: [f + drop, f], a };
  });

export const COURSE: Course = {
  title: "Dawn Chorus",
  by: "Twelve garden birds by ear, in six mornings. Taught by Ingrid Solbakken, who writes them down from her kitchen step.",
  locale: "en-GB",
  sunrise: "05:32",
  birds: [
    { id: "blackbird", name: "Blackbird", a: "a blackbird", latin: "Turdus merula", ink: ["#8a5a00", "#ffc247"], starts: -62,
      look: { shape: "thrush", back: "#24211f", belly: "#2d2926", breast: "#2d2926", wing: "#171513", bill: "#f0a321", ring: "#f0a321" },
      phrases: [[n(0, 0.24, 1.9, 2.4), n(0.28, 0.34, 2.8, 2.1)], [n(0.8, 0.38, 2.3, 3, 2.5), n(1.24, 0.24, 2, 1.7)], [n(1.68, 0.36, 2.2, 2.9, 2.3)], run(2.2, 5, 0.09, 0.055, 6, 5, 1.2, 0.35)],
      listen: "Low, slow and round, as if it had all day. Then the phrase falls apart into a few quiet squeaks.", mark: { from: 2.15, to: 2.7, label: "squeaks at the end" } },
    { id: "robin", name: "Robin", a: "a robin", latin: "Erithacus rubecula", ink: ["#c03d10", "#ff7d4d"], starts: -56,
      look: { shape: "round", back: "#7d6a4f", belly: "#eee7da", breast: "#e2571e", face: "#e2571e", wing: "#665539", bill: "#3a322a" },
      phrases: [[n(0, 0.5, 6.7, 7.2, 6.6), n(0.56, 0.12, 5.6, 4.2)], [n(1.05, 0.1, 4.9, 3.7), n(1.18, 0.1, 3.6, 2.9), n(1.32, 0.36, 3, 3.4, 2.7)], [n(2.05, 0.42, 7.5, 6.9), ...run(2.52, 3, 0.1, 0.06, 6.2, 5.4)], [n(3.15, 0.46, 4.2, 2.9, 3.3)]],
      listen: "Thin and silvery, with a gap after every phrase. It stops to think, and never says the same thing twice.", mark: { from: 1.7, to: 2.04, label: "a pause to think" } },
    { id: "song-thrush", name: "Song thrush", a: "a song thrush", latin: "Turdus philomelos", ink: ["#7a5a2e", "#dcb27a"], starts: -50,
      look: { shape: "thrush", back: "#8a6d49", belly: "#f3ead8", breast: "#ecd9b4", wing: "#735836", bill: "#5a4630", spots: "#5a4630" },
      phrases: [[n(0, 0.13, 3.1, 4), n(0.16, 0.13, 3, 2.3), n(0.4, 0.13, 3.1, 4), n(0.56, 0.13, 3, 2.3)], [n(0.95, 0.15, 2.6, 4.2, 2.6), n(1.18, 0.15, 2.6, 4.2, 2.6), n(1.41, 0.15, 2.6, 4.2, 2.6)], [n(1.85, 0.2, 5, 3.2), n(2.14, 0.2, 5, 3.2)], [...run(2.6, 2, 0.12, 0.08, 2.2, 2.2, 0.3), ...run(2.92, 2, 0.12, 0.08, 2.2, 2.2, 0.3), ...run(3.24, 2, 0.12, 0.08, 2.2, 2.2, 0.3)]],
      listen: "Says everything two or three times, in case you missed it, and then moves on to something else.", mark: { from: 0.93, to: 1.6, label: "the same thing, three times" } },
    { id: "wren", name: "Wren", a: "a wren", latin: "Troglodytes troglodytes", ink: ["#6d4a86", "#c9a2e6"], starts: -44,
      look: { shape: "wren", back: "#8a5a34", belly: "#d9bd97", breast: "#cda97c", wing: "#6b4325", bill: "#4a3524", brow: "#ecd9b9" },
      phrases: [run(0, 6, 0.13, 0.08, 4.6, 6.4, 1), run(0.86, 5, 0.12, 0.08, 6.6, 4.4, -0.8), run(1.55, 20, 0.05, 0.03, 5.3, 4.7, 0.7), [...run(2.7, 4, 0.13, 0.08, 4.4, 6.8, 0.8), ...run(3.28, 10, 0.055, 0.035, 6.4, 6, 0.5)]],
      listen: "A very small bird shouting. Fast from start to finish, with a rattle in the middle.", mark: { from: 1.52, to: 2.56, label: "the rattle" } },
    { id: "wood-pigeon", name: "Wood pigeon", a: "a wood pigeon", latin: "Columba palumbus", ink: ["#4f6380", "#a9c0e0"], starts: -38,
      look: { shape: "dove", back: "#8f9cab", belly: "#c5bcc4", breast: "#b18a98", wing: "#76838f", bill: "#e3a13b", patch: "#ffffff" },
      phrases: [[n(0, 0.3, 0.41, 0.43), n(0.38, 0.56, 0.5, 0.56, 0.52), n(1.06, 0.4, 0.43, 0.41)], [n(1.62, 0.24, 0.42, 0.44), n(1.94, 0.32, 0.43, 0.4)]],
      tune: [0, 1, 0, 0, 0], listen: "Five hoarse notes with the weight on the second one: take TWO cows, Taf-fy.", mark: { from: 0.36, to: 0.98, label: "the heavy second note" } },
    { id: "cuckoo", name: "Cuckoo", a: "a cuckoo", latin: "Cuculus canorus", ink: ["#2f6d73", "#7fd0d6"], starts: -33,
      look: { shape: "cuckoo", back: "#7f8b94", belly: "#f0efec", breast: "#8b97a0", wing: "#626d76", bill: "#d9a441", bars: "#5a636b" },
      phrases: [[n(0, 0.24, 0.75, 0.73), n(0.44, 0.36, 0.59, 0.57)], [n(1.5, 0.24, 0.75, 0.73), n(1.94, 0.36, 0.59, 0.57)]],
      tune: [1, 0, 1, 0], listen: "The one that says its own name. The second note is always lower.", mark: { from: 0.4, to: 0.84, label: "down, never up" } },
    { id: "dunnock", name: "Dunnock", a: "a dunnock", latin: "Prunella modularis", ink: ["#5d5a45", "#c6c1a0"], starts: -29,
      look: { shape: "round", back: "#7a5a3c", belly: "#b4b1ad", breast: "#8a8f96", face: "#8a8f96", wing: "#5d432a", bill: "#2e2823" },
      phrases: [run(0, 9, 0.115, 0.07, 5.2, 5.8, 1.1), run(1.05, 9, 0.115, 0.07, 5.8, 5, -1)],
      listen: "A squeaky trolley in a hurry. It goes up and down in the same narrow band and simply stops.", mark: { from: 0, to: 2.05, label: "all in one narrow band" } },
    { id: "great-tit", name: "Great tit", a: "a great tit", latin: "Parus major", ink: ["#6b7a00", "#d6e04a"], starts: -24,
      look: { shape: "round", back: "#7f8f45", belly: "#edd23f", breast: "#edd23f", face: "#ffffff", cap: "#1d1f22", tie: "#1d1f22", wing: "#5f7486", bill: "#1d1f22" },
      phrases: [[n(0, 0.12, 5.3, 5.1), n(0.18, 0.17, 3.7, 3.5)], [n(0.46, 0.12, 5.3, 5.1), n(0.64, 0.17, 3.7, 3.5)], [n(0.92, 0.12, 5.3, 5.1), n(1.1, 0.17, 3.7, 3.5)]],
      tune: [1, 0, 1, 0, 1, 0], listen: "Two notes, see-saw, see-saw, like a small pump that needs oil. The beat never slips.", mark: { from: 0, to: 0.82, label: "a strict see-saw" } },
    { id: "chiffchaff", name: "Chiffchaff", a: "a chiffchaff", latin: "Phylloscopus collybita", ink: ["#4d6b2a", "#a9d177"], starts: -19,
      look: { shape: "slim", back: "#7f8560", belly: "#ece8cf", breast: "#dcd9b4", wing: "#666b49", bill: "#3a3830", brow: "#e9e5c2" },
      phrases: [[n(0, 0.12, 6.4, 4.6), n(0.34, 0.12, 4.9, 3.4)], [n(0.68, 0.12, 6.4, 4.6), n(1.02, 0.12, 6.4, 4.6)], [n(1.36, 0.12, 4.9, 3.4), n(1.7, 0.12, 6.4, 4.6)]],
      tune: [1, 0, 1, 1, 0, 1], listen: "It says its name too, but keeps losing count: chiff, chaff, chiff, chiff, chaff.", mark: { from: 0.66, to: 1.16, label: "two the same in a row" } },
    { id: "collared-dove", name: "Collared dove", a: "a collared dove", latin: "Streptopelia decaocto", ink: ["#94506a", "#f0a6bf"], starts: -14,
      look: { shape: "dove", back: "#c3b09c", belly: "#ded3c6", breast: "#d8c0b8", wing: "#a8937d", bill: "#4a4038", collar: "#2c2622" },
      phrases: [[n(0, 0.3, 0.52, 0.53), n(0.38, 0.52, 0.6, 0.63, 0.6), n(1, 0.26, 0.5, 0.49)], [n(1.6, 0.3, 0.52, 0.53), n(1.98, 0.52, 0.6, 0.63, 0.6), n(2.6, 0.26, 0.5, 0.49)]],
      tune: [0, 1, 0, 0, 1, 0], listen: "Three notes, over and over, like a football crowd that only knows one word: u-NI-ted.", mark: { from: 0, to: 1.28, label: "three, then again" } },
    { id: "blue-tit", name: "Blue tit", a: "a blue tit", latin: "Cyanistes caeruleus", ink: ["#1f63b5", "#7db8ff"], starts: -9,
      look: { shape: "round", back: "#8aa05a", belly: "#f1dc5a", breast: "#f1dc5a", face: "#ffffff", cap: "#3b82d6", stripe: "#1f3658", wing: "#3b82d6", bill: "#2c2f33" },
      phrases: [[n(0, 0.14, 7.7, 7.4), n(0.22, 0.14, 7.7, 7.4)], [n(0.5, 0.13, 6.6, 6.3)], run(0.78, 14, 0.062, 0.036, 5.1, 4.8, 0.4)],
      listen: "Two pins dropped from high up, then a shiver on one level.", mark: { from: 0.76, to: 1.66, label: "a level shiver" } },
    { id: "chaffinch", name: "Chaffinch", a: "a chaffinch", latin: "Fringilla coelebs", ink: ["#a8405c", "#ff96ae"], starts: -4,
      look: { shape: "slim", back: "#8b5a44", belly: "#e6b7a5", breast: "#d68a78", face: "#d68a78", cap: "#7d93a8", wing: "#3b3a3d", bill: "#7f8a94", patch: "#ffffff" },
      phrases: [run(0, 4, 0.17, 0.09, 5.6, 4.9, 0.9), run(0.68, 6, 0.11, 0.07, 4.8, 4, 0.8), run(1.36, 6, 0.09, 0.055, 3.6, 2.8, 0.6), [n(1.94, 0.12, 2.5, 4.8), n(2.09, 0.14, 5.4, 3), n(2.26, 0.12, 3.4, 2.3)]],
      listen: "A bowler running up: slow steps, quicker steps, all downhill, and a flourish as the ball leaves the hand.", mark: { from: 1.92, to: 2.4, label: "the flourish" } },
  ],
  lessons: [
    { id: "l1", title: "Great tit or chiffchaff?", birds: ["great-tit", "chiffchaff"], tell: "Both work with two notes. The great tit alternates them strictly, high, low, high, low. The chiffchaff loses count and says one of them twice." },
    { id: "l2", title: "Wood pigeon or collared dove?", birds: ["wood-pigeon", "collared-dove"], tell: "Count. The wood pigeon has five notes and leans on the second. The collared dove has three, and starts again." },
    { id: "l3", title: "Blackbird or song thrush?", birds: ["blackbird", "song-thrush"], tell: "The song thrush repeats each phrase two or three times. The blackbird never does; it lets the phrase go and ends in squeaks." },
    { id: "l4", title: "Robin or wren?", birds: ["robin", "wren"], tell: "Listen for air. The robin leaves a gap after every phrase. The wren leaves none, and packs a rattle into the middle." },
    { id: "l5", title: "Blue tit or chaffinch?", birds: ["blue-tit", "chaffinch"], tell: "The blue tit starts at the top and shivers on one level. The chaffinch runs downhill, faster and faster, and ends with a flourish." },
    { id: "l6", title: "Cuckoo or dunnock?", birds: ["cuckoo", "dunnock"], tell: "Two slow notes with a drop between them is a cuckoo. A quick squeaky warble that stays on one level is a dunnock." },
  ],
  words: {
    allLessons: () => "All six lessons",
    courseDone: () => "All twelve. Open the window tomorrow.",
  },
};

/** The app's own words. Pass `course.words` to change some, or all of them for another language. */
export const COURSE_WORDS = {
  birdsOf: (known: number, all: number) => `${known} of ${all} birds`,
  soundOn: "Sound on",
  soundOff: "Sound off",
  today: "This morning",
  todayLesson: (i: number) => `This morning, lesson ${i}`,
  start: "Start the lesson",
  resume: "Carry on",
  stoppedAt: (step: number, all: number) => `You stopped at step ${step} of ${all}.`,
  fresh: (steps: number) => `${steps} steps, about four minutes.`,
  ahead: "Start tomorrow’s now",
  doneToday: "Done for this morning.",
  next: (title: string) => `Tomorrow: ${title}`,
  score: "Your morning",
  scoreLine: (known: number, all: number) => (known === 0 ? "Silent so far. The first two birds join after lesson one." : known === all ? "Every bird is in, from the first to the last." : `${known} birds sing in it now. The grey ones are still to come.`),
  simplified: "The songs are simplified drawings, not recordings. A real bird sings with more in it, and never quite the same.",
  playMorning: "Play your morning",
  stop: "Stop",
  sunrise: "Sunrise",
  locked: (lesson: number) => `Lesson ${lesson}`,
  joinsToday: "Joins today",
  review: "Heard wrong",
  reviewLine: (count: number) => (count === 1 ? "One to hear again." : `${count} to hear again.`),
  reviewEmpty: "Nothing here. What you get wrong in a lesson waits in this list until you get it right from here.",
  reviewStart: (count: number) => (count === 1 ? "Review it" : `Review all ${count}`),
  tookFor: (a: string) => `You took it for ${a}`,
  missedWho: "You did not name it",
  missedPicture: "You chose another picture",
  missedOrder: "You mixed up its phrases",
  missedTune: "You missed its tune",
  missedSpot: "You missed where it sings",
  mornings: "Mornings in a row",
  dayDone: "practised",
  dayOpen: "not practised yet",
  dayMissed: "slept in",
  allLessons: (count: number) => `All ${count} lessons`,
  again: "Practise again",
  ready: "Now",
  later: "Later",
  close: "Back to your morning",
  leaveNote: "Your place is kept.",
  step: (i: number, all: number) => `Step ${i} of ${all}`,
  meet: "Meet",
  gotIt: "Got it",
  play: "Play",
  playYours: "Play yours",
  slower: "Slower",
  askWho: "Who is singing?",
  askPicture: "Which picture is this song?",
  askPictureSilent: (name: string) => `Which picture is the ${name}’s song?`,
  askOrder: (name: string) => `Put the ${name}’s song back together.`,
  orderHint: "Play the whole song, then drag the pieces into order. On a keyboard: Space to pick up, arrows to move, Space to drop.",
  askTune: (name: string) => `Set each note of the ${name} high or low.`,
  tuneHint: "Press a note to move it.",
  askSpot: (name: string) => `Four birds, one after another. Where does the ${name} sing?`,
  spotHint: "Choose every place you hear it.",
  spotHintSilent: "Choose every place where its song is drawn.",
  whole: "Play the whole song",
  piece: (i: number) => `Piece ${i}`,
  note: (i: number, high: boolean) => `Note ${i}, ${high ? "high" : "low"}`,
  place: (i: number) => `Place ${i}`,
  picture: (i: number) => `Picture ${i}`,
  check: "Check",
  carryOn: "Continue",
  right: "Yes.",
  wrong: (a: string) => `Not quite. That was ${a}.`,
  wrongOrder: "Not in that order.",
  wrongTune: "Not that tune.",
  wrongSpot: "Not all of them.",
  yours: "Yours",
  itWas: "It was",
  comesBack: "It comes back at the end of the lesson.",
  staysOnList: "It stays on your list for another day.",
  againTitle: "Once more, the ones you missed",
  finishedTitle: (names: string) => `${names} join your morning.`,
  finishedLine: (right: number, all: number) => `${right} of ${all} right the first time.`,
  finishedStreak: (days: number, first: boolean) => (days > 1 ? `That is ${days} mornings in a row.` : first ? "That is your first morning." : "That starts a new run of mornings."),
  practised: "Good. Nothing new, but it stays fresher this way.",
  reviewDone: (left: number) => (left === 0 ? "Your list is empty." : left === 1 ? "One is still on your list." : `${left} are still on your list.`),
  home: "Back to your morning",
  courseDone: (birds: number) => `All ${birds} birds. Open the window tomorrow.`,
  courseDoneLine: (days: string) => `You finished on ${days}. Set an alarm for an hour before sunrise once this spring, make tea, and count them in.`,
  startOver: "Start the course over",
  startOverAsk: "Start over?",
  startOverText: "Your birds go quiet and the list is emptied. Your mornings in a row stay.",
  startOverKeep: "Keep my progress",
  startOverDone: "Started over",
  oftenTaken: (name: string) => `Often taken for the ${name}.`,
  twin: "Often taken for",
  record: "Your last answers",
  noRecord: "Not asked yet.",
  recordRight: "right",
  recordWrong: "wrong",
  silentNote: "Sound is off, so every song is drawn. You can do the whole lesson this way.",
  noAudio: "This browser cannot play the songs, so they are drawn instead.",
};
export type CourseWords = typeof COURSE_WORDS;
