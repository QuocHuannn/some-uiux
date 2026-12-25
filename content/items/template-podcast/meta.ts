import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-podcast",
  title: "Podcast",
  description:
    "The site of a short independent podcast about strange noises in houses, where every episode is its noise, spelled across the page. The letters are the sound: press them and the browser plays them, one lighting after the other. Type the noise in your own house and you hear it, and get the episode that is most like it; type a word and you get every second somebody said it, with the lines that give an answer away kept covered. Each episode opens into a player with chapters and a transcript, remembers where you stopped, and has a link to any moment. The rest is what a small show needs: one address for people's own podcast apps, a form for sending in a noise, and a way to chip in.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A podcast run by one or two people", "A radio series or an audio column with a page per season", "A sound library people search by ear", "A show whose episodes answer one question each"],
  examples: [
    { title: "Podcast", controls: [], registry: ["template-podcast"] },
    { title: "One person and celery", controls: [], registry: ["template-podcast"] },
    { title: "Back after a week", controls: [], registry: ["template-podcast"] },
  ],
  registry: ["template-podcast"],
  props: [
    {
      rows: [
        { name: "show", type: "Show", default: "a made-up one about noises in houses", description: "Name, hosts, `episodes` newest first, the `examples` offered under the field, the feed's address, and what the money is for. An episode has a `noise` to spell, a title that gives nothing away, an `answer`, chapters, `lines` with their second, and `reveal`, the second from which lines count as giving it away." },
        { name: "load", type: "() => Promise<Show>", description: "Gets the show instead. The page shows itself loading, and a retry when it rejects." },
        { name: "getSound", type: "(episode, show) => string | Promise<string>", default: "episode.src, or notes made in the browser", description: "The address of the sound, asked for on the first Play. If it rejects, the player says so, keeps the place, and Play tries again." },
        { name: "onSend", type: "(noise) => Promise<void>", default: "keeps it on the page", description: "Somebody's noise, where and when it happens, and an address. Reject with an Error to keep the form and show the message." },
        { name: "onRemind", type: "(email) => Promise<void>", default: "keeps it on the page", description: "An address that wants a mail for each new episode." },
        { name: "onSupport", type: "(gift, card) => Promise<void>", default: "a demo card check", description: "Takes the money: the amount in minor units, once or monthly, and the noise to play instead of a name." },
        { name: "defaultPlaces", type: "Record<string, number>", description: "Seconds at which episodes were left, from your server." },
        { name: "storageKey", type: "string | null", default: "from the show's name", description: "Where the places are kept in the browser. null keeps them until the page is closed." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "podcast-data.ts, noise.ts, voices.ts", description: "THERE_IT_GOES, the made-up show, written as scripts that `timed` turns into episodes. noise.ts spells, plays and compares noises; voices.ts plays the demo's transcript as one soft note for every word, and you don't need it once your episodes have a `src`." },
      ],
    },
  ],
  handles: [
    "Lets somebody decide in five seconds: hear the noise, read two sentences, and see that it is about a minute long.",
    "Finds the right first episode from a noise you spell. Alike means made of the same kinds of sound, with the same letters and the same pauses.",
    "Finds the second something was said, in every transcript at once, and plays from that line.",
    "Never gives the answer away by accident. Titles, chapters and search results keep it covered until it is asked for.",
    "Says when a noise or a word isn't there, and takes the noise you typed into the form for sending it in.",
    "Keeps playing while you search or read on, with a bar to pause it or go back. A noise and an episode never play over each other.",
    "Remembers where each episode was left, and which ones were heard to the end.",
    "Gives every episode and every second an address: \"Copy a link to 1:02\" opens the page there.",
    "Works with every podcast app that takes a feed's address, as text to copy, as a code to scan and as a link for phones that open it.",
    "Refuses an amount the card company would eat, says what a card error means for the money, and keeps what was typed.",
  ],
  states: [
    { state: "Noise playing", moves: "Each letter stretches when it sounds; those still to come are faint", timing: "75ms, with the sound" },
    { state: "Typing", moves: "The letters shrink to fit the page", timing: "at once" },
    { state: "Episode opened", moves: "The player rises into the band", timing: "240ms" },
    { state: "Answer covered", moves: "Dust drifts over the words; it scatters when they are shown", timing: "until pressed" },
    { state: "Playing out of sight", moves: "A bar at the bottom", timing: "240ms" },
    { state: "Sound failed", moves: "The player says so and keeps the place", timing: "until Play" },
    { state: "Reduced motion", moves: "Letters fade without stretching, scrolling jumps", timing: "0ms" },
  ],
  worksWith: [
    { slug: "episode-player", title: "Episode Player", note: "Installed with it. Waveform, chapters, transcript and bookmarks." },
    { slug: "spoiler-dust", title: "Spoiler Dust", note: "Installed with it. Covers the answers." },
    { slug: "qr-code", title: "QR Code", note: "Installed with it. The feed's address, from a computer to a phone." },
    { slug: "voice-recorder", title: "Voice Recorder", note: "To let people send the noise itself." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A spelled noise is read out as what it sounds like (\"A low hum that swells and sinks\"), not letter by letter, and its button says whether it will play or stop. The transcript has everything that is said.",
        "Results are announced as they change. Focus goes to the episode a moment belongs to, back to the button when a player is closed, and to the first field that needs something.",
      ],
    },
    {
      title: "Your own episodes",
      paragraphs: [
        "Give each episode a `src`, its real `seconds`, `chapters` and `lines`, and leave `soundNote` out. `peaks` can come from your server, or be left out: then the waveform is drawn from the transcript.",
        "Another subject works as long as an episode has a sound to spell: birds, engines, instruments, film tricks as in the second example. Headings use Gill Sans Ultra Bold where it is installed; set `--su-display` for a font of your own.",
      ],
    },
  ],
  whenToUse: ["Episodes are short and each is about one sound.", "People arrive with a question of their own and no idea where to begin."],
  whenNotToUse: ["Long interviews with a guest each: use [Episode Player](/docs/episode-player) on a page of your own.", "Music: start from [Band](/docs/template-band)."],
};

export default meta;
