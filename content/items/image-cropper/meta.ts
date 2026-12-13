import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "image-cropper",
  title: "Image Cropper",
  description:
    "A photo crop where the frame stays still and the image moves under it: drag to pan, pinch, wheel or slide to zoom, straighten by a few degrees, turn by quarters and flip. The image always fills the frame, whatever the angle, and the crop exports at source resolution through the same transform the preview draws.",
  section: "Components",
  category: "Media",
  usedFor: ["Avatar upload", "Cover and banner images", "Images for a post or listing", "Reference images for a generation", "Thumbnails"],
  examples: [
    { title: "Image Cropper", controls: [], registry: ["image-cropper"] },
    { title: "Avatar", controls: [], registry: ["image-cropper", "dialog"] },
  ],
  registry: ["image-cropper"],
  props: [
    {
      rows: [
        { name: "src / alt", type: "string", default: "required", description: "The image, and what it shows (names the crop area)." },
        { name: "value / defaultValue / onValueChange", type: "{ x, y, zoom, straighten, turns, flipped }", description: "Where the crop sits. x and y are the image point at the frame centre, as a fraction from the image centre." },
        { name: "onValueCommit", type: "(value) => void", description: "Once a drag, key press or button press ends: save here." },
        { name: "aspect / defaultAspect / onAspectChange", type: "number | \"original\"", default: "\"original\"", description: "Frame width over height. \"original\" follows the image after quarter turns." },
        { name: "aspects", type: "{ label, value }[]", default: "Original, Square, 4:5, 16:9", description: "Presets above the image. An empty list hides the bar." },
        { name: "shape", type: "\"rect\" | \"circle\"", default: "\"rect\"", description: "Circle masks the frame for avatars. Exports stay square; round them with CSS." },
        { name: "maxZoom", type: "number", default: "4", description: "Largest zoom over the size that just fills the frame." },
        { name: "controls", type: "boolean", default: "true", description: "Straighten and zoom sliders, Rotate, Flip and Reset." },
        { name: "height", type: "number", default: "320", description: "Stage height, px. The frame fits inside it." },
        { name: "disabled", type: "boolean", default: "false", description: "Dims the cropper and ignores drags, keys, wheel and the controls." },
        { name: "crossOrigin", type: "\"anonymous\" | \"use-credentials\"", description: "CORS mode for the image. Needed to export a crop of an image from another origin (the server must send CORS headers)." },
        { name: "ref", type: "{ toBlob(options?), toCanvas(options?), reset() }", description: "Export the crop: maxSize, type and quality. The image must be same-origin or served with CORS (set crossOrigin)." },
        { name: "cropToBlob / cropToCanvas", type: "(image, value, aspect, options?) => …", description: "The same export without the component, for a server-side value you saved." },
        { name: "Keyboard", type: "-", description: "Focus the image: arrows move it (Shift for more), + and - zoom, [ and ] straighten, 0 resets." },
      ],
    },
  ],
  handles: [
    "Keeps the frame covered at every angle by solving for the smallest scale and clamping the pan in image space, so there is never an empty corner.",
    "Zooms around the pointer for wheel and pinch, and around the centre for the slider and keys.",
    "Pans in the direction of the drag even when the image is turned or mirrored.",
    "Re-fits the crop when the stage resizes or the aspect changes.",
    "Exports at the crop's real pixel size (capped by maxSize) with the same transform as the preview.",
    "Shows a rule-of-thirds grid while dragging or straightening, and announces zoom, angle and reset.",
  ],
  states: [
    { state: "Loading", moves: "Muted stage pulses", timing: "pulse; still with reduced motion" },
    { state: "Dragging / straightening", moves: "Grid fades in; image follows the pointer", timing: "120ms grid, image instant" },
    { state: "Zoom by slider, turn, flip, aspect", moves: "Image and frame glide to the new fit", timing: "180ms, ease out" },
    { state: "Image fails", moves: "Image unavailable panel", timing: "instant" },
  ],
  worksWith: [
    { slug: "dialog", title: "Dialog", note: "Crop an avatar before saving it." },
    { slug: "file-drop", title: "File Drop", note: "Pick the image, then crop it." },
    { slug: "upload-queue", title: "Upload Queue", note: "Send the exported Blob." },
  ],
  notes: [],
  whenToUse: ["Letting people frame a photo before it is saved: avatars, covers, listing images."],
  whenNotToUse: ["Marking up regions of an image: crop only frames it.", "Colour and exposure edits: this only crops."],
};

export default meta;
