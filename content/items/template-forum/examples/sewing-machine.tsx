import type { Drawing, Forum } from "@/components/ui/some-uiux/blocks/templates/forum/forum";

/** A hand-crank sewing machine, drawn from the front. Copy it to draw your own: groups named after the parts, shapes with the classes s, l, m and b. */
export const HAND_CRANK: Drawing = {
  width: 900,
  height: 560,
  ground: 498,
  name: "The sewing machine, seen from the front",
  tags: {
    needle: { x: 86, y: 392, to: [196, 392], label: "under" },
    foot: { x: 96, y: 300, to: [186, 404], label: "over" },
    lever: { x: 78, y: 184, to: [158, 214], label: "over" },
    tension: { x: 330, y: 366, to: [248, 268], label: "under" },
    thread: { x: 330, y: 54, to: [390, 92], label: "over" },
    winder: { x: 740, y: 92, to: [664, 168], label: "over" },
    crank: { x: 832, y: 210, to: [772, 250], label: "over" },
    feed: { x: 170, y: 530, to: [204, 436], label: "under" },
    shuttle: { x: 300, y: 530, to: [288, 462], label: "under" },
    oil: { x: 520, y: 330, to: [560, 214], label: "under" },
  },
  Art: ({ part }) => (
    <>
      {/* the wooden base, the bed, and the arm in one casting */}
      <path className="s" fill="var(--seat)" d="M96 440H812L826 496H82Z" />
      <path className="l" d="M96 460H816" />
      <path className="s" fill="var(--dark)" d="M112 424H790V442H112Z" />
      <path className="s" fill="var(--dark)" d="M160 178C160 160 176 150 196 150L560 146C632 144 668 176 676 232L690 424H512C536 388 548 344 540 300 534 268 508 252 470 252L276 254V300H160Z" />
      <path className="b" strokeWidth="4" d="M300 178H540C600 178 636 200 644 252M560 404C580 372 588 330 582 296" />
      <g className={part("oil")}>
        <circle className="s" cx="560" cy="206" r="9" fill="var(--metal)" />
        <circle className="s" cx="420" cy="214" r="9" fill="var(--metal)" />
      </g>
      <g className={part("thread")}>
        <path className="l" d="M400 148V62" strokeWidth="6" />
        <path className="s" fill="var(--seat)" d="M376 74H424V136H376Z" />
        <path className="s" fill="var(--body)" d="M370 64H430V76H370ZM370 134H430V146H370Z" />
        <path className="b" strokeWidth="3" d="M376 90 222 132 222 236" />
      </g>
      <g className={part("lever")}>
        <path className="l" d="M176 236 152 210" strokeWidth="13" />
        <path className="m" d="M176 236 152 210" strokeWidth="5" />
        <circle className="s" cx="150" cy="208" r="8" fill="var(--metal)" />
      </g>
      <g className={part("tension")}>
        <circle className="s" cx="236" cy="256" r="25" fill="var(--metal)" />
        <circle className="s" cx="236" cy="256" r="11" fill="var(--body)" />
        <path className="l" d="M236 256V238" />
      </g>
      <path className="s" fill="var(--metal)" d="M190 300H206V364H190ZM222 300H234V376H222Z" />
      <g className={part("needle")}>
        <path className="s" fill="var(--body)" d="M184 360H212V376H184Z" />
        <path className="l" d="M198 376V424" strokeWidth="5" />
      </g>
      <g className={part("foot")}>
        <path className="s" fill="var(--body)" d="M220 372H236V404H246C250 404 250 416 244 416H176C168 416 168 406 176 404H220Z" />
      </g>
      <g className={part("feed")}>
        <path className="s" fill="var(--metal)" d="M180 424 186 414 192 424 198 414 204 424 210 414 216 424V434H180Z" />
      </g>
      <g className={part("shuttle")}>
        <path className="s" fill="var(--metal)" d="M234 452H330Q346 462 330 472H234Q220 462 234 452Z" />
        <path className="l" d="M256 462H308" />
      </g>
      <g className={part("winder")}>
        <path className="l" d="M668 204 660 168" strokeWidth="6" />
        <circle className="s" cx="660" cy="164" r="17" fill="var(--metal)" />
        <circle className="s" cx="660" cy="164" r="5" fill="var(--dark)" />
      </g>
      <g className={part("crank")}>
        <circle className="s" cx="726" cy="262" r="86" fill="var(--metal)" />
        <circle className="s" cx="726" cy="262" r="62" fill="var(--wall)" />
        <path className="l" d="M726 262V200M726 262 780 293M726 262 672 293" strokeWidth="14" />
        <path className="m" d="M726 262V200M726 262 780 293M726 262 672 293" strokeWidth="6" />
        <circle className="s" cx="726" cy="262" r="16" fill="var(--dark)" />
        <path className="l" d="M726 262 794 338" strokeWidth="18" />
        <path className="m" d="M726 262 794 338" strokeWidth="9" />
        <path className="s" fill="var(--seat)" d="M784 330H806V388Q795 398 784 388Z" />
      </g>
    </>
  ),
};

