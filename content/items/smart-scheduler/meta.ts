import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "smart-scheduler",
  title: "Smart Scheduler",
  description:
    "Choosing a meeting time, in one card. Type the meeting the way you would say it, and it is read into chips for the length, the people, the days and the part of the day. Up to three times come back ranked, each with the reason it ranks there and what the time is on each guest's own clock. Pointing at or choosing a time slides a band across everyone's day below, between their busy blocks, with tentative holds dashed. Draft the invite, adjust the title and note, copy the call link and send.",
  section: "Blocks",
  category: "Workspace",
  usedFor: ["Booking an internal meeting from one sentence in a CRM, recruiting or team tool", "Making the reasoning behind each suggested time visible before sending", "Meetings across time zones where each guest's local time matters"],
  examples: [
    { title: "Smart Scheduler", controls: ["Demo", "Start over"], registry: ["smart-scheduler", "button"] },
    { title: "Your parser, calendars and sender", controls: ["rankTimes", "Times Nothing fits", "sendInvite", "Sends Fails"], registry: ["smart-scheduler", "segmented-control"] },
  ],
  registry: ["smart-scheduler"],
  props: [
    {
      rows: [
        { name: "readRequest", type: "(query, signal) => Promise<ScheduleRequest>", description: "Turns the sentence into { minutes, guests (ids), days: { label, note?, list: { id, label }[] }, hours: { label, from, to } }, clock values in minutes after midnight for the organizer. An Error you throw is printed under the field; starting another search aborts the signal. For the sample team, readSampleRequest stands in when you pass nothing." },
        { name: "rankTimes", type: "(request, signal) => Promise<SlotOption[]>", description: "Your ranking, strongest first; the card keeps three. Each option holds { id, day, start, end, why, clashes: { who, event, hold? }[], calendars }, where calendars maps every attendee id (the organizer too) to that day's events { start, end, title, hold? }. An empty list shows that nothing fits. For the sample team, rankSampleTimes over the sample calendars stands in when you pass nothing." },
        { name: "sendInvite", type: "(invite, signal) => Promise<void>", description: "invite carries the title, slot, organizer, guests, videoLink and note. If it rejects, the draft stays with the message and Try again. Without it nothing leaves the page, and the card says so." },
        { name: "onDraft", type: "(slot) => void", description: "Fires as the draft opens for a time: make the real call link there and hand it back as videoLink." },
        { name: "organizer / directory", type: "SchedulerPerson / SchedulerPerson[]", default: "sample people", description: "A SchedulerPerson is { id, name, avatar?, zone?: { label, offset } }, offset in minutes against the organizer's clock; guests with an offset get their local time on each suggestion." },
        { name: "defaultQuery / placeholder", type: "string", default: "a design interview request", description: "The sentence in the field at first, and the hint when it is empty." },
        { name: "videoLink / timeZoneLabel", type: "string", default: '"call.example.com/…" / "Lisbon time"', description: "The call link on the draft, and the name of the organizer's clock beside times (left out unless you pass it)." },
        { name: "autoPlay", type: "boolean", default: "true for the sample without readRequest, rankTimes and sendInvite", description: "Runs one quiet search and previews each time once, the first time the card is on screen. Any press, key or focus inside the card stops it. Never under reduced motion." },
        { name: "readSampleRequest / rankSampleTimes", type: "functions", description: "What the demo runs on: a small reader for lengths, first names, weekdays and parts of the day, and a ranker that steps through the window in quarter hours, drops firm clashes, ranks pencilled-in overlaps lower and keeps alternatives half an hour apart. Fine for a prototype; use a model and a free/busy query for real." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of defaultQuery, organizer, directory or videoLink is given. Pass one, and what is missing is left out. The search button needs readRequest and rankTimes." },
      ],
    },
  ],
  handles: [
    "Chips settle in one after another as the sentence is read; a reading error appears under the field and keeps the last results",
    "Suggestions are radios: arrows move between them and preview each one; pointing previews without choosing",
    "The band keeps its width and only slides, so moving between times on the same day reads as one motion; another day's blocks crossfade in",
    "Tentative holds are dashed, and a block the chosen time overlaps is tinted amber, alongside the reason in words",
    "Panels share one minimum height, so reading, results, the draft and the sent state swap without the card jumping",
    "Long guest names, explanations and call links wrap or truncate with the full value kept in the title and the copy button",
  ],
  states: [
    { state: "Reading", moves: "Shimmering line where the chips go", timing: "until readRequest settles" },
    { state: "Checking calendars", moves: "Shimmering line in the panel", timing: "until rankTimes settles" },
    { state: "Results", moves: "Chips rise in 40ms apart; the band slides as the choice changes", timing: "220ms chips, 260ms band" },
    { state: "Draft", moves: "The panel crossfades to the invite; focus on the title", timing: "180ms" },
    { state: "Sent / Not sent", moves: "A check draws in with the summary, or the error with Try again on the Send button", timing: "180ms" },
    { state: "Reduced motion", moves: "No demo, slide, chip rise or crossfade; every state and announcement stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "schedule-assistant", title: "Schedule Assistant", note: "The same job shown as an agent's steps and an approval." },
    { slug: "booking-card", title: "Booking Card", note: "For guests booking your open times." },
    { slug: "day-agenda", title: "Day Agenda", note: "Where the sent meeting lands." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The field is a labelled search form and the chips sit in a list called Read as. Suggestions are a radio group whose names carry the day, the time, the reason and the guests' local times. Every attendee's row is an image whose name reads out that person's events inside the hours searched (pencilled-in ones flagged) or says they are free.",
        "Conflicts never rest on colour: a warning icon and words, and pencilled-in holds are dashed.",
        "Focus follows the flow: Draft the invite moves to the title, Other times and Escape return to the chosen time, a sent invite moves focus to its heading, and Pick another time returns to the times. Send, Sending and Try again are one button.",
        "A polite region speaks the reading, how many times fit and which is strongest, the opened draft and whether the invite went out; without sendInvite it adds that nothing left the page. The demo search says nothing.",
      ],
    },
  ],
  whenToUse: ["Booking an internal meeting from a sentence, with the reasoning visible before sending.", "Comparing a few times across several calendars and time zones."],
  whenNotToUse: [
    "Guests booking your open times: use [Booking Card](/docs/booking-card).",
    "An agent showing its steps and asking before it sends: use [Schedule Assistant](/docs/schedule-assistant).",
    "Browsing or editing a whole calendar: use [Event Calendar](/docs/event-calendar).",
  ],
};

export default meta;
