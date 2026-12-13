import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "qr-code",
  title: "QR Code",
  description: "Turns a link or any text into a QR code drawn as one crisp SVG path. Pick the error-correction level and quiet zone, add a monogram or icon in the centre, and let people copy the value or save the code as PNG or SVG. It stays dark on light in both themes, so phones can always read it.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Open a page on a phone from a desktop screen",
    "Share an invite, a join link or a pairing code",
    "Put a contact card or Wi-Fi details on a printed sheet",
    "Hand off a sign-in or a checkout to another device",
  ],
  examples: [
    { title: "QR Code", controls: [], registry: ["qr-code"] },
    { title: "Levels and sizes", controls: ["Size", "96 128 160", "Quiet zone", "4 modules 2 None"], registry: ["qr-code"] },
    { title: "Centre mark", controls: ["Mark size", "Small Default Largest"], registry: ["qr-code"] },
    { title: "Long text, limits and download", controls: ["Level", "L M Q H"], registry: ["qr-code"] },
  ],
  registry: ["qr-code"],
  props: [
    {
      rows: [
        { name: "value", type: "string", default: "required", description: "The text or URL to encode, up to 2,953 bytes at level L and 1,273 at H. Empty shows the empty state; too long shows an error in place of the code." },
        { name: "level", type: "\"L\" | \"M\" | \"Q\" | \"H\"", default: "\"M\"", description: "Error correction: the share of the code that can be dirty, torn or covered and still read (7%, 15%, 25%, 30%). Higher levels make a denser code. The level is raised for free when the text still fits the same size." },
        { name: "size", type: "number", default: "160", description: "Width and height in px. The code shrinks to fit a narrower parent. Longer text makes a denser code: keep each module at 3 screen pixels or more." },
        { name: "margin", type: "number", default: "4", description: "Quiet zone around the code, in modules. The standard asks for 4; scanners struggle with less, above all on a busy or dark background. On screen it can grow a little, or shrink to 3, so every module lands on whole pixels; downloads keep it exact." },
        { name: "foreground / background", type: "string", default: "theme ink / light surface", description: "Any CSS colour for the modules and the tile. Keep the modules much darker than the tile: inverted or low-contrast codes fail on many phones." },
        { name: "mark", type: "ReactNode", description: "Centre mark: a short string (drawn as a monogram), an SVG icon, or an <img>. Forces level H and leaves the modules under it light, with half a module of space around the mark." },
        { name: "markSize", type: "number", default: "0.22", description: "Width of the cleared centre as a share of the code, from 0.15 to 0.27. The largest covers at most about 7% of the code, well inside what level H rebuilds." },
        { name: "label", type: "string", default: "\"QR code: <value>\"", description: "Name screen readers announce for the image. Long values are cut at 120 characters." },
        { name: "caption", type: "ReactNode", description: "Text under the code, such as where it leads. Long words wrap inside the code's width." },
        { name: "actions", type: "boolean | (\"copy\" | \"png\" | \"svg\")[]", default: "none", description: "Buttons under the code: copy the value, save a PNG about 1,024 px wide, or save an SVG. true shows all three." },
        { name: "filename", type: "string", default: "\"qr-code\"", description: "Name of the saved file, without the extension." },
        { name: "empty", type: "ReactNode", default: "\"Nothing to encode yet.\"", description: "Shown in place of the code when value is empty." },
      ],
    },
  ],
  handles: [
    "Encodes with a bundled open-source QR generator (MIT; see THIRD_PARTY_NOTICES.md): every version from 1 to 40, numeric, alphanumeric and UTF-8 text, and the smallest code that fits.",
    "Draws every dark module in one SVG path with crisp edges, so the code stays sharp at any size and never shows hairline seams.",
    "Keeps dark modules on a light tile in dark mode too, by swapping the ink and surface tokens instead of inverting the code.",
    "Clears a square of modules on the module grid for a centre mark and switches to level H, so the mark never costs a scan.",
    "Shows a readable error with the byte count and the limit when the text is too long, instead of throwing.",
    "Saves exactly what you see: the PNG and SVG files use the colours on screen, converted to hex, with the mark included when it is text, an SVG or a same-origin image.",
    "Encodes off the typing path, so a textarea that feeds it stays responsive even near the 2,953-byte limit.",
  ],
  states: [
    { state: "Code", moves: "Redraws when the value, level or margin changes", timing: "instant" },
    { state: "Empty", moves: "Dashed tile with a short note", timing: "instant" },
    { state: "Too long", moves: "Dashed tile with the byte count and the limit, announced once", timing: "instant" },
    { state: "Copied", moves: "Copy turns into Copied with a check, then back", timing: "1.6s" },
    { state: "Reduced motion", moves: "Nothing animates; the code and its states change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "dialog", title: "Dialog", note: "Show a larger code for a phone to scan, with the link to copy beside it." },
    { slug: "popover", title: "Popover", note: "A small code behind a \"Scan to open\" button." },
    { slug: "input", title: "Input", note: "Let people type the link or text the code encodes." },
  ],
  notes: [
    {
      title: "Scanning",
      paragraphs: [
        "Phones read a QR code by the contrast between dark modules and a light background. Inverted codes (light on dark) fail in many camera apps, so the code keeps a light tile in dark mode. When you pass your own colours, keep the modules dark and the tile light.",
        "Leave the quiet zone at 4 modules where you can. Around 2 still reads on a plain background; with none, the code has to sit on a light surface that gives it the room. Print a code at 2 cm or wider and use level Q or H when it may get scuffed.",
        "Longer text and higher levels add modules, not size. A short link is 25 to 29 modules across; 200 bytes at level M is 57; the 2,331-byte maximum is 177. Cameras need each module to cover about 3 screen pixels, so give dense codes more room (a 57-module code wants about 200 px) or offer the PNG download. To keep modules crisp and even, the code is drawn at a whole number of device pixels per module: the quiet zone grows a little, or shrinks to no less than 3 modules.",
        "A centre mark clears the modules under it and relies on error correction to rebuild them, so it forces level H. The largest mark covers at most about 7% of the code; level H rebuilds up to 30%.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The code is an image named \"QR code: <value>\"; pass label to say where it leads in your own words. The mark is hidden from screen readers. Put the link in the caption or next to the code as text, so people who cannot scan can still follow it.",
        "Copy, PNG and SVG are buttons you reach with Tab and press with Enter or Space. Copy turns into Copied for a moment, and every result is announced politely: copied, blocked by the browser, or the file saved. A value that is too long shows its error as an alert.",
      ],
    },
  ],
  whenToUse: [
    "Moving a link or a short payload from a screen to a phone without typing it.",
    "Printed material that should lead to a page, an invite or a contact card.",
  ],
  whenNotToUse: [
    "A link people will click on the same device: show the link, or a [Code Block](/docs/code-block) with a copy button for a command.",
    "Secrets that must not be photographed over a shoulder, such as recovery codes or API keys.",
  ],
};

export default meta;