/** A made-up club around a made-up machine. The advice is the ordinary kind for an old lockstitch machine. */
export const TREADLE_CLUB: Forum = {
  name: "The Oriol No. 9",
  about: "a hand-crank sewing machine that turns up in every other attic",
  locale: "en-GB",
  timeZone: "Europe/Madrid",
  parts: [
    { id: "needle", name: "Needle", the: "the needle" },
    { id: "thread", name: "Thread", the: "the thread" },
    { id: "tension", name: "Top tension", the: "the top tension" },
    { id: "lever", name: "Take-up lever", the: "the take-up lever" },
    { id: "foot", name: "Presser foot", the: "the presser foot" },
    { id: "feed", name: "Feed dogs", the: "the feed dogs" },
    { id: "shuttle", name: "Shuttle", the: "the shuttle" },
    { id: "oil", name: "Oil", the: "old oil" },
    { id: "crank", name: "Crank", the: "the crank" },
    { id: "winder", name: "Bobbin winder", the: "the bobbin winder" },
  ],
  people: [
    { id: "amaru", name: "Amaru Quispe", place: "Girona", machine: "His grandmother’s, black" },
    { id: "berit", name: "Berit Solheim", place: "Molde", machine: "Two, one for parts" },
    { id: "chidi", name: "Chidi Eze", place: "Cardiff", machine: "Found in a skip", mod: true },
    { id: "marta", name: "Marta Puig", place: "Vic", machine: "Mends sails with hers" },
  ],
  words: [
    ["skips", "misses", "missing", "gaps"],
    ["loops", "nest", "tangle", "knots"],
    ["stuck", "stiff", "heavy", "hard"],
    ["cloth", "fabric", "material"],
    ["breaks", "snaps"],
  ],
  examples: ["skips stitches", "loops underneath", "thread snaps", "very stiff"],
  reasons: ["It could hurt someone", "It’s selling something", "It’s unkind"],
  askHint: "Say what the stitch looks like from above and from below, what cloth it was, and what you’ve already changed.",
  machineHint: "Anything that isn’t original",
  threads: [
    {
      id: "own-skips",
      title: "Skips every fourth stitch on denim",
      guess: "needle",
      followers: ["amaru"],
      posts: [
        { id: "s1", by: "amaru", at: "2027-02-19T19:05:00Z", body: "On cotton it’s perfect. On denim it skips every fourth stitch, always the fourth. The needle is new, from a pack of assorted ones." },
        { id: "s2", by: "marta", at: "2027-02-20T08:40:00Z", body: "What number is on the needle? For denim you want a thick one, a 100. A thin needle bends away, and the point of the shuttle goes past the thread.", thanks: ["chidi"] },
      ],
    },
    {
      id: "skips",
      title: "Skips stitches since I changed the needle",
      answer: { post: "k2", part: "needle" },
      posts: [
        { id: "k1", by: "chidi", at: "2026-12-04T18:00:00Z", body: "It was sewing. I put in a new needle, and now it misses more than it catches." },
        { id: "k2", by: "berit", at: "2026-12-04T18:31:00Z", body: "It’s in back to front. The flat side of the needle has a direction, and on this machine it faces left. Everybody does it once.", thanks: ["chidi", "amaru"] },
        { id: "k3", by: "chidi", at: "2026-12-04T18:44:00Z", body: "Everybody has now done it once." },
      ],
    },
    {
      id: "nest",
      title: "Loops underneath, like a bird’s nest",
      answer: { post: "n3", part: "lever" },
      posts: [
        { id: "n1", by: "amaru", at: "2026-11-15T16:20:00Z", body: "From above it looks fine. Underneath it’s all loops, and after ten stitches the cloth is stuck to the machine." },
        { id: "n2", by: "marta", at: "2026-11-15T17:02:00Z", body: "Loops underneath come from above. Tighten the top a little and try again." },
        { id: "n3", by: "berit", at: "2026-11-15T17:48:00Z", body: "First check that the thread goes through the take-up lever at all. If it has jumped out, nothing pulls the loop back up, and no amount of tension will help.", thanks: ["amaru", "marta"] },
        { id: "n4", by: "amaru", at: "2026-11-15T18:10:00Z", body: "It had jumped out. I’ve been turning the wrong knob since Friday." },
      ],
    },
    {
      id: "loose",
      title: "Small loops underneath on thin cloth",
      answer: { post: "l2", part: "tension" },
      posts: [
        { id: "l1", by: "chidi", at: "2027-01-10T12:00:00Z", body: "Threaded properly, I checked three times. Thick cloth is fine. On a shirt I get small loops underneath." },
        { id: "l2", by: "marta", at: "2027-01-10T13:25:00Z", body: "Then it is the tension. Lift the foot, pull the thread through the discs a few times with a strip of cloth between them, there’s fluff in there. Then a little tighter, and try it on a scrap.", thanks: ["chidi"] },
        { id: "l3", by: "chidi", at: "2027-01-11T19:30:00Z", body: "A felt slipper’s worth of fluff. Shirt done." },
      ],
    },
    {
      id: "stiff",
      title: "Very stiff, I need both hands to turn it",
      answer: { post: "f2", part: "oil" },
      posts: [
        { id: "f1", by: "amaru", at: "2026-10-28T17:15:00Z", body: "It stood in the attic for thirty years. It turns, but it’s like stirring cement." },
        { id: "f2", by: "berit", at: "2026-10-28T18:09:00Z", body: "The old oil has gone to varnish. A drop of sewing machine oil in every hole, turn it twenty times, wipe, and do it again tomorrow. Not cooking oil, that’s how it got like this.", thanks: ["amaru", "marta", "chidi"] },
        { id: "f3", by: "amaru", at: "2026-10-31T10:42:00Z", body: "Third evening, one finger." },
      ],
    },
    {
      id: "still",
      title: "It sews on the spot, the cloth doesn’t move",
      answer: { post: "m2", part: "feed" },
      posts: [
        { id: "m1", by: "marta", at: "2026-09-12T09:30:00Z", body: "The needle goes up and down and makes one very strong stitch in one place." },
        { id: "m2", by: "chidi", at: "2026-09-12T10:12:00Z", body: "Take the plate off and look at the teeth underneath. When the gaps are full of lint they can’t grip. A toothpick, not a screwdriver.", thanks: ["marta"] },
        { id: "m3", by: "marta", at: "2026-09-12T10:50:00Z", body: "Sail canvas sheds like a cat. Clean, and it walks again." },
      ],
    },
    {
      id: "snaps",
      title: "The thread snaps every few centimetres",
      answer: { post: "t3", part: "thread" },
      posts: [
        { id: "t1", by: "berit", at: "2027-01-24T14:00:00Z", body: "Top thread. New needle, tension almost off, and it still snaps." },
        { id: "t2", by: "marta", at: "2027-01-24T14:36:00Z", body: "How old is the thread?" },
        { id: "t3", by: "amaru", at: "2027-01-24T15:20:00Z", body: "Pull a length between your hands. If it breaks without cutting your fingers, it’s the thread. Mine from the same attic was finished too, however nice the reel was.", thanks: ["berit", "marta"] },
        { id: "t4", by: "berit", at: "2027-01-24T16:05:00Z", body: "It broke like a biscuit. The reel is on the shelf now, being nice." },
      ],
    },
  ],
};
