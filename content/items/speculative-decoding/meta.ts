import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "speculative-decoding",
  title: "Speculative Decoding",
  description:
    "Explains the trick that lets a large model reply faster by borrowing a small one. In each round the small model quickly writes a handful of guesses, shown as pale chips; underneath, the large model checks the whole handful in a single sweep. Correct guesses earn a tick and glide down into the sentence. At the first wrong guess the chip is crossed out, the large model's own word takes its place, and anything after it is thrown away. Round by round the sentence fills in, each word underlined in the colour of whichever model produced it, while three figures keep score: how many times faster, what share of guesses survived and how many words each big-model pass produced. Flip the comparison switch to watch the large model working alone, one word per pass, fall behind on the same clock; drag the guess length to see longer guesses stop paying off.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: ["Docs about inference speed", "Model and latency pages", "Teaching how guess length affects speed", "Replaying a run captured on your server"],
  examples: [
    { title: "Speculative Decoding", controls: [], registry: ["speculative-decoding"] },
    { title: "Recorded run", controls: [], registry: ["speculative-decoding"] },
    { title: "States", controls: ["State", "Draft 8, compare on Loading Error, then retry"], registry: ["speculative-decoding", "segmented-control"] },
  ],
  registry: ["speculative-decoding"],
  props: [
    {
      rows: [
        { name: "tokens", type: "{ text, ease?, miss? }[]", default: "a 22-token train update", description: "The sentence the large model will produce, already split into pieces that keep their leading space. ease (0–1, 0.78 if left out) is the chance the small model gets a piece right; miss is the wrong guess it makes otherwise." },
        { name: "rounds", type: "{ draft, accepted, target }[]", description: "Plays back a real run instead of simulating one. Each round lists the drafted tokens, the count kept counting from the first, and the token the target wrote. The slider is hidden." },
        { name: "draftLength / defaultDraftLength / onDraftLengthChange", type: "number", default: "4", description: "Guesses per round, from 2 to 8. A new value builds a fresh run and plays it, and the announcement gives the new acceptance and speedup." },
        { name: "compare / defaultCompare / onCompareChange", type: "boolean", default: "false", description: "Adds the large-model-only line, which advances one word per pass on the shared clock." },
        { name: "autoplay", type: "boolean", default: "true", description: "Plays a single run when half the card first appears, unless the reader started it already. Under reduced motion it never starts by itself." },
        { name: "seed", type: "number", default: "280", description: "Drives the simulated guesses; identical tokens, length and seed reproduce the same run." },
        { name: "draftCost", type: "number", default: "0.1", description: "How expensive one guess is compared with one large-model pass. It sets how long the guessing phase lasts and is included in the speed figure." },
        { name: "passDuration", type: "number", default: "640", description: "Length, in milliseconds, of one large-model sweep on screen." },
        { name: "title / draftLabel / draftDetail / targetLabel / targetDetail", type: "string", default: '"Speculative decoding" / "Draft model" / "Small, fast" / "Target model" / "Large"', description: "Heading (also the group's name) and the legend entries. Prefer neutral model names; use real ones only for a run they actually produced." },
        { name: "status / error / onRetry", type: '"ready" | "loading" | "error"', default: '"ready"', description: "\"loading\" fades the lanes and pulses the line under the heading; \"error\" replaces the lanes with an alert holding the message and, when onRetry is given, a Retry button. Both states switch the controls off. Focus stays in the card when Retry makes the alert go away." },
        { name: "onComplete", type: "(stats) => void", description: "Runs when the speculative line completes, with the run's stats: speedup, acceptance, tokensPerPass and the raw counts (passes, drafted, accepted, tokens)." },
        { name: "className / style", type: "string / CSSProperties", description: "On the outer card. --su-sd-draft and --su-sd-target set the two model colours." },
      ],
    },
  ],
  handles: [
    "Includes the cost of guessing in the speed figure, tokens ÷ (rounds + draftCost × guesses), which is why speed rises and then falls as the guess length grows",
    "Always leaves the final word of the sentence to the large model",
    "Reserves room for the entire sentence before anything lands, so lines keep their shape as words arrive",
    "Updates the sweep through a CSS custom property every frame and re-renders React only when a chip, a verdict or a landed word changes; the clock stops when paused, offscreen or finished",
    "Keeps a slot for each guess position so the lanes do not change size within a run",
  ],
  states: [
    { state: "Guessing", moves: "Pale chips appear in turn, sliding a few pixels in from the left", timing: "draftCost × passDuration each" },
    { state: "Checking", moves: "A band sweeps the lower lane; ticks, or a cross with the replacement word, appear as it passes each slot", timing: "passDuration (640ms)" },
    { state: "Landing", moves: "Kept guesses and the replacement word glide into the sentence one after another", timing: "glide spring, 20ms apart" },
    { state: "Score", moves: "The three figures tick to their new values", timing: "420ms" },
    { state: "Loading / error", moves: "Lanes fade and the status line pulses, or an alert with Retry takes the lanes' place", timing: "CSS pulse" },
    { state: "Reduced motion", moves: "Shows the finished run; Play applies each round without movement", timing: "0ms" },
  ],
  worksWith: [
    { slug: "token-stream", title: "Token Stream", note: "Streams the reply to the reader; this card explains why it arrives quickly." },
    { slug: "mixture-of-experts", title: "Mixture of Experts", note: "Looks inside a single pass of the large model." },
    { slug: "token-alternatives", title: "Token Alternatives", note: "Shows the probabilities behind the words the large model picks." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a group named by its title. The lanes are decorative; after every judged round a text summary lists the guesses, how many were kept and the replacement or bonus word. Each sentence line exposes the words written so far as text, so a screen reader hears words rather than fragments.",
        "The three figures are a description list with values written out for screen readers (\"2.4 times\", \"65 percent\") while the ticking digits stay hidden. A verdict is shown by a tick, a strike with a cross, or a dashed empty chip, never by colour alone. Play, pause, the comparison, a new guess length and the final result are announced politely; individual rounds are not. Restart stays focusable while unavailable (aria-disabled).",
      ],
    },
    {
      title: "Simulated or recorded",
      paragraphs: [
        "Given tokens, the guesses come from each token's ease and the seed; given rounds, the card plays back what your server recorded. Label simulated figures as examples near the card.",
      ],
    },
  ],
  whenToUse: [
    "Docs, model pages and articles that explain where the extra speed of a draft model comes from.",
    "Letting readers drag the guess length and see how accepted share and speed respond.",
  ],
  whenNotToUse: [
    "Streaming a reply to a reader: use [Token Stream](/docs/token-stream).",
    "Inspecting the likely alternatives behind each word: use [Token Alternatives](/docs/token-alternatives).",
    "Sending requests to one model or another: use [Model Router](/docs/model-router); this technique pairs two models inside every request.",
    "Looking inside one pass of a model: use [Mixture of Experts](/docs/mixture-of-experts).",
  ],
};

export default meta;
