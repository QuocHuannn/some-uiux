import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-book-a-meeting",
  title: "Book a meeting flow",
  description: "Pick a day and one of the host's free times, check the details, book, and see it on your day. Steps: Pick a day, Pick a time, Confirm, Agenda.",
  section: "Flows",
  category: "Scheduling flows",
  usedFor: ["Booking page for a host", "Intro or demo calls", "Ask for a time outside the free slots", "Show the booking on the day", "Scheduling inside your app"],
  examples: [
    { title: "Pick a day", controls: ["Restart"], registry: ["flow-book-a-meeting"] },
    { title: "Pick a time", controls: ["Restart"], registry: ["flow-book-a-meeting"] },
    { title: "Confirm", controls: ["Restart"], registry: ["flow-book-a-meeting"] },
    { title: "Agenda", controls: ["Restart"], registry: ["flow-book-a-meeting"] },
  ],
  registry: ["flow-book-a-meeting", "booking-card", "time-range-card", "day-agenda"],
  props: [
    {
      title: "BookAMeetingFlow",
      rows: [
        { name: "getSlots", type: "(day, duration) => TimeSlot[]", description: "The slots of a day for a duration, from your availability API. Booked slots come back disabled." },
        { name: "title / description", type: "ReactNode", description: "The booking card's heading and the line under it." },
        { name: "durations / defaultDuration", type: "number[] / number", description: "Meeting lengths in minutes to choose from, and the one picked first." },
        { name: "recurrences / defaultRecurrence", type: "Recurrence[] / Recurrence", description: "Repeat rules offered on the card." },
        { name: "defaultDay", type: "Date", default: "today", description: "The day open first, and the agenda's day until something is booked." },
        { name: "defaultTime", type: "Date", description: "A time picked from the start (a slot's start on `defaultDay`)." },
        { name: "defaultConfirm", type: "boolean", default: "false", description: "With `defaultTime`: open on the confirm summary, for a link that already holds the time." },
        { name: "min / max / isDateDisabled", type: "Date / Date / (d) => boolean", description: "The bookable range and closed days." },
        { name: "timeZone", type: "string", default: "the viewer's", description: "IANA zone the times are shown in. Server HTML shows UTC until the browser reads the viewer's zone." },
        { name: "host / where", type: "{ name, timeZone? } / { label, detail? }", description: "Who the meeting is with and where it happens, for the summary." },
        { name: "onConfirm", type: "(booking) => void | Promise<void>", description: "Books the slot. The agenda opens once this resolves." },
        { name: "onRequestTime", type: "(day, { start, end }) => void | Promise<void>", description: "Asks the host for a time outside the free slots. Without it there is no Ask for a time." },
        { name: "requestHours", type: "{ min, max }", default: "7 AM to 9 PM", description: "The earliest and latest times a request offers, minutes after midnight." },
        { name: "events", type: "AgendaEvent[]", description: "The person's events, for the agenda. The new booking is added to them." },
        { name: "eventTitle / people", type: "string / AgendaPerson[]", default: "\"New meeting\"", description: "The new event's title and who it is with." },
        { name: "onEventClick", type: "(event) => void", description: "An event in the agenda was opened." },
        { name: "locale / hourCycle", type: "string / \"12\" | \"24\"", default: "\"en-US\"", description: "Formatting of dates and times." },
        { name: "stage / defaultStage / onStageChange", type: "\"book\" | \"request\" | \"agenda\"", default: "\"book\"", description: "Controlled or uncontrolled stage." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Pick a day", moves: "A month calendar with closed days greyed out; picking a day lists its free times.", timing: "until a time is picked" },
    { state: "Pick a time", moves: "The day's free times beside the calendar, with the duration and repeat rule; Ask for a time opens a range picker when none fits.", timing: "until Continue" },
    { state: "Confirm", moves: "A summary with the host, place, both time zones and a note; Book holds a loading state until `onConfirm` resolves.", timing: "as long as `onConfirm` takes" },
    { state: "Agenda", moves: "Day Agenda opens on the booked day with the new event in place (a request reads as proposed).", timing: "after booking" },
  ],
  worksWith: [
    { slug: "booking-card", title: "Booking Card", note: "Day, time, duration and the confirm step." },
    { slug: "time-range-card", title: "Time Range Card", note: "Ask the host for another time." },
    { slug: "day-agenda", title: "Day Agenda", note: "The booked meeting on its day." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Install it with its blocks: `npx shadcn@latest add https://someuiux.ventrarocket.vn/r/flow-book-a-meeting.json`.",
        "Point `getSlots` at your availability API (return booked slots disabled), `onConfirm` at your booking endpoint and `onRequestTime` at whatever sends the host a request. Pass the person's calendar as `events`; the flow adds the new meeting to it.",
      ],
    },
  ],
  whenToUse: ["People book time with a host, a team or a resource from inside your product.", "You want the booking to land somewhere they can see it."],
  whenNotToUse: ["Several people in different zones must agree: let an assistant propose times instead.", "You only need a date: use Date Picker."],
};

export default meta;

export const flow: FlowSpec = {
  order: 5,
  domain: "scheduling",
  blocks: ["booking-card", "time-range-card", "day-agenda"],
  states: ["ready", "loading", "error", "done"],
  phone: true,
  steps: [
    { id: "pick-a-day", label: "Pick a day", hint: "Weekdays only", caption: "A month calendar with closed days greyed out; picking a day lists its free times.", state: "ready", data: ["getSlots", "defaultDay?", "isDateDisabled?", "min?", "max?"], callbacks: [] },
    { id: "pick-a-time", label: "Pick a time", hint: "Free times or ask", caption: "The host's free times for that day at the chosen length; when none fits, Ask for a time sends a range instead.", state: "ready", data: ["durations?", "defaultDuration?", "timeZone?", "requestHours?"], callbacks: ["onRequestTime(day, { start, end })"] },
    { id: "confirm", label: "Confirm", hint: "Check and book", caption: "The time in both zones, the host and the place, with a note; Book waits for your booking call.", state: "ready", data: ["host?", "where?"], callbacks: ["onConfirm({ start, end, duration, recurrence, timeZone, note })"] },
    { id: "agenda", label: "Agenda", hint: "On your day", caption: "The new meeting sits on the day beside everything else; Book another goes back to the calendar.", state: "done", data: ["events", "eventTitle?", "people?"], callbacks: ["onEventClick(event)"] },
  ],
};
