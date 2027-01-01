import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "image-studio",
  title: "Image Studio",
  description:
    "A text-to-image card: write a prompt, pick a model and a shape, and four variations form at once. Each picture grows out of a field of dots: a soft light wanders over grey dots, they slowly tint toward the forming picture and swell where it is dark, then melt into the sharp image. Pick a variation to see it large, upscale it under a sweeping band of dots, remix it into four new ones or save it. Works without a backend: the built-in generator paints small seeded scenes in your theme's chart colours.",
  section: "Blocks",
  category: "Answer cards",
  usedFor: ["Turn a prompt into pictures inside your product", "Pick the best of four and keep working on it", "Prototype an image model before the backend exists"],
  examples: [{ title: "Image Studio", controls: ["Next batch", "The third image fails"], registry: ["image-studio", "switch"] }],
  registry: ["image-studio"],
  props: [
    {
      rows: [
        { name: "prompt / defaultPrompt / onPromptChange", type: "string", description: "The prompt, controlled or not. Cmd/Ctrl+Enter in it generates." },
        { name: "models / model / defaultModel / onModelChange", type: "{ id, name }[] / string", default: "Render 2, Render 2 Fast, Sketchbook", description: "Models as a row of chips (a radio group). Name what your backend really serves." },
        {
          name: "aspects / aspect / defaultAspect / onAspectChange",
          type: "{ id, label, width, height }[] / string",
          default: "1:1, 3:4, 3:2",
          description: "Shapes and their output pixels. Until the first batch the canvas follows the choice; afterwards the choice waits for the next batch.",
        },
        {
          name: "onGenerate",
          type: "(request, { signal, onProgress }) => Promise<ImageStudioImage>",
          default: "simulateImageStudio for the sample",
          description: "Makes one image and runs four times side by side (index 0 to 3). Remix sets request.variationOf, Try again raises request.attempt, a plain Generate sets neither. Report progress and, once you have it, a preview URL the dots tint toward. Throw to fail that variation.",
        },
        { name: "onUpscale", type: "(image, context) => Promise<ImageStudioImage>", default: "simulateUpscale", description: "Called by Upscale with the picture currently shown; resolve with the larger one, whose width and height the size label then shows." },
        { name: "onDownload", type: "(image) => void", description: "Your own save handler. Without it the card downloads image.src as <prompt>-<n>-<w>x<h>.png." },
        { name: "onSelect", type: "(image | null) => void", description: "Reports the picture being shown: after a pick, a finished variation or an upscale, and null as a batch starts." },
        { name: "suggestions", type: "string[]", description: "Prompt ideas shown before the first batch; picking one fills the prompt." },
        { name: "autoGenerate", type: "boolean", default: "true for the sample", description: "One batch the first time the card is in view, unless it was touched first. An early press during that batch finishes it at once. Not announced." },
        { name: "placeholder", type: "string", default: "\"Describe the picture you want\"", description: "The prompt's placeholder." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of prompt, defaultPrompt, models or suggestions is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Forms each image on a dot field kept sharp on high-density screens: a wandering soft light, colour from the preview from 20%, dots that swell with darkness, then a blur-to-sharp finish",
    "Runs four variations in parallel, each thumbnail with its own small dot field, and lets you pick any of them while the others finish",
    "Stops a batch with Stop or Escape and keeps the finished images; a failed or stopped variation offers Try again on the canvas",
    "Upscales with a band of dots sweeping left to right, sharp behind it and soft ahead, then updates the size label",
    "Remixes the picked image into four new ones, and saves it under a readable file name",
    "Runs its frame loop only while something forms, on screen and in a visible tab, and redraws once on a theme or size change",
  ],
  states: [
    { state: "Forming", moves: "Dots breathe under a wandering light, take the picture's colours, then blur away as it sharpens", timing: "the length of the generation" },
    { state: "Pick a variation", moves: "The canvas crossfades to it", timing: "200ms" },
    { state: "Upscale", moves: "A band of dots sweeps across, sharp behind and soft ahead", timing: "about 1.5s" },
    { state: "New shape", moves: "The canvas eases to the new aspect", timing: "280ms" },
    { state: "Reduced motion", moves: "A still dot grid; the picture fades in with progress; no sweep", timing: "progress" },
  ],
  worksWith: [
    { slug: "image-generation", title: "Image Generation", note: "Images an agent makes inside a chat reply, with Use image and a receipt." },
    { slug: "image-cropper", title: "Image Cropper", note: "Crop the downloaded image to a final size." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Model, shape and the four variations are radio groups with one tab stop and arrow keys; picking a variation shows it on the canvas. The canvas is an image named by its prompt once done, or by its state while it forms, fails or stops. Each thumbnail's name has its number and whether it is ready, forming, failed or stopped.",
        "A polite region says when a batch starts, as each variation is ready, failures with their reason, stops, upscales and downloads. The first batch the card makes by itself is not announced. Status never rests on colour: failures pair an alert glyph with Failed and the reason, stops a square with Stopped, and progress shows as a spinner plus a number.",
        "Try again leaves with the failure: focus moves to that variation's own button first.",
      ],
    },
  ],
  whenToUse: ["People generate a few candidates from a prompt and continue with one.", "You want the waiting time to look like the picture arriving, not a spinner."],
  whenNotToUse: ["Images an agent makes inside a conversation: use [Image Generation](/docs/image-generation).", "Editing an existing photo: use [Image Cropper](/docs/image-cropper) or your editor."],
};

export default meta;
