import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "signed-footer",
  title: "Signed Footer",
  description:
    "A site footer signed by hand. The name is written as it scrolls into view, with a flourish under it. Point at a link, or reach it with the keyboard, and that line of ink leaves the name, runs over the page and lies down under the link; let go and it runs home. It writes names in Latin letters with their accents, from Vietnamese and Polish to Turkish and Icelandic.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["The end of a small brand's or a studio's site", "A personal site or portfolio that ends with a name", "A page for one event, book or product with a few links"],
  examples: [
    { title: "Signed Footer", controls: [], registry: ["signed-footer"] },
    { title: "A name with accents", controls: [], registry: ["signed-footer"] },
    { title: "Any name, or strokes of your own", controls: [], registry: ["signed-footer", "button", "input"] },
  ],
  registry: ["signed-footer"],
  props: [
    {
      title: "SignedFooter",
      rows: [
        { name: "name", type: "string", description: "What is written, and the accessible name of the link home. Letters A to Z, digits, & . , ' - + ! / and accents. A name with any other character is set in the serif font instead. It stays on one line: a long name is written smaller." },
        { name: "href", type: "string", default: '"/"', description: "Where the name leads. On that page already, it scrolls to the top." },
        { name: "strokes", type: "HandwritingStrokes", default: "the kit's hand", description: "Your own signature: { viewBox, paths }, one path per pen stroke in writing order, the same form as in Handwriting. Small letters about 50 units high." },
        { name: "tagline / children", type: "ReactNode", default: "none", description: "A line above the name, and room for an address or a form. Links in it get the ink too." },
        { name: "columns / legal", type: "FooterLinkColumn[] / FooterLinkItem[]", default: "[]", description: "{ title, links } and { label, href, external?, icon? }." },
        { name: "copyright", type: "ReactNode", default: "none", description: "The line at the bottom." },
        { name: "duration", type: "number", default: "1000 to 2800, by length", description: "Time to write the name in ms." },
        { name: "nib", type: "number", default: "8.5", description: "Width of the pen, in units of letters that are 50 high." },
        { name: "playKey", type: "string | number", default: "none", description: "Change it to write the name again." },
        { name: "onSigned / onNavigate", type: "() => void / (href, event) => void", description: "The name is written; a link was pressed." },
        { name: "className", type: "string", description: "Set `--su-ink` here for the colour of the ink. Default the text colour." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "nameStrokes", type: "(name) => HandwritingStrokes", description: "The same hand for the Handwriting component, for a name anywhere else on the page." },
        { name: "writeName", type: "(name) => Writing", description: "The strokes as points, the baseline, and the letters the hand does not know." },
      ],
    },
  ],
  handles: [
    "The pen can be sent to another link while it is still on its way: it turns from where it is, and stays one line however often it is sent on.",
    "From one link straight to the next, the ink does not go home first.",
    "A link that wraps is underlined on its last line. When a link goes away the ink runs home.",
    "A link reached while the name is still being written gets its line at once.",
    "Keyboard focus counts like the pointer, and keeps its focus ring.",
    "On a touch screen the ink runs to the link that was pressed and goes home a moment later.",
    "Another width, another name or a late web font puts the ink in the right place at once.",
    "Without scripts the name is there as a plain line.",
  ],
  states: [
    { state: "Written", moves: "The pen draws the name letter by letter, slower in the turns; dots, bars and accents come last", timing: "1 to 2.8s, once" },
    { state: "Flourish", moves: "The ink runs back under the name and out again", timing: "up to 0.95s" },
    { state: "Link", moves: "The line leaves, crosses the footer and settles under the words", timing: "0.3 to 0.95s, by distance" },
    { state: "Reduced motion", moves: "The name is finished, and the line is at once where it belongs", timing: "none" },
  ],
  worksWith: [
    { slug: "handwriting", title: "Handwriting", note: "A handwritten word anywhere on the page. Takes `nameStrokes(name)`." },
    { slug: "footer-wordmark", title: "Footer Wordmark", note: "The name set huge in type, without JavaScript." },
  ],
  notes: [
    { title: "Which names", paragraphs: ["The hand has every letter from A to Z in both cases, digits, & . , ' - + ! / and the accents and extra letters of European languages and Vietnamese, such as ß, æ, ł, ı and đ. A few rare letters (ħ, ŋ, ŧ, ə) and other scripts have no strokes here: such a name is set in the serif font, or give your own drawing with `strokes`."] },
    { title: "Accessibility", paragraphs: ["The name is one link with the name as its label, and the drawing is hidden from screen readers. The ink is a decoration: links also change colour, and keep their focus ring."] },
  ],
  whenToUse: ["The name is a person's or feels like one.", "A handful of links, up to about fifteen."],
  whenNotToUse: ["A large product with many links: use [Footer Columns](/docs/footer-columns).", "Names in other scripts than Latin, unless you draw the strokes."],
};

export default meta;
