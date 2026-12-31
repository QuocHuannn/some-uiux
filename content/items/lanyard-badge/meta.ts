import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "lanyard-badge",
  title: "Lanyard Badge",
  description: "A badge on a woven strap that hangs from the top of its box. Drag it and the strap goes slack, then taut; flick it sideways and it spins; a tap, Enter or Space turns it over. Foil light slides across it as it turns. Use the ready-made pass, or put anything on either side.",
  section: "Components",
  category: "Effects",
  usedFor: ["Speaker, staff and guest passes on event pages", "Team pages where each person has two sides: who they are and what to ask them", "Visitor passes and check-in screens"],
  examples: [
    { title: "Lanyard Badge", controls: [], registry: ["lanyard-badge", "qr-code", "button"] },
    { title: "The crew", controls: [], registry: ["lanyard-badge"] },
    { title: "Visitor pass", controls: ["Turn over", "Check in"], registry: ["lanyard-badge", "button"] },
  ],
  registry: ["lanyard-badge"],
  props: [
    {
      title: "LanyardBadge",
      rows: [
        { name: "label", type: "string", description: "What this badge is: \"Speaker badge of Maya Okafor\". Names the group for screen readers." },
        { name: "front", type: "ReactNode", description: "The side in front at first. Its height is the height of the badge. Links, buttons and fields in it work as usual and do not turn the badge." },
        { name: "back", type: "ReactNode", description: "The other side, the same size as the front. Without it the badge still swings and spins, but there is no button and nothing to turn to." },
        { name: "side / defaultSide", type: '"front" | "back"', default: '"front"', description: "The side on show: controlled, or the first one." },
        { name: "onSideChange", type: "(side) => void", description: "The side a tap, a key or a flick asks for. With `side` set, nothing turns until you change it." },
        { name: "turnLabels", type: "{ back: string; front: string }", default: '"Show the back" / "Show the front"', description: "Names of the button that turns it." },
        { name: "strapColor", type: "string", default: "--su-accent, else --chart-1", description: "Any CSS colour. The print on the strap turns dark or light to stay readable." },
        { name: "strapText", type: "string", description: "Printed along the strap, repeated to its end." },
        { name: "length", type: "number", default: "128", description: "From the top edge to the clip, in px. At least 80." },
        { name: "width", type: "number", default: "232", description: "Width of the badge in px." },
        { name: "foil", type: "number", default: "0.6", description: "Strength of the light that crosses it as it turns, 0 to 1." },
        { name: "className / style", type: "string / CSSProperties", description: "On the box it hangs in. A swing may go past its sides, as far as the page or the nearest box that scrolls has room." },
      ],
    },
    {
      title: "BadgePassFront",
      rows: [
        { name: "event / detail", type: "string", description: "The top band: the event or the team, and a line under it." },
        { name: "name / role", type: "string", description: "Who it is for. A long name wraps and the badge grows." },
        { name: "avatar", type: "ReactNode", description: "A picture or an icon. Without it: initials." },
        { name: "pass / number", type: "string", description: "The foot: the kind of pass, and its number." },
        { name: "color", type: "string", default: "--su-accent, else --chart-1", description: "The top band. Give the strap the same one." },
        { name: "className", type: "string", description: "On the side: its smallest height, for a shorter or taller pass." },
      ],
    },
    {
      title: "BadgePassBack",
      rows: [
        { name: "title / rows / note", type: "string / { label, value }[] / string", description: "A heading, rows of facts and small print." },
        { name: "children", type: "ReactNode", description: "Under the rows: a QR code, a map." },
        { name: "color", type: "string", default: "--su-accent, else --chart-1", description: "The band at the top." },
        { name: "className", type: "string", description: "On the side." },
      ],
    },
  ],
  handles: [
    "The strap is a chain that folds but does not stretch, and the badge is a rigid weight under the clip: lift it and the strap sags in front of it, drop it and it snaps taut and swings",
    "The spot you took hold of stays under the pointer until the strap is taut; from there the badge only points towards it",
    "A sideways flick spins it one to four half turns, by its speed. It lands on the side your state says",
    "A mouse resting over it makes it lean towards the pointer",
    "Escape, a cancelled touch or a lost window lets go of the badge without a spin or a turn",
    "Dragging sideways works by touch; up and down still scrolls the page",
    "The strap is SVG and is part of the server's HTML, so the badge hangs there from the first paint",
    "The loop stops once the badge hangs still, off screen and in a hidden tab",
  ],
  states: [
    { state: "At rest", moves: "Nothing", timing: "-" },
    { state: "First seen", moves: "A small swing, once", timing: "About 2 s" },
    { state: "Held", moves: "Follows the pointer; the strap goes slack or taut", timing: "1:1" },
    { state: "Turning", moves: "Half a turn on a soft spring", timing: "About 700 ms" },
    { state: "Flicked", moves: "One to four half turns, then the swing dies out", timing: "2 to 4 s" },
    { state: "Reduced motion", moves: "Hangs still, no dragging; the sides swap at once", timing: "0 ms" },
  ],
  worksWith: [
    { slug: "qr-code", title: "QR code", note: "On the back, for the door." },
    { slug: "agent-badge", title: "Agent badge", note: "What an AI agent may do, with scopes and a spend cap. It does not move." },
    { slug: "avatar", title: "Avatar", note: "The picture on the front." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The badge is a named group with one button that turns it over; the button says which side comes next. Its focus ring runs round the badge and turns with it. Left and right arrows give the badge a push.",
        "The side that faces away is inert: it cannot be focused, clicked or read out. If the focus was on it when the badge turned, it moves to the button.",
        "Dragging is only for fun. Everything on the badge can be reached without it.",
      ],
    },
  ],
  whenToUse: ["One badge as the subject of a page: a ticket confirmation, a speaker page, a visitor check-in.", "A short row of people, up to about six."],
  whenNotToUse: ["Long lists of people: use a table or a row of [avatars](/docs/avatar).", "The permissions of an AI agent: use [Agent Badge](/docs/agent-badge)."],
};

export default meta;
