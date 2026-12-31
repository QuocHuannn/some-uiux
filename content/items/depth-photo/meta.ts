import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "depth-photo",
  title: "Depth Photo",
  description:
    "One ordinary photo that has depth. Move the pointer and near things slide past far ones, as if you had shifted your head; on a phone the page's scroll and a sideways drag do the same. You give it the photo and a depth map, a grey copy where near is white. A headline of your own can stand in the middle of the scene and pass behind an object.",
  section: "Components",
  category: "Media",
  usedFor: ["The opening picture of a place, a restaurant, an event or a shop", "A headline that sits inside a photo, not on top of it", "A product or listing photo that deserves a second look"],
  examples: [
    { title: "Depth Photo", controls: [], registry: ["depth-photo"] },
    { title: "Workshop card", controls: [], registry: ["depth-photo"] },
    { title: "Tune the depth", controls: ["Moved by", "Pointer Scroll Slider", "Strength", "Still at", "Show depth map"], registry: ["depth-photo"] },
  ],
  registry: ["depth-photo"],
  props: [
    {
      rows: [
        { name: "src", type: "string", default: "required", description: "The photo." },
        { name: "depthSrc", type: "string", default: "required", description: "Its depth map: a grey picture of the same shape, white near and black far. A thousand pixels wide is plenty and 5 to 20 KB as WebP; below about 500 the edges get coarse." },
        { name: "alt", type: "string", default: "required", description: "Describes the photo. Empty for a decorative one." },
        { name: "strength", type: "number", default: "0.5", description: "How far things slide, 0 (flat) to 1. More strength shows a little less of the photo, which keeps its moving edges out of sight." },
        { name: "pivot", type: "number", default: "0.5", description: "The nearness that stays in place, 0 (farthest) to 1 (nearest). Things in front of it follow one way, things behind it the other." },
        { name: "input", type: '"auto" | "pointer" | "scroll" | "none"', default: '"auto"', description: "What moves the view. auto: the pointer where there is one; on touch screens, scroll and a sideways drag." },
        { name: "view", type: "[x, y]", description: "Steer it yourself, -1 to 1 on each axis, from a slider or a device sensor you asked for. While set, the other inputs rest." },
        { name: "hint", type: "boolean", default: "true", description: "One small sway when the photo is first seen, so people notice it has depth." },
        { name: "between", type: "ReactNode", description: "Content between the background and the foreground. It is ordinary HTML and moves with its own depth, so let a shade in it reach past the edges." },
        { name: "betweenDepth", type: "number", default: "0.5", description: "How near that content is. Everything nearer covers it." },
        { name: "focalPoint", type: "[x, y]", default: "[0.5, 0.5]", description: "The part that stays in view when the box crops the photo, 0 to 1 on each axis." },
        { name: "showDepth", type: "boolean", default: "false", description: "Shows the depth map, to check one you made." },
        { name: "loading", type: '"lazy" | "eager"', default: '"lazy"', description: "Use eager for a photo at the top of the page." },
        { name: "children", type: "ReactNode", description: "Content over the whole photo, such as a caption or a button." },
        { name: "className / style", type: "-", description: "On the root: size, shape and corners. Default a 3:2 box." },
      ],
    },
  ],
  handles: [
    "Makes near objects cover far ones properly, and fills what they uncover from the background beside it, so nothing stretches like rubber.",
    "Cleans up the soft edges every depth map has, so an object takes its whole outline along and leaves no ghost line behind.",
    "Follows the pointer on a spring and draws only while it moves. A photo at rest costs nothing.",
    "Loads the depth map when the photo comes near the screen, and gives the GPU memory back when it leaves.",
    "Keeps the real image in the page at the same size and crop, so nothing jumps when the depth arrives, and it is all there is without WebGL2.",
  ],
  states: [
    { state: "First seen", moves: "One sway to the side and back", timing: "about 900ms" },
    { state: "Pointer over it", moves: "Near and far parts slide apart, following the pointer", timing: "spring, about 600ms" },
    { state: "Pointer leaves, finger lifts", moves: "Everything returns to the photo as taken", timing: "spring, about 600ms" },
    { state: "Loading, failed, no WebGL2", moves: "The plain photo, with your content on top", timing: "none" },
    { state: "Reduced motion", moves: "A still photo; content between stays behind the foreground", timing: "none" },
  ],
  worksWith: [
    { slug: "parallax-card", title: "Parallax Card", note: "Depth from separate layers when you have no photo." },
    { slug: "lenticular-print", title: "Lenticular Print", note: "Two photos of one scene that change as you tilt them." },
  ],
  notes: [
    {
      title: "Making a depth map",
      paragraphs: [
        "Run the photo through a depth model, such as the small version of Depth Anything V2 (Apache-2.0), in Python or in one of the web demos that host it, and save the grey result as a WebP next to the photo. If near things come out dark, invert it. Pictures from another domain need CORS headers; without them the plain photo shows.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The photo is a real image with its own alt text, and content between the layers is real text that can be selected and read aloud. The movement carries no information, so it takes no tab stop; if you want a control for it, connect one to view, as in the third example.",
        "Up and down swipes always scroll the page. The component never asks for the motion sensor.",
      ],
    },
  ],
  whenToUse: ["A photo with one clear subject in front of a room, a street or a landscape."],
  whenNotToUse: ["Grids of many photos: each one on screen uses a graphics context, so keep it to two or three.", "Flat pictures, screenshots and drawings, which have no depth to show.", "Comparing two pictures: use [Compare Slider](/docs/compare-slider)."],
};

export default meta;
