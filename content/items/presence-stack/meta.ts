import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "presence-stack",
  title: "Presence Stack",
  description: "A row of overlapping faces for whoever has the page open. Arrivals pop in and push their neighbours along, departures shrink out and the row closes up, and anyone past the limit is counted in a +N chip whose number rolls. Small marks show who is active, idle or typing. Pointing or arrowing along the row slides one name tag between faces, and a click lists everybody with their current activity.",
  section: "Components",
  category: "Data display",
  usedFor: ["Who has a document, board or design file open at this moment", "The participant strip of a call that people keep joining and dropping", "A shared dashboard that shows who else is looking", "Following someone's cursor from the list"],
  examples: [
    { title: "Presence Stack", controls: ["Max", "3 4 6", "Size", "Small Medium Large"], registry: ["presence-stack", "button"] },
    { title: "Call roster", controls: ["Roster", "Twelve Just you Nobody"], registry: ["presence-stack"] },
  ],
  registry: ["presence-stack"],
  props: [
    {
      rows: [
        { name: "people", type: "{ id, name, src?, status?, detail? }[]", description: "Everyone here now, in display order. Pass the whole array on every change; ids key the faces so a person keeps their place. status is active, idle or typing (default active)." },
        { name: "max", type: "number", default: "4", description: "Faces shown before the rest fold into the +N counter. One extra person is shown rather than folded, since +1 takes the same room." },
        { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Face diameter of 28, 36 or 44px; the overlap and status marks scale with it." },
        { name: "align", type: '"start" | "end"', default: '"start"', description: "The side the stack sits against inside the width it reserves. Use end in a right-aligned header." },
        { name: "selfId", type: "string", description: "Your own id. That face's label and list row get a (you) suffix." },
        { name: "label / heading", type: "string", default: '"People here now" / "Here now"', description: "Accessible name of the stack (the count is added) and the heading of the list." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", default: "false", description: "Control the list, or let a click, Escape and an outside press own it." },
        { name: "onPersonSelect", type: "(person) => void", description: "Makes each row a button, for example to follow their cursor. The list closes after a pick." },
        { name: "announce", type: "boolean", default: "true", description: "Says who joined and who left in a polite live region." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root. Point --su-presence-ring at the colour the stack sits on and the gaps around faces and dots blend in." },
      ],
    },
  ],
  handles: [
    "The stack reserves the width of a full stack and never changes it, so a title or a Share button beside it never moves",
    "Faces glide to their slots by transform; a burst of joins and leaves retargets from where each face is and reads as one movement",
    "A join pops in from 40% on the pop curve; a leave shrinks and fades in 160ms in its own place while the others already close the gap",
    "The +N counter rolls up for more people and down for fewer, and its digits sit in the part of the chip that is not covered",
    "The status dot stretches into a typing pill with three rising dots; idle dims the face. The dots are the only loop, and they pause offscreen",
    "Hover and arrow keys never spread the stack: the face lifts 2px and one label glides between faces, its width following the name",
    "Joins and leaves are diffed in one pass and announced in one sentence, such as Priya Raman and Owen Mbeki joined",
  ],
  states: [
    { state: "Join", moves: "Pops in from 40% with a little overshoot while the others slide", timing: "pop curve (670ms); glide (410ms)" },
    { state: "Leave", moves: "Shrinks and fades; the gap closes", timing: "160ms; glide" },
    { state: "Overflow", moves: "The counter rolls", timing: "420ms" },
    { state: "Typing", moves: "Dot scales into a pill; three dots rise in turn", timing: "180ms; 900ms loop" },
    { state: "Idle", moves: "Face dims to 55%", timing: "280ms" },
    { state: "Name label", moves: "Glides to the face, width follows the name; the face lifts 2px", timing: "glide; 120ms" },
    { state: "List", moves: "Grows from the stack; rows fold in and out as people come and go", timing: "glide; 410ms" },
    { state: "Reduced motion", moves: "Everything lands at once; no pop, roll or bouncing dots", timing: "0ms" },
  ],
  worksWith: [
    { slug: "avatar", title: "Avatar", note: "AvatarGroup for owners or assignees: a set that stays put once the page has loaded." },
    { slug: "popover", title: "Popover", note: "The list of everyone is a Popover." },
    { slug: "overflow-list", title: "Overflow List", note: "For chips or tags that fold into +N, not people." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Screen readers meet a single button whose name joins the label to a head count, for example People here now, 6 people; the popover supplies its expanded state and popup role. Faces, dots and the floating name are hidden from assistive technology. Everything they convey is spelled out in the list instead (each person, then what they are doing or their status), so neither colour nor the bouncing dots carry meaning on their own.",
        "Arrow keys, Home and End move the name label while the stack has focus; Enter or Space opens the list and moves focus in, Escape closes it and returns focus. Joins and leaves are announced politely; status changes are not, to avoid chatter, and are in the list instead.",
      ],
    },
    {
      title: "Presence Stack or Avatar Group",
      paragraphs: ["Avatar Group shows a static set of people with tooltips. Presence Stack is for realtime rosters: it animates joins and leaves, shows activity, keeps its width while people come and go, and lists everyone with what they are doing."],
    },
  ],
  whenToUse: ["Live collaboration screens where arrivals, departures and typing deserve a visible beat rather than a bare number."],
  whenNotToUse: [
    "A static list of owners or assignees: use [Avatar](/docs/avatar) groups.",
    "Rooms of hundreds or thousands: show a plain count.",
  ],
};

export default meta;
