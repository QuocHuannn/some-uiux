import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "model-training",
  title: "Model Training",
  description:
    "Supervised training explained in six steps. A data card with one labelled example sits beside a small network (input, hidden and output layers) whose output rows show a probability per class. A batch chip drops into the input layer, signals cross every connection and the untrained network spreads its bets almost evenly. The right answer is ticked, the loss is measured, and the error runs back along the connections into that class, which grow a little. Then the epochs run: batches keep streaming, useful connections thicken and take the accent colour, the loss curve draws down and the right class's bar grows. Finally a held-out check counts up to its accuracy and passes or misses the target.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: ["Machine learning explainers", "Fine-tuning product pages", "Onboarding for ML tools", "Teaching loss, epochs and evaluation"],
  examples: [
    { title: "Model Training", controls: ["Run", "Stop after 6 epochs"], registry: ["model-training", "switch"] },
    { title: "Two classes", controls: [], registry: ["model-training"] },
    { title: "Edge cases", controls: ["Case", "Held Long labels No controls, 2×"], registry: ["model-training", "segmented-control"] },
  ],
  registry: ["model-training"],
  props: [
    {
      rows: [
        { name: "classes", type: "string[]", default: '["Billing", "Bug", "How-to"]', description: "What the model tells apart, 2 to 4 classes, one output row each." },
        { name: "sample", type: "{ text: string; label: string }", default: '{ text: "Export button closes the app", label: "Bug" }', description: "The labelled example on the data card. Its label is the class the story trains towards." },
        { name: "unit", type: "string", default: '"tickets"', description: "What one example is, in the plural. Used on the data card, the batch chip and the captions." },
        { name: "samples / heldOut / batchSize", type: "number", default: "9240 / 1150 / 32", description: "Examples to learn from, examples held back for the check, and the batch size." },
        { name: "epochs", type: "number", default: "20", description: "Epochs the story counts through." },
        { name: "lossTo", type: "number", default: "0.21", description: "Final loss, where the curve ends. It begins at ln(number of classes), which is what an even guess scores." },
        { name: "accuracy / target", type: "number", default: "91.8 / 88", description: "Held-out accuracy in percent and the target. Below the target the check ends as Below target in amber." },
        { name: "inputs / hidden", type: "number", default: "4 / 5", description: "Units in the input layer (3 to 6) and the hidden layer (3 to 7)." },
        { name: "title", type: "string", default: '"Training a ticket sorter"', description: "Heading; also names the group." },
        { name: "speed", type: "number", default: "1", description: "Pace multiplier. One run takes about 15 seconds at 1; 0 holds the frame." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the story, easing to a stop; setting it back to false plays again. The reader can still press Play. On from the start, the card opens on the finished check." },
        { name: "autoPlay / loop", type: "boolean", default: "true / true", description: "Starts once half the card is on screen, unless the reader already used a control, and starts over with an untrained network after the check." },
        { name: "controls", type: "boolean", default: "true", description: "Shows the step scrubber and the caption under it." },
        { name: "label", type: "string", description: "Your own text alternative for the drawing. Left out, it is written from the classes and the numbers." },
        { name: "className / style", type: "string / CSSProperties", description: "On the outer card. --su-training-accent colours signals, learned connections, the bars and the loss curve (default --chart-1). The check keeps the status colours." },
      ],
    },
  ],
  handles: [
    "Computes every frame from one position in time, so weights, probabilities, the loss, the epoch and the check always agree, and a jump lands on the same picture every time",
    "Derives the network's starting and learned weights from a seed, so the trained picture shows a clear route into the right class with no randomness at render",
    "Writes connection widths, signal positions, bars and readouts straight to the DOM from one loop; React re-renders only when the step changes",
    "Moves the data card above the network on narrow cards and keeps the readouts in fixed rows, so nothing jumps while it plays",
    "Sleeps while scrolled away or in a background tab, eases to a stop on pause, and under reduced motion shows settled frames only, one step at a time when played",
  ],
  states: [
    { state: "Batch", moves: "A chip with the batch size glides from the data card into the input layer", timing: "1s, ease in-out" },
    { state: "Guess", moves: "A dot crosses every connection, layer by layer, and the nodes fill", timing: "800ms per layer" },
    { state: "Adjust", moves: "Amber dashes run back along the connections into the right class", timing: "900ms per layer" },
    { state: "Epochs", moves: "Connections thicken, the loss curve draws down with a head and the bars sharpen while batches stream", timing: "3.8s" },
    { state: "Check", moves: "The accuracy counts up and the ring fills past the target mark", timing: "1.6s" },
    { state: "Reduced motion", moves: "Opens on the finished check; Play and the steps swap settled frames without travel", timing: "2.4s per step when playing" },
  ],
  worksWith: [
    { slug: "fine-tune-job", title: "Fine-tune Job", note: "Start and watch a real fine-tune once readers understand the idea." },
    { slug: "eval-run", title: "Eval Run", note: "Show the evaluation behind the held-out score." },
    { slug: "payment-flow", title: "Payment Flow", note: "Another step-by-step explainer with the same scrubber." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The drawing is one image with a written description of the whole run: the batches, the first even guess and its loss, the error flowing back, the falling loss and the held-out result against its target. The numbers inside it change as it plays, so they belong to that image.",
        "The steps under the drawing are buttons sharing one tab stop (the arrow keys, Home and End jump along them), each named \"Step 4 of 6\" with its title and marked aria-current while it plays. Jumping to a step reads out its caption; automatic playback says nothing. The right class carries a tick and the check ends with a word, so colour is never the only signal.",
      ],
    },
    {
      title: "Telling the truth",
      paragraphs: [
        "The network is a picture, not a real model: weights come from a seed and the curve from a formula. Use your own run's loss and accuracy when you quote numbers.",
      ],
    },
  ],
  whenToUse: [
    "Explaining what training, loss and a held-out check mean to readers new to machine learning.",
    "Product pages for fine-tuning or training services.",
  ],
  whenNotToUse: [
    "Starting or monitoring a real job: use [Fine-tune Job](/docs/fine-tune-job).",
    "Reporting evaluation results case by case: use [Eval Run](/docs/eval-run).",
  ],
};

export default meta;
