import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-timetable-landing",
  title: "Timetable Landing",
  description:
    "The marketing page of a service that runs AI agents stop by stop, set out like a railway timetable. A split-flap departures board shows the day's runs, and one is held at a signal for the visitor to release or stop. Three guarantees play out on a five-stop track, numbered platforms show the install line and the same run for each SDK, eleven releases light up as stations on a rail as the page scrolls past them, a fare chart prices a month from your traffic, and a sandbox form issues a test key.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["An API or SDK that wants to show it never breaks its callers", "A developer platform whose runs pause, retry or fall back", "Any product with a release history worth scrolling through"],
  examples: [{ title: "Timetable Landing", controls: [], registry: ["template-timetable-landing"] }],
  registry: ["template-timetable-landing"],
  props: [
    {
      rows: [
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "Follow the page, or force platform paper (light) or slate and amber (dark). The departures board stays dark in both." },
        { name: "brand", type: "string", default: "\"Ashway\"", description: "Wordmark in the header and footer, and the subject of the hero sentence." },
        { name: "defaultPlatform", type: "\"ts\" | \"py\" | \"http\" | \"cli\"", default: "\"ts\"", description: "The platform tab open first in Platforms." },
        { name: "onHoldDecision", type: "(decision: \"release\" | \"stop\") => void", description: "Called when the visitor releases or stops the held run on the board." },
        { name: "onKeyRequest", type: "(email: string) => void", description: "Called with the address when the test key form is sent; wire your sign-up here." },
        { name: "Content", type: "timetable-landing-data.ts", description: "DEPARTURES and BOARD_SCRIPT (the board), SIGNALS, PLATFORMS (install line and code per SDK), RELEASES and NEXT_RELEASE (the line) and FARES (the fare chart). A made-up API on a .example host; replace them with yours." },
      ],
    },
  ],
  handles: [
    "Uses the Site Header's pill variant, with in-page links to each section and a Get a key button.",
    "The departures board is built from Split-Flap Text: time, run and status flip on a real hinge. Its clock moves a minute every few seconds and a few rows change on cue. It pauses offscreen, in a hidden tab and while the pointer rests on the card, does not run under reduced motion, and stops for good once the visitor clicks, types or tabs into the card. Screen readers get the same runs as a table that is not live, so the scripted flips never interrupt.",
    "One run is held before a stop that moves money. Release the run or Stop it here: its row flips to Released or Stopped, the answer takes the focus, and Hold it again puts the question back and focuses Release.",
    "Signals: Hold, Resume and Relief line are tabs over a track diagram. A dot plays each guarantee once: it waits at a red signal until it turns green, restarts at the stop that failed, or leaves the blocked main line to have Draft served on the relief line. The numbered caption follows it. It plays the first time the section is seen and on every tab change or Play again.",
    "Platforms: four numbered signs (a tablist with arrow keys, Home and End) show the install line and the same run written for TypeScript, Python, plain HTTP and the command line, each in a Code Block.",
    "The line: eleven releases as stations on one rail that fills as the page scrolls past them. Stations that added a platform are drawn as interchanges, and each lists what it added. Beside it on wide screens, a sticky panel shows the station being passed in split-flap letters, with the running count of additions.",
    "Fares: runs a day and stops per run price a month on a fare chart, a real table with one column per fare. The totals roll to their new values, the cheaper column is tinted and marked, and the totals are read out once you let go of a slider.",
    "Sandbox: three steps from key to first run, and a test key form. An empty or incomplete address is explained under the field and keeps the focus; a good one shows a key derived from the address, with a copy button that says so when the clipboard refuses.",
  ],
  states: [
    { state: "Board minute", moves: "The clock and any row due to change flip tile by tile", timing: "56 ms per flap, 40 ms between tiles" },
    { state: "Held run decided", moves: "The status flips to Released or Stopped and the answer replaces the buttons", timing: "the flip, then none" },
    { state: "Guarantee played", moves: "The dot eases between stops, the signal changes lamp, Check flashes red or the relief line lights", timing: "3 to 4.3 s, once" },
    { state: "Scrolling the line", moves: "The rail fills to a reading line at 55% of the view and each station it reaches fills in", timing: "follows the scroll" },
    { state: "Fare change", moves: "Both totals and the stop count roll; the tint and the Cheaper mark move when the cheaper fare changes", timing: "the number roll" },
    { state: "Reduced motion", moves: "The board holds its first board, the track shows each guarantee's last frame at once, and the line is drawn in full", timing: "none" },
  ],
  worksWith: [
    { slug: "site-header", title: "Site Header", note: "The pill variant floats over the page once it scrolls." },
    { slug: "split-flap-text", title: "Split-Flap Text", note: "Every letter on the departures board and the line's sticky panel." },
    { slug: "code-block", title: "Code Block", note: "The install line and the run per platform." },
    { slug: "slider", title: "Slider", note: "Runs a day and stops per run." },
    { slug: "segmented-control", title: "Segmented Control", note: "The three guarantees, as tabs." },
    { slug: "animated-number", title: "Animated Number", note: "Fare totals, the stop count and the additions count." },
  ],
  notes: [
    {
      title: "Type",
      paragraphs: ["Everything is set in the system's sans and mono stacks, so no web font is downloaded or licensed."],
    },
    {
      title: "Focus targets",
      paragraphs: [
        "Releasing or stopping the held run moves the focus to the answer; Hold it again focuses Release the run. Sending the key form focuses the answer's heading, and Use another email focuses the email field. A form with a problem keeps the focus on the field.",
      ],
    },
  ],
  whenToUse: ["Selling a developer API on reliability: runs that wait for approval, retry from a checkpoint, fall back when a dependency is down, and a release history that never broke a caller."],
  whenNotToUse: ["A changelog page on its own: use [Changelog Feed](/docs/changelog-feed), or [Release Path](/docs/release-path) inside another page.", "A product sold on its interface rather than its API: use [Platform Landing](/docs/template-platform-landing)."],
};

export default meta;
