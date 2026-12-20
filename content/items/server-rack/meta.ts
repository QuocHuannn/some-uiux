import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "server-rack",
  title: "Server Rack",
  description:
    "Hosts as a rack you can open. You pass each host's status and its recent samples; the rack turns them into a faceplate (health LED, activity LEDs paced by load, a readout) and, for the host someone opens by pressing or pulling it, a lid display with up to three charts that step along as new samples arrive. Pass onRestart to give every unit a power key: the stop, power-off and self-test sequence runs for as long as your promise is pending.",
  section: "Blocks",
  category: "Operations",
  usedFor: ["Homelab, colo cage and edge-box panels, where the slot a machine sits in is how people refer to it", "On-call views: open the misbehaving host, check its last few minutes of numbers, reboot it", "A hero object on a hosting or observability homepage, fed with real or recorded samples"],
  examples: [
    { title: "Server Rack", controls: ["Feed", "Restart call", "Incident"], registry: ["server-rack", "segmented-control", "button"] },
    { title: "Read-only, controlled", controls: ["Open unit"], registry: ["server-rack", "segmented-control"] },
  ],
  registry: ["server-rack"],
  props: [
    {
      rows: [
        {
          name: "units",
          type: "ServerRackUnit[]",
          description:
            "Mounting order, topmost first. A unit takes { id, name, status?: \"online\" | \"warning\" | \"offline\", issue?, detail?, role?, size?: 1 | 2, kind?: \"server\" | \"switch\" | \"storage\", metrics?, load?, readout? }. The lid headline is issue for a warning or offline unit and detail for an online one.",
        },
        {
          name: "units[].metrics",
          type: "{ label, values: number[], max?, unit?, format? }[]",
          description:
            "Up to three histories for the lid, oldest sample first. Replace the array with one sample dropped from the front and one added at the back and the chart slides one step; any other change redraws it. The newest 240 samples are drawn and non-finite values (NaN, Infinity) are skipped. The first metric's latest value also goes in the faceplate readout.",
        },
        { name: "units[].load", type: "number", description: "0 to 1. Sets how fast the activity lights blink. Defaults to the first metric's latest value against its max." },
        { name: "title / subtitle", type: "string", description: "Heading and the line under it. The rack height in U and the host count sit beside the status." },
        { name: "openId / defaultOpenId / onOpenChange", type: "string | null", description: "The unit that is out. Uncontrolled, defaultOpenId slides out about half a second after the rack first becomes visible, unless the reader acts first." },
        {
          name: "onRestart",
          type: "(unit) => Promise<unknown> | void",
          description:
            "Turns on the power keys and the Restart button on each lid. The restart plays until the promise settles (and for at least restartMs). A rejection shows its message on the lid as a failed restart until a retry works or the unit reports a different status. The rack never sets status on its own; report the recovered host from your monitoring.",
        },
        { name: "restartMs", type: "number", default: "1800", description: "Shortest time a restart takes on screen, so a fast call still reads as stop, power off, self-test and back." },
        { name: "paused", type: "boolean", default: "false", description: "Stops the LED blinking only; opening, dragging and restarting are unaffected." },
        { name: "accent", type: "string", default: "first chart colour", description: "Colour of the LEDs, the faceplate readout and the lid charts, as any CSS colour. The dark display uses a lightened mix of it." },
        { name: "announce", type: "boolean", default: "true", description: "Reads status changes and restarts out through a polite status line. Turn it off when several racks on one page would repeat each other." },
        { name: "label", type: "string", default: "title", description: "Overrides the group's name for screen readers." },
      ],
    },
  ],
  handles: [
    "Three faceplate styles in 1U or 2U: a vented server, a switch with a strip of port LEDs, and a storage shelf of drive bays. On a narrow rack the extra ports and bays are clipped rather than squeezed.",
    "Opening uses a spring that overshoots into a hard end stop, so the drawer lands with a knock, the frame jolts slightly and a small latch LED blinks. Other units darken meanwhile, and a low unit whose lid would drop below the stage pulls the rack up with it.",
    "Pulling a faceplate moves the drawer exactly with the pointer, with growing resistance beyond fully open or fully closed; on release a fast throw decides the direction, otherwise the nearer state wins. On touch, a vertical swipe over a faceplate still scrolls the page: a tap opens the unit, and the ear brackets at both ends are grab handles.",
    "A restart has four beats: drain and stop, power off, a self-test with every lamp lit, then online. Success sends a green highlight over the faceplate and a ring out of the health LED; a rejected promise leaves FAIL on the readout and the error on the lid.",
    "Appending a sample moves its chart one step to the left; the end dot glides to the new value and the number above ticks over in tabular digits. Opening a lid reveals its charts in turn, left to right.",
    "Moving the pointer over the rack slides a faint reflection along the metal.",
  ],
  states: [
    { state: "First view", moves: "With defaultOpenId, that unit opens once, about 450ms after the rack first becomes visible; a key, press or focus inside the rack cancels it", timing: "spring" },
    { state: "Open / close", moves: "Faceplate moves forward with a 1.2% scale-up and a shadow below it; the lid travels with it and the rails at half its pace; the rest darkens; charts reveal in turn", timing: "spring with a hard stop" },
    { state: "Drag", moves: "Tracks the pointer, elastic beyond both ends; the release velocity seeds the spring", timing: "per frame" },
    { state: "New sample", moves: "Chart slides one step left, head dot glides, the value counts", timing: "520ms ease out" },
    { state: "Restart", moves: "Readout steps through STOP, OFF and TEST; on success a green pass over the faceplate and a ring from the health LED", timing: "at least restartMs" },
    { state: "Offscreen or hidden tab", moves: "LEDs pause; the drawer loop runs only while something moves", timing: "none" },
    { state: "Reduced motion", moves: "No drawer travel: the lid fades in where it stands. LEDs are steady and charts arrive complete, while samples, counts and restart phases keep updating", timing: "180ms fade" },
  ],
  worksWith: [
    { slug: "uptime-bar", title: "Uptime Bar", note: "Uptime history for one service, when the rack position does not matter." },
    { slug: "ai-service-status", title: "AI Service Status", note: "Status of hosted services that have no rack of their own." },
    { slug: "data-table", title: "Data Table", note: "The same hosts as sortable rows once there are dozens of them." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Keyboard: units, their power keys and the controls of the open lid are all in the tab order. Arrow Up and Down, Home and End move between units, Enter or Space toggles the drawer, and Escape from anywhere inside closes it and puts focus back on the unit. Focusing another unit closes the open drawer, and lids are inert until opened, so focus never lands on something hidden.",
        "Units are buttons in a list, inside a group named by the title. A unit's name is host, role and state, for example \"enc-2, GPU encoder, warning\"; aria-expanded and aria-controls tie it to its lid region (\"Recent metrics for enc-2\"), and the hint under the rack is its description. In the lid every value is text beside its label and the charts are decorative. The power key (\"Restart enc-2\") and the lid's Restart button keep focus during a restart and report it through aria-disabled.",
        "A polite status line speaks when your data changes a unit's status, when a restart begins and when it ends, with the count of hosts online; set announce to false when several racks share a page. Colour is never the only cue: the readout spells WARN, DOWN, STOP, OFF, TEST, UP or FAIL, the header status is a sentence with its own icon, and the lid headline carries an icon too.",
      ],
    },
    {
      title: "Feeding it data",
      paragraphs: [
        "The rack never invents numbers. Keep a short window per metric (20 to 40 samples reads well) and append to it from your socket or poll. If the feed stops, the charts stop with it.",
        "A restart is your call: return its promise from onRestart and set the unit's status from your monitoring when the host answers again.",
      ],
    },
  ],
  whenToUse: ["A cabinet, closet or edge box with a handful of machines (up to about a dozen), where the slot is how people name the box that is acting up.", "Showing off a hosting or observability product with an object people want to poke at, driven by real or recorded samples."],
  whenNotToUse: [
    "Fleets: past a dozen or so machines, sortable rows in [Data Table](/docs/data-table) scale better.",
    "Virtual machines or managed services with no slot to point at, or one number per service: [Uptime Bar](/docs/uptime-bar) or [AI Service Status](/docs/ai-service-status) say more with less.",
  ],
};

export default meta;
