import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "image-generation",
  title: "Image Generation",
  description: "Images an agent is making in its reply: quiet placeholders and a progress bar while it works, then one to four results to pick from with Use image, Regenerate and Download. A failure says why and offers Try again, and the receipt keeps the image that was picked.",
  section: "Blocks",
  category: "Answer cards",
  usedFor: ["Covers, illustrations and product shots made from a prompt", "Variations to choose from", "An image step inside a longer agent task", "The chosen image in a past turn"],
  examples: [
    { title: "Image Generation", controls: ["Images", "1, 2, 4", "Outcome", "Finishes, Fails"], registry: ["image-generation"] },
    { title: "Picked, in a past turn", controls: [], registry: ["image-generation"] },
    { title: "Forming from a preview", controls: [], registry: ["image-generation"] },
  ],
  registry: ["image-generation"],
  props: [
    {
      rows: [
        { name: "promptrequired", type: "string", default: "required", description: "What was asked. Names the card." },
        { name: "statusrequired", type: '"generating" | "done" | "error"', default: "required", description: "Placeholders, results, or the reason it failed." },
        { name: "progress", type: "number", description: "0 to 1 while generating: a bar and a percentage. Without it the placeholder only breathes." },
        { name: "images", type: "GeneratedImage[]", description: "{ id, src, alt }, one to four. Every image needs alt text; it is how the choice is read out." },
        { name: "count", type: "number", default: "images, or 1", description: "Placeholders while generating." },
        { name: "reveal", type: "boolean", default: "false", description: "With images passed while generating (previews or the final files), each tile forms from its own picture: a blur of its colours under fine grain that sharpens from the top down behind a soft edge as progress rises, then becomes the pickable result. Only transforms and opacity move; reduced motion lands each step without easing. Without progress the tile holds the blur and breathes." },
        { name: "aspectRatio", type: "string", default: '"1 / 1"', description: "CSS aspect ratio of placeholders and results, so nothing jumps when the images land." },
        { name: "meta", type: "ReactNode", description: "Small text by the prompt: a size, a model." },
        { name: "value / defaultValue / onValueChange", type: "string", description: "The picked image id. With one image it is picked already." },
        { name: "submitted / defaultSubmitted", type: "boolean", description: "The image was used: the card keeps only it, with a receipt line." },
        { name: "onSubmit", type: "(id: string) => void | Promise<unknown>", description: "Use image. A promise keeps the button busy and the tiles locked; a rejection keeps the card open with the reason." },
        { name: "onRegenerate", type: "() => void", description: "Shows Regenerate when done and Try again after an error." },
        { name: "download", type: "boolean", default: "false", description: "Shows a Download link for the picked image (checked by safeHref)." },
        { name: "submitLabel / submittedLabel", type: "string", default: '"Use image" / "Using"', description: "The button and the receipt line (\"Using image 2\")." },
        { name: "error", type: "ReactNode", default: '"The image could not be made."', description: "The reason shown when status is error, read at once." },
        { name: "disabled / disabledNote", type: "boolean / ReactNode", default: 'false / "No longer taking answers"', description: "Read only, without buttons." },
      ],
    },
  ],
  handles: [
    "Keeps the final shape from the start: placeholders take the results' aspect ratio, so the reply does not jump when images arrive.",
    "Breathes a dot grid while generating, holds it still with reduced motion and pauses it off screen.",
    "With reveal, forms each tile from its own preview: a blur of its colours that sharpens from the top down as progress comes in, so the picture is recognisable long before it is done.",
    "Turns several results into radio tiles (arrow keys pick, each named by its alt text) with a ring and a check on the picked one.",
    "Shows a slow Use image on the button, keeps the card open with the reason when it fails, and says why generation failed with Try again.",
    "Ends with only the picked image and a receipt line, read once by a polite live region.",
  ],
  states: [
    { state: "Generating", moves: "Dots breathe in a diagonal wave; the bar fills", timing: "2s loop; paused off screen" },
    { state: "Generating, reveal", moves: "Blur under grain; a sharp window slides down from the top with a soft lit edge", timing: "700ms ease between progress steps" },
    { state: "Done", moves: "The results replace the placeholders at the same size", timing: "Instant" },
    { state: "Pick", moves: "Ring and check on the tile", timing: "Instant" },
    { state: "Reduced motion", moves: "Dots stay still, the bar jumps", timing: "0ms" },
  ],
  worksWith: [
    { slug: "item-carousel", title: "Item Carousel", note: "Many results with names and prices rather than variations." },
    { slug: "ai-answer", title: "AI Answer", note: "The text part of the same reply." },
    { slug: "gen-ui-frame", title: "Gen UI frame", note: "Register it as a type so an agent can stream it in a spec." },
  ],
  notes: [],
  whenToUse: [
    "An agent makes images from a prompt and the person picks the one to use, or asks again.",
  ],
  whenNotToUse: [
    "Showing images that already exist: use [Media Library](/docs/media-library).",
    "Browsing products or places with pictures: use [Item Carousel](/docs/item-carousel).",
  ],
};

export default meta;
