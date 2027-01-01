import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "pixel-shove",
  title: "Pixel Shove",
  description:
    "A picture you can push about in hard-edged blocks. The pointer takes the blocks under it along, a press throws them outward, and each one springs home at its own pace, with a slight colour split while it is out of place. Nothing moves until someone touches it. The picture can also rest in a shoved pose, so it is already out of place when people arrive.",
  section: "Components",
  category: "Media",
  usedFor: ["The opening picture of a shop, a studio or an event", "One product photo that should be touched", "Cover art on a release page"],
  examples: [
    { title: "Pixel Shove", controls: [], registry: ["pixel-shove"] },
    { title: "Words over it", controls: ["Count me in"], registry: ["pixel-shove"] },
    { title: "Tune the blocks", controls: ["At rest", "Whole Pushed Thrown", "Block", "Reach", "Strength", "Colour split"], registry: ["pixel-shove"] },
  ],
  registry: ["pixel-shove"],
  props: [
    {
      rows: [
        { name: "src / srcSet / sizes", type: "string", default: "src required", description: "The picture, as on an <img>. The blocks are cut from the file the browser picked. One on another domain needs CORS headers; without them it stays a plain picture. It should have no see-through parts: the picture at rest would show behind a pushed block." },
        { name: "alt", type: "string", default: "required", description: "Describes the picture. Empty for a decorative one." },
        { name: "pose", type: "Shove[]", default: "none", description: "How it rests: pushes that are already done, in shares of the picture. `{ from: [0.2, 0.5], to: [0.6, 0.5] }` is a push along a line, `{ at: [0.5, 0.5], force: 1 }` a throw outward. Blocks always come back to it. It shows with reduced motion too, as it does not move." },
        { name: "cell", type: "number", default: "24", description: "Side of a block, px." },
        { name: "reach", type: "number", default: "5", description: "How far around the pointer blocks are taken along, in blocks." },
        { name: "strength", type: "number", default: "1", description: "How hard the pointer and the handle push, 0 to 2. The pose does not change with it." },
        { name: "maxShift", type: "number", default: "4 blocks", description: "The farthest a block goes, px." },
        { name: "split", type: "number", default: "0.05", description: "How far red and blue come apart in a pushed block, 0 to 0.5. 0 keeps the colours together." },
        { name: "focalPoint", type: "[x, y]", default: "[0.5, 0.5]", description: "The part that stays in view when the box crops the picture, 0 to 1 on each axis." },
        { name: "disabled", type: "boolean", default: "false", description: "The pointer does nothing. The pose and the handle still work." },
        { name: "loading", type: '"lazy" | "eager"', default: '"lazy"', description: "Use eager for a picture at the top of the page." },
        { name: "children", type: "ReactNode", description: "Content over the picture, such as a headline or a button. It stays where it is and can be selected and pressed." },
        { name: "ref", type: "PixelShoveHandle", description: "`burst(x?, y?, force?)` and `stroke(from, to)`, in shares of the picture, for a push from your own code." },
        { name: "className / style", type: "-", description: "On the root: size and corners. Default a 3:2 box." },
      ],
    },
  ],
  handles: [
    "Keeps the real image in the page and draws only the blocks that are out of place, so the rest stays as sharp as the browser makes it.",
    "Walks a quick stroke in half blocks, so it never leaves gaps, and lets each block go along a little more or less than the next, so they part.",
    "Pushes only when the pointer moves, not when the page scrolls under it.",
    "Sets up its graphics context at the first touch and gives it back after a few seconds at rest or when it leaves the screen. A page of untouched pictures costs nothing.",
    "Mirrors the picture past its edge instead of smearing the last pixels.",
    "Leaves up and down swipes to the page; a sideways finger pushes and a tap throws.",
  ],
  states: [
    { state: "Rest", moves: "Nothing: the whole picture, or its pose", timing: "none" },
    { state: "Pointer moving over it", moves: "Blocks go along with it, most under the pointer and less around it", timing: "at once" },
    { state: "Press, tap", moves: "Blocks are thrown outward", timing: "about 120ms to the farthest point" },
    { state: "Let go", moves: "Each block springs home at its own pace", timing: "0.35 to 0.7s" },
    { state: "Loading, failed, blocked by its domain, no WebGL2", moves: "The plain picture, with your content on top", timing: "none" },
    { state: "Reduced motion", moves: "The plain picture, or its pose, standing still", timing: "none" },
  ],
  worksWith: [
    { slug: "depth-photo", title: "Depth Photo", note: "A calmer picture that answers the pointer: near things slide past far ones." },
    { slug: "pixel-trail", title: "Pixel Trail", note: "A field of pixels that light up, with no picture in it." },
  ],
  notes: [
    {
      title: "Which pictures work",
      paragraphs: ["Pick one with a clear subject, strong edges and calm ground around it: a shoved block only reads when it carries an edge with it. For a pose, push across the subject, not beside it, and leave the face or the name alone."],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The picture is a real image with its own alt text. The pushing carries no meaning, so it takes no tab stop; a press on a link or a button over the picture goes to that control only. If a push should say that something worked, call burst from the button, as in the second example, and say it in words as well.",
      ],
    },
  ],
  whenToUse: ["One picture that should feel like a thing.", "A playful brand that is fine with a broken-up photo."],
  whenNotToUse: ["Pictures people need to study, such as a map or a product detail.", "Changing one view into another: use [Pixel Wave](/docs/pixel-wave).", "A background without a picture: use [Pixel Trail](/docs/pixel-trail)."],
};

export default meta;
